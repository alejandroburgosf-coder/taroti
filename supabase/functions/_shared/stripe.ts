// Stripe compartido por las funciones de pago de Taroti.
// Secreto necesario: STRIPE_SECRET_KEY. Opcional: GHL_WEBHOOK (avisos a GHL).
import Stripe from 'npm:stripe@23.4.0'
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'

export const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  httpClient: Stripe.createFetchHttpClient(),
})

export const sb: SupabaseClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

export type PlanPago = 'circulo' | 'familia' | 'esencial'
export type Periodo = 'mensual' | 'trimestral' | 'semestral'

// Cada precio vive en Stripe y se encuentra por su «lookup key».
// Si aún no existe, se crea la primera vez que alguien quiere pagar.
type Precio = { clave: string; nombre: string; centavos: number; meses: number }
export const PRECIOS: Record<PlanPago, Partial<Record<Periodo, Precio>>> = {
  circulo: {
    mensual: { clave: 'taroti_circulo_mensual_usd', nombre: 'Taroti · Círculo Consciente', centavos: 3300, meses: 1 },
    trimestral: { clave: 'taroti_circulo_trimestral_usd', nombre: 'Taroti · Círculo Consciente', centavos: 7900, meses: 3 },
    semestral: { clave: 'taroti_circulo_semestral_usd', nombre: 'Taroti · Círculo Consciente', centavos: 13900, meses: 6 },
  },
  familia: {
    mensual: { clave: 'taroti_familia_mensual_usd', nombre: 'Taroti · Familia Consciente', centavos: 9700, meses: 1 },
  },
  // Esencial: las lecciones de la Formación Esencial (y el Círculo).
  // Trimestral: además, 1 meditación personalizada por trimestre y un directo de preguntas y respuestas cada lunes.
  esencial: {
    mensual: { clave: 'taroti_esencial_mensual_usd', nombre: 'Taroti · Plan Esencial', centavos: 9700, meses: 1 },
    trimestral: { clave: 'taroti_esencial_trimestral_usd', nombre: 'Taroti · Plan Esencial', centavos: 19700, meses: 3 },
  },
}

// Oferta de Reyes: precio rebajado para quien entre antes del fin. Lo mantiene mientras siga suscrita.
export const OFERTA = {
  hasta: Date.parse('2027-01-06T23:59:59+01:00'),
  precios: {
    circulo: {
      trimestral: { clave: 'taroti_circulo_trimestral_reyes27_usd', nombre: 'Taroti · Círculo Consciente', centavos: 5900, meses: 3 },
      semestral: { clave: 'taroti_circulo_semestral_reyes27_usd', nombre: 'Taroti · Círculo Consciente', centavos: 9900, meses: 6 },
    },
  } as Partial<Record<PlanPago, Partial<Record<Periodo, Precio>>>>,
}
export const hayOferta = () => Date.now() <= OFERTA.hasta

// Regalo de Navidad: cada persona elige 1 regalo por intuición. Todas ganan; el importe sale al azar (sin trucos). Vale 48 horas.
export const REGALO = {
  horas: 48,
  // [centavos, probabilidad]
  premios: [[1000, 45], [1500, 35], [2000, 15], [2500, 5]] as [number, number][],
}
export function sortearPremio(): number {
  const total = REGALO.premios.reduce((s, [, p]) => s + p, 0)
  let r = crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 * total
  for (const [c, p] of REGALO.premios) {
    if ((r -= p) < 0) return c
  }
  return REGALO.premios[0][0]
}
export async function cuponRegalo(centavos: number): Promise<string> {
  const id = `taroti_regalo_${centavos}`
  try {
    return (await stripe.coupons.retrieve(id)).id
  } catch {
    return (await stripe.coupons.create({ id, amount_off: centavos, currency: 'usd', duration: 'once', name: `Tarjeta regalo de Navidad · ${centavos / 100} USD` })).id
  }
}

// Primeros 3 días por 1 USD (solo la primera vez que alguien se suscribe)
export const PRUEBA = { clave: 'taroti_prueba_3dias_usd', nombre: 'Taroti · Primeros 3 días', centavos: 100, dias: 3 }

export function esPlan(p: unknown): p is PlanPago {
  return p === 'circulo' || p === 'familia' || p === 'esencial'
}
export function esPeriodo(p: unknown): p is Periodo {
  return p === 'mensual' || p === 'trimestral' || p === 'semestral'
}

async function productoDe(nombre: string, plan: string) {
  const busca = await stripe.products.search({ query: `metadata['app']:'taroti' AND metadata['plan']:'${plan}' AND active:'true'`, limit: 1 })
  return busca.data[0]?.id ?? (await stripe.products.create({ name: nombre, metadata: { app: 'taroti', plan } })).id
}

export async function precioDe(plan: PlanPago, periodo: Periodo): Promise<string | null> {
  const p = (hayOferta() && OFERTA.precios[plan]?.[periodo]) || PRECIOS[plan][periodo]
  if (!p) return null
  const lista = await stripe.prices.list({ lookup_keys: [p.clave], active: true, limit: 1 })
  if (lista.data[0]) return lista.data[0].id
  const precio = await stripe.prices.create({
    product: await productoDe(p.nombre, plan),
    currency: 'usd',
    unit_amount: p.centavos,
    recurring: { interval: 'month', interval_count: p.meses },
    lookup_key: p.clave,
    metadata: { app: 'taroti', plan, periodo },
  })
  return precio.id
}

export async function precioPrueba(): Promise<string> {
  const lista = await stripe.prices.list({ lookup_keys: [PRUEBA.clave], active: true, limit: 1 })
  if (lista.data[0]) return lista.data[0].id
  const precio = await stripe.prices.create({
    product: await productoDe(PRUEBA.nombre, 'prueba'),
    currency: 'usd',
    unit_amount: PRUEBA.centavos,
    lookup_key: PRUEBA.clave,
    metadata: { app: 'taroti', plan: 'prueba' },
  })
  return precio.id
}

// ¿Ya tuvo alguna suscripción de Taroti? Entonces ya usó su prueba
export async function yaSeSuscribio(cliente: string | undefined): Promise<boolean> {
  if (!cliente) return false
  const subs = await stripe.subscriptions.list({ customer: cliente, status: 'all', limit: 100 })
  return subs.data.some((s) => s.metadata?.app === 'taroti')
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
    inicio: new Date(sub.start_date * 1000).toISOString(),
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
