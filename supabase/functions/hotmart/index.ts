// Recibe los avisos de Hotmart (webhook 2.0) y abre o cierra el acceso de cada correo.
// Secretos: HOTMART_HOTTOK (obligatorio) y GHL_WEBHOOK (opcional, para etiquetas y correos en GHL).
import { createClient } from 'npm:@supabase/supabase-js@2'

const ABRE = ['PURCHASE_APPROVED', 'PURCHASE_COMPLETE']
const CIERRA = ['PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK', 'PURCHASE_CANCELED', 'PURCHASE_PROTEST', 'PURCHASE_EXPIRED']

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

function iguales(a: string, b: string) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok')

  let body: any
  try {
    body = await req.json()
  } catch {
    return new Response('json', { status: 400 })
  }

  const secreto = Deno.env.get('HOTMART_HOTTOK') ?? ''
  const recibido = req.headers.get('x-hotmart-hottok') ?? body?.hottok ?? ''
  if (!secreto || !iguales(String(recibido), secreto)) return new Response('no', { status: 401 })

  const evento: string = body?.event ?? ''
  const d = body?.data ?? {}
  const email = String(d.buyer?.email ?? d.subscriber?.email ?? '').trim().toLowerCase()
  const nombre = String(d.buyer?.name ?? d.subscriber?.name ?? '').trim()
  const productoId = String(d.product?.id ?? '')
  const suscripcion = d.subscription?.subscriber?.code ?? d.subscriber?.code ?? null

  const anotar = (resultado: string) =>
    sb.from('eventos_hotmart').insert({ evento, email, producto_id: productoId, resultado, datos: body })

  // Si la base de datos falla, respondemos 500: Hotmart vuelve a enviar el aviso y nadie se queda sin su acceso.
  const fallo = async (paso: string, e: unknown) => {
    console.error('hotmart', paso, e)
    await anotar('error: ' + paso).then(() => {}, () => {})
    return new Response('error', { status: 500 })
  }

  const { data: prod, error: eProd } = await sb.from('productos_hotmart').select('plan, dias').eq('producto_id', productoId).maybeSingle()
  if (eProd) return fallo('leer producto', eProd)
  if (!email || !prod) {
    await anotar(!email ? 'sin correo' : 'producto no es de la app')
    return new Response('ok')
  }

  const ahora = new Date()
  const { data: actual, error: eActual } = await sb.from('accesos').select('hasta').eq('email', email).eq('plan', prod.plan).maybeSingle()
  if (eActual) return fallo('leer acceso', eActual)
  let fila: Record<string, unknown> | null = null
  let resultado = 'sin cambios'

  if (ABRE.includes(evento)) {
    // Cada pago abre el plan N días desde hoy; nunca acorta lo que ya tenía
    const nuevo = ahora.getTime() + prod.dias * 864e5
    const previo = actual ? new Date(actual.hasta).getTime() : 0
    fila = { estado: 'activo', hasta: new Date(Math.max(nuevo, previo)).toISOString() }
    resultado = 'abierto'
  } else if (CIERRA.includes(evento)) {
    fila = { estado: 'revocado', hasta: ahora.toISOString() }
    resultado = 'cerrado'
  } else if (evento === 'SUBSCRIPTION_CANCELLATION') {
    // Canceló: conserva el acceso hasta el día en que tocaba el próximo cobro
    const proximo = d.date_next_charge ? new Date(Number(d.date_next_charge)) : ahora
    fila = { estado: 'cancelado', hasta: proximo.toISOString() }
    resultado = 'cancelado'
  }

  if (fila) {
    const { error: eGuardar } = await sb.from('accesos').upsert({ email, plan: prod.plan, hotmart_sub: suscripcion, actualizado: ahora.toISOString(), ...fila })
    if (eGuardar) return fallo('guardar acceso', eGuardar)
  }
  await anotar(resultado)

  // Aviso a GHL para etiquetas, portal y correos
  const ghl = Deno.env.get('GHL_WEBHOOK')
  if (ghl && fila) {
    try {
      await fetch(ghl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, first_name: nombre, plan: prod.plan, evento, resultado, hasta: fila.hasta, source: 'App Taroti' }),
      })
    } catch {
      /* si GHL no responde, el acceso en la app ya quedó guardado */
    }
  }

  return new Response('ok')
})
