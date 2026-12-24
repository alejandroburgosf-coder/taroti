// Stripe compartido por las funciones de pago de Taroti.
// Secreto necesario: STRIPE_SECRET_KEY. Opcional: GHL_WEBHOOK (avisos a GHL).
import Stripe from 'npm:stripe@23.4.0'
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'

export const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  httpClient: Stripe.createFetchHttpClient(),
})

export const sb: SupabaseClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

export type PlanPago = 'circulo' | 'familia'

// Cada plan tiene su precio en Stripe, encontrado por su «lookup key».
// Si aún no existe, se crea la primera vez que alguien quiere pagar.
export const PRECIOS: Record<PlanPago, { clave: string; nombre: string; centavos: number }> = {
  circulo: { clave: 'taroti_circulo_mensual_usd', nombre: 'Taroti · Círculo Consciente', centavos: 3300 },
  familia: { clave: 'taroti_familia_mensual_usd', nombre: 'Taroti · Familia Consciente', centavos: 9700 },
}

export function esPlan(p: unknown): p is PlanPago {
  return p === 'circulo' || p === 'familia'
}

export async function precioDe(plan: PlanPago): Promise<string> {
  const p = PRECIOS[plan]
  const lista = await stripe.prices.list({ lookup_keys: [p.clave], active: true, limit: 1 })
  if (lista.data[0]) return lista.data[0].id
  const producto = await stripe.products.create({ name: p.nombre, metadata: { app: 'taroti', plan } })
  const precio = await stripe.prices.create({
    product: producto.id,
    currency: 'usd',
    unit_amount: p.centavos,
    recurring: { interval: 'month' },
    lookup_key: p.clave,
    metadata: { app: 'taroti', plan },
  })
  return precio.id
}

// Fin del periodo pagado de una suscripción (en la API actual vive en cada línea)
export function finDelPeriodo(sub: Stripe.Subscription): Date {
  const fines = sub.items.data.map((i) => i.current_period_end).filter(Boolean)
  const s = fines.length ? Math.max(...fines) : Math.floor(Date.now() / 1000)
  return new Date(s * 1000)
}

// Margen de 3 días: si el banco tarda en cobrar la renovación, la persona no pierde el acceso de golpe
const MARGEN = 3 * 864e5

export async function guardarDesdeSuscripcion(sub: Stripe.Subscription, motivo: string) {
  const plan = sub.metadata?.plan
  const email = String(sub.metadata?.email ?? '').trim().toLowerCase()
  if (sub.metadata?.app !== 'taroti' || !esPlan(plan) || !email) return 'no es de taroti'

  const fin = finDelPeriodo(sub)
  const ahora = new Date()
  let estado: 'activo' | 'cancelado' | 'revocado' = 'activo'
  let hasta = new Date(fin.getTime() + MARGEN)

  if (sub.status === 'canceled' || sub.status === 'incomplete_expired') {
    estado = 'cancelado'
    hasta = ahora
  } else if (sub.status === 'unpaid') {
    estado = 'cancelado'
    hasta = ahora
  } else if (sub.status === 'incomplete') {
    return 'aún sin pagar'
  } else if (sub.cancel_at_period_end || sub.cancel_at) {
    estado = 'cancelado'
    hasta = sub.cancel_at ? new Date(sub.cancel_at * 1000) : fin
  }

  const cliente = typeof sub.customer === 'string' ? sub.customer : sub.customer.id
  const { error } = await sb.from('accesos').upsert({
    email,
    plan,
    estado,
    hasta: hasta.toISOString(),
    stripe_sub: sub.id,
    stripe_cliente: cliente,
    actualizado: ahora.toISOString(),
  })
  if (error) throw error
  await avisarGHL({ email, plan, evento: motivo, resultado: estado, hasta: hasta.toISOString() })
  return estado
}

export async function avisarGHL(datos: Record<string, unknown>) {
  const ghl = Deno.env.get('GHL_WEBHOOK')
  if (!ghl) return
  try {
    await fetch(ghl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...datos, source: 'App Taroti · Stripe' }),
    })
  } catch {
    /* si GHL no responde, el acceso en la app ya quedó guardado */
  }
}
