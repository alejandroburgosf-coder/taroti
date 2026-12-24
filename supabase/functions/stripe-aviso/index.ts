// Recibe los avisos (webhooks) de Stripe y abre o cierra el acceso en Taroti.
// Seguridad: del aviso solo usamos su id y volvemos a pedir el evento a Stripe con nuestra clave.
// Así un aviso falso no puede abrir nada. Los avisos de otras ventas (GHL, talleres) se ignoran.
import type Stripe from 'npm:stripe@23.4.0'
import { avisarGHL, cuponRegalo, guardarDesdeSuscripcion, sb, stripe } from '../_shared/stripe.ts'

async function suscripcionDe(id: string | null | undefined) {
  if (!id) return null
  return await stripe.subscriptions.retrieve(id)
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok')
  let id = ''
  try {
    id = String((await req.json())?.id ?? '')
  } catch {
    return new Response('json', { status: 400 })
  }
  if (!id.startsWith('evt_')) return new Response('id', { status: 400 })

  let evento: Stripe.Event
  try {
    evento = await stripe.events.retrieve(id)
  } catch {
    return new Response('evento desconocido', { status: 400 })
  }

  const anotar = (email: string, resultado: string) =>
    sb.from('eventos_stripe').insert({ evento_id: evento.id, tipo: evento.type, email, resultado }).then(() => {}, () => {})

  try {
    const o: any = evento.data.object
    let sub: Stripe.Subscription | null = null

    switch (evento.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        if (o.metadata?.app !== 'taroti') return new Response('ok')
        sub = await suscripcionDe(o.subscription)
        // Tarjeta regalo de Navidad: se aplica al siguiente cobro del plan (tras los 3 días por 1 USD)
        if (sub && Number(o.metadata?.premio) > 0) {
          // Sin prueba, el descuento ya se aplicó al pagar (la sesión lo trae en total_details)
          const yaAplicado = (o.total_details?.amount_discount ?? 0) > 0 || (sub.discounts?.length ?? 0) > 0
          if (!yaAplicado) await stripe.subscriptions.update(sub.id, { discounts: [{ coupon: await cuponRegalo(Number(o.metadata.premio)) }] })
          await sb.from('regalo_navidad').update({ usado: true }).eq('email', String(o.metadata.email ?? ''))
        }
        break
      case 'invoice.paid': {
        // Vale para versiones nuevas (parent.subscription_details) y antiguas (subscription_details + subscription) de la API
        const det = o.parent?.subscription_details ?? o.subscription_details
        const subId = det?.subscription ?? o.subscription
        if (det?.metadata?.app !== 'taroti') return new Response('ok')
        sub = await suscripcionDe(typeof subId === 'string' ? subId : subId?.id)
        break
      }
      case 'customer.subscription.trial_will_end': {
        // Al empezar la prueba de 3 días (Stripe avisa 3 días antes del fin): aviso para que GHL mande el correo
        if (o.metadata?.app !== 'taroti') return new Response('ok')
        const email = String(o.metadata?.email ?? '')
        const item = o.items?.data?.[0]
        await avisarGHL({
          email,
          plan: o.metadata?.plan,
          periodo: o.metadata?.periodo,
          evento: 'fin_de_prueba',
          fecha_cobro: o.trial_end ? new Date(o.trial_end * 1000).toISOString() : null,
          importe_usd: item?.price?.unit_amount ? item.price.unit_amount / 100 : null,
        })
        await anotar(email, 'aviso fin de prueba')
        return new Response('ok')
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        if (o.metadata?.app !== 'taroti') return new Response('ok')
        sub = o as Stripe.Subscription
        break
      case 'charge.refunded':
      case 'charge.dispute.created': {
        // Devolución o reclamación: se cierra el acceso de ese cliente en Taroti
        if (evento.type === 'charge.refunded' && !o.refunded) return new Response('ok')
        const cliente = typeof o.customer === 'string' ? o.customer : o.customer?.id
        if (!cliente) return new Response('ok')
        const { data, error } = await sb
          .from('accesos')
          .update({ estado: 'revocado', hasta: new Date().toISOString(), actualizado: new Date().toISOString() })
          .eq('stripe_cliente', cliente)
          .select('email')
        if (error) throw error
        if (data?.length) await anotar(data[0].email, 'revocado')
        return new Response('ok')
      }
      default:
        return new Response('ok')
    }

    if (!sub) return new Response('ok')
    // El estado más fresco de la suscripción, por si los avisos llegan desordenados
    if (evento.type !== 'customer.subscription.deleted') sub = await stripe.subscriptions.retrieve(sub.id)
    const resultado = await guardarDesdeSuscripcion(sub, evento.type)
    await anotar(String(sub.metadata?.email ?? ''), resultado)
    return new Response('ok')
  } catch (e) {
    // 500: Stripe vuelve a enviar el aviso más tarde y nadie se queda sin su acceso
    console.error('stripe-aviso', evento.type, e)
    await anotar('', 'error')
    return new Response('error', { status: 500 })
  }
})
