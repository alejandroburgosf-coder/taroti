import { useCallback, useEffect, useRef, useState } from 'react'
import { loadStripe, type StripeEmbeddedCheckout } from '@stripe/stripe-js'
import { supabase, useAcceso } from '../lib/acceso'
import { HOTMART_COMPRAS, STRIPE } from '../config'
import { EntrarConCorreo } from './Acceso'
import { toast } from './Marco'

// Pago de Hotmart DENTRO de la app: la página de pago se abre en una hoja a pantalla completa
// (checkoutMode=2 es el modo «incrustado» de Hotmart). La persona no sale de Taroti.
export function PagoDentro({ url, titulo, cerrar, incrustado = true }: { url: string; titulo: string; cerrar: () => void; incrustado?: boolean }) {
  const { recargar } = useAcceso()
  const [cargada, setCargada] = useState(false)

  useEffect(() => {
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = antes }
  }, [])

  async function terminar() {
    // Si ya pagó, el aviso de Hotmart abre su plan en segundos: lo volvemos a mirar al cerrar.
    await recargar().catch(() => 0)
    cerrar()
  }

  const src = incrustado ? url + (url.includes('?') ? '&' : '?') + 'checkoutMode=2' : url
  return (
    <div className="pago" role="dialog" aria-modal="true" aria-label={titulo}>
      <header className="pago-barra">
        <button className="btn ghost small" onClick={terminar}>← Volver a Taroti</button>
        <strong className="small">🔒 {titulo}</strong>
      </header>
      {!cargada && <p className="center muted mt16">Cargando…</p>}
      <iframe
        title={titulo}
        src={src}
        allow="payment *; clipboard-write"
        onLoad={() => setCargada(true)}
        style={{ opacity: cargada ? 1 : 0 }}
      />
      <p className="pago-pie small muted center">
        Pago seguro con Hotmart. ¿No se ve bien? <a href={url} target="_blank" rel="noopener noreferrer">Ábrelo aquí</a>.
      </p>
    </div>
  )
}

// ───────────────────────── Stripe ─────────────────────────
// Pago con Stripe DENTRO de Taroti: el formulario de Stripe se monta en esta misma pantalla.
// Tarjeta, Apple Pay, Google Pay y PayPal. Sin Link (pedía códigos por SMS).

type Respuesta = { error?: string; clientSecret?: string; listo?: boolean; estado?: string; planes?: PlanServidor[] }
export type PlanServidor = { plan: 'circulo' | 'familia' | 'esencial' | 'aquelarre'; estado: 'activo' | 'cancelado' | 'revocado'; hasta: string; via: 'stripe' | 'hotmart' | 'otro' }

export async function llamarPago(accion: string, datos: Record<string, unknown> = {}): Promise<Respuesta> {
  if (!supabase) return { error: 'Muy pronto disponible.' }
  const { data, error } = await supabase.functions.invoke('stripe-pago', { body: { accion, ...datos } })
  if (error) {
    try {
      const cuerpo = await (error as { context?: Response }).context?.json()
      if (cuerpo?.error) return { error: cuerpo.error }
    } catch {
      /* sin detalle */
    }
    return { error: 'No pudimos conectar con el pago. Revisa tu internet y prueba otra vez.' }
  }
  return data as Respuesta
}

// Tras pagar, el plan se abre en segundos: lo comprobamos varias veces
export async function esperarPlan(recargar: () => Promise<number>, sesion?: string) {
  for (let i = 0; i < 8; i++) {
    if (sesion) await llamarPago('confirmar', { sesion }).catch(() => null)
    if ((await recargar().catch(() => 0)) > 0) return true
    await new Promise((r) => setTimeout(r, 1500))
  }
  return false
}

