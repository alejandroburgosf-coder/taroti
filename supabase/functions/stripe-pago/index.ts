// Pago con Stripe DENTRO de Taroti. Solo para personas con sesión iniciada.
// Acciones: abrir (crea el pago incrustado), confirmar (abre el plan al terminar),
// estado (planes de Stripe de la persona), cancelar y reanudar.
import { PRUEBA, esPeriodo, esPlan, guardarDesdeSuscripcion, precioDe, precioPrueba, sb, stripe, yaSeSuscribio } from '../_shared/stripe.ts'

const ORIGENES = ['https://taroti.aleburgos.com', 'http://localhost:5173', 'http://localhost:4173']

function cabeceras(origen: string | null) {
  return {
    'access-control-allow-origin': origen && ORIGENES.includes(origen) ? origen : ORIGENES[0],
    'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
    'access-control-allow-methods': 'POST, OPTIONS',
    'content-type': 'application/json',
    vary: 'origin',
  }
}

Deno.serve(async (req) => {
  const origen = req.headers.get('origin')
  const h = cabeceras(origen)
  const responder = (datos: unknown, status = 200) => new Response(JSON.stringify(datos), { status, headers: h })
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h })
  if (req.method !== 'POST') return responder({ error: 'método' }, 405)

  // Quién es: la sesión de Supabase de la app
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: u } = token ? await sb.auth.getUser(token) : { data: { user: null } }
  const email = u.user?.email?.toLowerCase()
  if (!email) return responder({ error: 'Entra con tu correo para continuar.' }, 401)

  let body: any = {}
  try {
    body = await req.json()
  } catch {
    /* sin cuerpo */
  }
  const accion = String(body.accion ?? '')

  try {
    if (accion === 'abrir') {
      const plan = body.plan
      const periodo = body.periodo ?? 'mensual'
      if (!esPlan(plan) || !esPeriodo(periodo)) return responder({ error: 'plan' }, 400)
      const precio = await precioDe(plan, periodo)
      if (!precio) return responder({ error: 'plan' }, 400)
      const existentes = await stripe.customers.list({ email, limit: 1 })
      const cliente = existentes.data[0]?.id
      // Primeros 3 días por 1 USD: solo para el Círculo y solo la primera vez
      const conPrueba = plan === 'circulo' && !(await yaSeSuscribio(cliente))
      const base = origen && ORIGENES.includes(origen) ? origen : ORIGENES[0]
      const datos = { app: 'taroti', plan, periodo, email }
      const sesion = await stripe.checkout.sessions.create({
        ui_mode: 'embedded_page',
        mode: 'subscription',
        line_items: [{ price: precio, quantity: 1 }, ...(conPrueba ? [{ price: await precioPrueba(), quantity: 1 }] : [])],
        ...(cliente ? { customer: cliente } : { customer_email: email }),
        // Sin Link (pide códigos por SMS) ni métodos que tardan días en confirmarse
        // Solo tarjeta (incluye Apple Pay y Google Pay). Sin Link, sin débitos bancarios.
        payment_method_types: ['card'],
        redirect_on_completion: 'if_required',
        return_url: `${base}/planes?pago={CHECKOUT_SESSION_ID}`,
        locale: 'es',
        allow_promotion_codes: true,
        metadata: datos,
        subscription_data: {
          metadata: datos,
          ...(conPrueba ? { trial_period_days: PRUEBA.dias, trial_settings: { end_behavior: { missing_payment_method: 'cancel' } } } : {}),
        },
        ...(conPrueba
          ? { custom_text: { submit: { message: 'Hoy pagas 1 USD por tus primeros 3 días. Después se renueva solo al precio de tu plan. Te avisamos antes del cobro y cancelas cuando quieras desde la app.' } } }
          : {}),
      })
      return responder({ clientSecret: sesion.client_secret })
    }

    if (accion === 'confirmar') {
      const id = String(body.sesion ?? '')
      if (!id.startsWith('cs_')) return responder({ error: 'sesión' }, 400)
      const sesion = await stripe.checkout.sessions.retrieve(id, { expand: ['subscription'] })
      if (sesion.metadata?.app !== 'taroti' || sesion.metadata?.email !== email) return responder({ error: 'no es tuya' }, 403)
      if (sesion.status !== 'complete' || !sesion.subscription || typeof sesion.subscription === 'string') return responder({ listo: false })
      const r = await guardarDesdeSuscripcion(sesion.subscription, 'pago dentro de la app')
      return responder({ listo: r === 'activo' })
    }

    if (accion === 'estado') {
      const { data, error } = await sb.from('accesos').select('plan, estado, hasta, stripe_sub, hotmart_sub').eq('email', email)
      if (error) throw error
      const planes = (data ?? []).map((a) => ({
        plan: a.plan,
        estado: a.estado,
        hasta: a.hasta,
        via: a.stripe_sub ? 'stripe' : a.hotmart_sub ? 'hotmart' : 'otro',
      }))
      return responder({ planes })
    }

    if (accion === 'cancelar' || accion === 'reanudar') {
      const plan = body.plan
      if (!esPlan(plan)) return responder({ error: 'plan' }, 400)
      const { data: a, error } = await sb.from('accesos').select('stripe_sub').eq('email', email).eq('plan', plan).maybeSingle()
      if (error) throw error
      if (!a?.stripe_sub) return responder({ error: 'Este plan no se paga con Stripe.' }, 404)
      const sub = await stripe.subscriptions.update(a.stripe_sub, { cancel_at_period_end: accion === 'cancelar' })
      const estado = await guardarDesdeSuscripcion(sub, accion === 'cancelar' ? 'canceló desde la app' : 'reanudó desde la app')
      return responder({ estado })
    }

    return responder({ error: 'acción' }, 400)
  } catch (e) {
    console.error('stripe-pago', accion, e)
    return responder({ error: 'No pudimos conectar con el pago. Prueba otra vez en un momento.' }, 500)
  }
})