export function PagoStripe({ plan, periodo = 'mensual', titulo, emailInicial, cerrar }: { plan: 'circulo' | 'familia' | 'esencial'; periodo?: string; titulo: string; emailInicial?: string; cerrar: () => void }) {
  const { email, recargar } = useAcceso()
  const caja = useRef<HTMLDivElement>(null)
  const [fase, setFase] = useState<'cargando' | 'pagando' | 'abriendo' | 'listo' | 'error'>('cargando')
  const [error, setError] = useState('')

  useEffect(() => {
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = antes }
  }, [])

  useEffect(() => {
    if (!email) return
    let vivo = true
    let pago: StripeEmbeddedCheckout | null = null
    let sesion = ''
    ;(async () => {
      // Primero pedimos el pago a nuestro servidor: si falla, mostramos un aviso claro en español
      const [stripe, r] = await Promise.all([loadStripe(STRIPE.clavePublica), llamarPago('abrir', { plan, periodo })])
      if (!stripe) throw new Error('stripe')
      if (!r.clientSecret) {
        setError(r.error ?? '')
        throw new Error(r.error ?? 'pago')
      }
      const secreto = r.clientSecret
      sesion = secreto.split('_secret_')[0]
      pago = await stripe.createEmbeddedCheckoutPage({
        fetchClientSecret: async () => secreto,
        onComplete: async () => {
          setFase('abriendo')
          const ok = await esperarPlan(recargar, sesion)
          setFase(ok ? 'listo' : 'error')
          if (!ok) setError('Tu pago entró bien. Tu plan tarda un poco más en abrirse: cierra y vuelve a abrir Taroti en unos minutos.')
        },
      })
      if (!vivo) return pago.destroy()
      if (caja.current) pago.mount(caja.current)
      setFase('pagando')
    })().catch(() => {
      if (!vivo) return
      setFase('error')
      setError((e) => e || 'No pudimos abrir el pago. Revisa tu internet y prueba otra vez.')
    })
    return () => {
      vivo = false
      pago?.destroy()
    }
  }, [email, plan, periodo, recargar])

  return (
    <div className="pago" role="dialog" aria-modal="true" aria-label={titulo}>
      <header className="pago-barra">
        <button className="btn ghost small" onClick={cerrar}>← Volver a Taroti</button>
        <strong className="small">🔒 {titulo}</strong>
      </header>
      <div className="pago-cuerpo">
        {!email && (
          <div className="stack" style={{ padding: 16 }}>
            <h2>Primero, tu correo</h2>
            <p className="muted">Tu plan queda unido a tu correo. Así lo abres en cualquier móvil.</p>
            <EntrarConCorreo emailInicial={emailInicial} alEntrar={() => {}} />
          </div>
        )}
        {email && fase === 'cargando' && <p className="center muted mt16">Cargando el pago seguro…</p>}
        {fase === 'abriendo' && <p className="center mt16">✨ Abriendo tu plan…</p>}
        {fase === 'listo' && (
          <div className="stack center" style={{ padding: 24, alignItems: 'center' }}>
            <img className="avatar" src="/taroti.png" alt="" width={96} height={96} />
            <h2>¡Bienvenida al {titulo}!</h2>
            <p className="muted">Tu plan ya está abierto. Te llega el recibo a {email}.</p>
            <button className="btn block" onClick={() => { cerrar(); if (plan === 'esencial') location.assign('/esencial?formulario=1') }}>{plan === 'esencial' ? 'Ir a mi Formación' : 'Empezar'}</button>
          </div>
        )}
        {fase === 'error' && (
          <div className="stack center" style={{ padding: 24 }}>
            <p>{error}</p>
            <button className="btn white block" onClick={cerrar}>Volver</button>
          </div>
        )}
        <div ref={caja} style={{ display: email && fase === 'pagando' ? 'block' : 'none' }} />
      </div>
      <p className="pago-pie small muted center">Pago seguro con Stripe. Taroti nunca ve tu tarjeta.</p>
    </div>
  )
}

// «Mi plan»: ver hasta cuándo, cancelar o reanudar sin salir de Taroti
export function MiPlan({ cerrar }: { cerrar: () => void }) {
  const { recargar } = useAcceso()
  const [planes, setPlanes] = useState<PlanServidor[] | null>(null)
  const [error, setError] = useState('')
  const [preguntando, setPreguntando] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [hotmart, setHotmart] = useState(false)

  const cargar = useCallback(async () => {
    const r = await llamarPago('estado')
    if (r.error) setError(r.error)
    else setPlanes((r.planes ?? []).filter((p) => p.estado !== 'revocado' && new Date(p.hasta) > new Date()))
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function cambiar(accion: 'cancelar' | 'reanudar', plan: string) {
    setOcupado(true)
    const r = await llamarPago(accion, { plan })
    setOcupado(false)
    setPreguntando(null)
    if (r.error) return setError(r.error)
    toast(accion === 'cancelar' ? 'Listo. Tu plan no se renovará.' : 'Listo. Tu plan sigue activo.')
    await recargar().catch(() => 0)
    cargar()
  }

  const fecha = (d: string) => new Date(d).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })
  const nombre: Record<string, string> = { circulo: 'Círculo Consciente', familia: 'Familia Consciente', esencial: 'Plan Esencial', aquelarre: 'Aquelarre Consciente' }

  if (hotmart) return <PagoDentro url={HOTMART_COMPRAS} titulo="Mi plan en Hotmart" incrustado={false} cerrar={() => setHotmart(false)} />
  return (
    <div className="pago" role="dialog" aria-modal="true" aria-label="Mi plan">
      <header className="pago-barra">
        <button className="btn ghost small" onClick={cerrar}>← Volver</button>
        <strong className="small">Mi plan</strong>
      </header>
      <div className="pago-cuerpo stack" style={{ padding: 16 }}>
        {!planes && !error && <p className="center muted">Cargando…</p>}
        {error && <p className="center">{error}</p>}
        {planes?.length === 0 && <p className="center muted">Ahora no tienes ningún plan de pago.</p>}
        {planes?.map((p) => (
          <section key={p.plan} className="card stack">
            <h2>{nombre[p.plan]}</h2>
            {p.via === 'otro' && <p className="small muted">Acceso regalado por la escuela.</p>}
            {p.via !== 'otro' && p.estado === 'activo' && <p className="small">Se renueva sola. Próximo cobro antes del <strong>{fecha(p.hasta)}</strong>. Te avisamos por correo.</p>}
            {p.estado === 'cancelado' && <p className="small">Cancelado. Sigues con acceso hasta el <strong>{fecha(p.hasta)}</strong>.</p>}
            {p.via === 'stripe' && p.estado === 'activo' && preguntando !== p.plan && (
              <button className="btn white block" onClick={() => setPreguntando(p.plan)}>Cancelar mi plan</button>
            )}
            {p.via === 'stripe' && preguntando === p.plan && (
              <div className="stack" role="alertdialog" aria-label="Cancelar plan">
                <p className="small">¿Seguro? Conservas todo hasta el {fecha(p.hasta)} y después no se cobra más.</p>
                <button className="btn block" style={{ background: '#c0392b' }} disabled={ocupado} onClick={() => cambiar('cancelar', p.plan)}>Sí, cancelar</button>
                <button className="btn white block" onClick={() => setPreguntando(null)}>No, seguir</button>
              </div>
            )}
            {p.via === 'stripe' && p.estado === 'cancelado' && (
              <button className="btn block" disabled={ocupado} onClick={() => cambiar('reanudar', p.plan)}>Seguir con mi plan</button>
            )}
            {p.via === 'hotmart' && <button className="btn white block" onClick={() => setHotmart(true)}>Gestionar en Hotmart</button>}
          </section>
        ))}
        <p className="small muted center">¿Dudas con un cobro? Escríbenos a hola@aleburgos.com.</p>
      </div>
    </div>
  )
}
