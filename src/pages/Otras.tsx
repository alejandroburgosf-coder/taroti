import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { HojaInstalar, useInstalar } from '../components/Instalar'
import { Cabecera, EnlaceExterno, toast } from '../components/Marco'
import { CURSOS, ENLACES, MEDITACIONES, OFERTA, PLANES } from '../config'
import { EnlacesLegales } from './Legal'
import { useEstado } from '../lib/estado'
import { useAcceso } from '../lib/acceso'
import { YaTengoElPlan } from '../components/Acceso'
import { Portada } from '../components/Portada'
import { MiPlan, PagoStripe, esperarPlan } from '../components/Pago'
import { RegaloNavidad, TarjetaRegalo, hayNavidad, regaloVigente, useRegalo } from '../components/Regalo'


export function Familia() {
  const canales = [
    { n: 'Carta del día', e: '☀️', c: 'var(--butter)', a: 'carta-dia' },
    { n: 'Carta de la semana', e: '🌈', c: 'var(--lilac)', a: 'carta-semana' },
    { n: 'Consejo de Taroti', e: '💬', c: 'var(--mint)', a: 'consejo' },
  ]
  return (
    <main className="app stack">
      <Cabecera titulo="Tu familia" sub="Familia Tarot Consciente" />
      <section className="card" style={{ background: 'linear-gradient(135deg, var(--lilac), var(--peach))', border: 'none' }}>
        <h2>Tu casa del tarot consciente 💜</h2>
        <p className="mt8">Cada día tienes aquí tu carta, un consejo de Taroti y los directos con Alejandro.</p>
        <Link to="/" className="btn block mt16">Ver el contenido de hoy</Link>
      </section>
      <h2 className="mt8">Lo que encontrarás</h2>
      <div className="grid2">
        {canales.map((x) => (
          <Link key={x.n} to={'/#' + x.a} className="tile" style={{ background: x.c }}>
            <span className="emoji" aria-hidden="true">{x.e}</span>
            <span>{x.n}</span>
          </Link>
        ))}
        <a href="#directos" className="tile" style={{ background: 'var(--sky)' }} onClick={(e) => { e.preventDefault(); document.getElementById('directos')?.scrollIntoView({ behavior: 'smooth' }) }}>
          <span className="emoji" aria-hidden="true">🎥</span>
          <span>Directos</span>
        </a>
      </div>
      <section id="directos" className="card stack" style={{ background: 'var(--sky)', border: 'none', gap: 8 }}>
        <p className="label">🎥 Directos</p>
        <h3>{ENLACES.directo.titulo}</h3>
        <p className="small">{ENLACES.directo.cuando}</p>
        <p className="small muted">Te avisaremos aquí del próximo directo. Las grabaciones quedarán dentro de la app.</p>
      </section>
    </main>
  )
}

export function Aprender() {
  const nav = useNavigate()
  const destino: Record<string, string> = { regalos: '/arcano', circulo: '/circulo' }
  return (
    <main className="app stack">
      <Cabecera titulo="Aprender" sub="Tus cursos y regalos" />
      <Link to="/meditaciones" className="card row" style={{ textDecoration: 'none', color: 'inherit', background: 'var(--lilac)', border: 'none' }}>
        <span style={{ fontSize: 30 }} aria-hidden="true">🧘</span>
        <span style={{ flex: 1 }}><strong>Meditaciones guiadas</strong><br /><span className="small muted">{MEDITACIONES.length} meditaciones con la voz de Alejandro</span></span>
        <span aria-hidden="true" style={{ fontWeight: 900, color: 'var(--primary)' }}>›</span>
      </Link>
      <div className="grid2">
        {CURSOS.map((c) => (
          <button key={c.id} className="tile" style={{ background: c.color, textAlign: 'left' }}
            onClick={() => (destino[c.id] ? nav(destino[c.id]) : toast('Muy pronto dentro de la app ✨'))}>
            {!c.planes.includes('gratis') && <span className="candado" aria-label="Con plan">🔑</span>}
            <span className="emoji" aria-hidden="true">{c.emoji}</span>
            <span>{c.nombre}<br /><span className="small muted" style={{ fontWeight: 600 }}>{c.desc}</span></span>
          </button>
        ))}
      </div>
      <p className="small muted center">🔑 Los cursos llegan muy pronto a Taroti.</p>
    </main>
  )
}

export function Meditaciones() {
  const nav = useNavigate()
  const { perfil } = useEstado()
  const { tiene } = useAcceso()
  const activo = tiene('circulo')
  const [elegida, setElegida] = useState<string | null>(null)
  const [pidiendo, setPidiendo] = useState(false)
  const abrir = (id: string) => (activo ? nav(`/meditacion/${id}`) : setElegida(id))
  return (
    <main className="app stack">
      <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => nav(-1)}>← Volver</button>
      <header className="stack" style={{ gap: 6 }}>
        <p className="label">Meditaciones</p>
        <h1>Un momento para ti</h1>
        <p className="muted">Ponte cómodo o cómoda, usa auriculares y déjate guiar por la voz de Alejandro.</p>
      </header>
      {!activo && (
        <section className="card row" style={{ background: '#fff', gap: 12 }}>
          <span style={{ fontSize: 26 }} aria-hidden="true">🔒</span>
          <p className="small" style={{ flex: 1 }}><strong>Incluidas en el Círculo Consciente (33 USD/mes).</strong> Si ya eres del Círculo, toca una y entra con tu correo.</p>
        </section>
      )}
      <p className="small muted">Las meditaciones te acompañan a relajarte. No sustituyen un tratamiento médico ni psicológico.</p>
      {MEDITACIONES.map((m) => (
        <button key={m.id} onClick={() => abrir(m.id)} className="card row" style={{ color: 'inherit', background: m.color, border: 'none', textAlign: 'left', width: '100%', font: 'inherit', cursor: 'pointer' }} aria-label={activo ? m.nombre : `${m.nombre}. Bloqueada: incluida en el Círculo Consciente`}>
          <span style={{ width: 64, flex: 'none', position: 'relative' }} aria-hidden="true">
            <Portada serie={m.serie} emoji={m.emoji} />
            {!activo && <span style={{ position: 'absolute', right: -6, bottom: -6, width: 26, height: 26, borderRadius: 13, background: 'var(--primary)', display: 'grid', placeItems: 'center', fontSize: 13, border: '2px solid #fff' }}>🔒</span>}
          </span>
          <span style={{ flex: 1 }}>
            <span className="small muted" style={{ fontWeight: 800 }}>{m.serie} · {m.minutos} min</span><br />
            <strong>{m.nombre}</strong><br />
            <span className="small muted">{m.desc}</span>
          </span>
          <span aria-hidden="true" style={{ fontSize: 20, color: 'var(--primary)' }}>{activo ? '▶' : '🔒'}</span>
        </button>
      ))}
      {elegida && (
        <div className="velo" role="presentation" onClick={() => { setElegida(null); setPidiendo(false) }} onKeyDown={(e) => { if (e.key === 'Escape') { setElegida(null); setPidiendo(false) } }}>
          <div className="hoja stack" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Meditación bloqueada">
            <button className="btn ghost small" style={{ alignSelf: 'flex-end' }} onClick={() => { setElegida(null); setPidiendo(false) }} aria-label="Cerrar" autoFocus>✕</button>
            <p style={{ fontSize: 40, textAlign: 'center' }} aria-hidden="true">🔒</p>
            <h2 className="center">{MEDITACIONES.find((m) => m.id === elegida)?.nombre}</h2>
            {!pidiendo ? (
              <>
                <p className="center muted">Esta meditación es parte del <strong>Círculo Consciente</strong>: todas las meditaciones, rituales de luna y más por 33 USD al mes.</p>
                <Link className="btn block" to="/planes">Unirme al Círculo</Link>
                <button className="btn ghost block" onClick={() => setPidiendo(true)}>Ya soy del Círculo</button>
              </>
            ) : (
              <YaTengoElPlan plan="circulo" emailPerfil={perfil?.email} alAbrir={() => { const id = elegida; setElegida(null); setPidiendo(false); nav(`/meditacion/${id}`) }} />
            )}
          </div>
        </div>
      )}
    </main>
  )
}

// Planes: pocas decisiones. Arriba la oferta; la tarjeta regalo se ve como tarjeta y se descuenta en el recibo.
// Dos niveles: Círculo (nivel 1, conectar) y Esencial (nivel 2, aprender, incluye el Círculo). El Aquelarre, al final.
type Rasgo = { t: string; soloTrimestral?: boolean }
const VISTA: Record<'circulo' | 'esencial', { periodos: ('mensual' | 'trimestral' | 'semestral')[]; promesa: string; rasgos: Rasgo[]; boton: string; extra?: Record<string, string> }> = {
  circulo: {
    periodos: ['semestral', 'mensual'],
    promesa: 'Tu Tarot cada semana, para conectar contigo.',
    rasgos: [{ t: 'Lectura de 3 cartas cada lunes' }, { t: 'Rituales de luna nueva y llena' }, { t: 'Todas las meditaciones de Alejandro' }],
    boton: 'Empezar por 1 USD',
  },
  esencial: {
    periodos: ['trimestral', 'mensual'],
    promesa: 'Aprende a leerte el Tarot desde cero.',
    rasgos: [
      { t: 'La Formación Esencial: 21 lecciones que se abren solas' },
      { t: 'A tu ritmo, cuando quieras' },
      { t: 'Todo el Círculo incluido' },
      { t: 'Tu meditación personalizada cada trimestre, con tu nombre', soloTrimestral: true },
      { t: '4 directos de preguntas y respuestas con Alejandro', soloTrimestral: true },
    ],
    boton: 'Empezar mi Formación',
    extra: { trimestral: 'Con tu meditación personalizada y 4 directos', mensual: 'Solo las lecciones' },
  },
}

type Camino = 'circulo' | 'esencial' | 'profesional'
const NIVEL: Record<Camino, { nivel: number; nombre: string; para: string }> = {
  circulo: { nivel: 1, nombre: 'Círculo', para: 'Para conectar' },
  esencial: { nivel: 2, nombre: 'Esencial', para: 'Para aprender' },
  profesional: { nivel: 3, nombre: 'Profesional', para: 'Para formarte' },
}

export function Planes() {
  const { perfil } = useEstado()
  const { email, recargar } = useAcceso()
  const correo = email ?? perfil?.email ?? ''
  const [conStripe, setConStripe] = useState<{ plan: 'circulo' | 'esencial'; periodo: string; titulo: string } | null>(null)
  const [camino, setCamino] = useState<Camino>('circulo')
  const [periodos, setPeriodos] = useState<Record<string, string>>({ circulo: 'semestral', esencial: 'trimestral' })
  const regalo = useRegalo()
  const [verRegalo, setVerRegalo] = useState(false)
  const vigente = regaloVigente(regalo)
  const descuento = vigente ? regalo.importe / 100 : 0
  const nav = useNavigate()
  // Vuelta del pago: Stripe regresa a /planes?pago=cs_… y abrimos el plan aquí
  useEffect(() => {
    const sesion = new URLSearchParams(location.search).get('pago')
    if (!sesion?.startsWith('cs_')) return
    history.replaceState(null, '', '/planes')
    toast('✨ Abriendo tu plan…')
    esperarPlan(recargar, sesion).then((ok) => {
      toast(ok ? '¡Listo! Tu plan ya está abierto.' : 'Tu pago entró bien. Tu plan se abrirá en unos minutos.')
      if (ok) nav('/')
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const deVenta = camino === 'profesional' ? 'esencial' : camino
  const plan = PLANES.find((p) => p.id === deVenta)!
  const vista = VISTA[deVenta]
  const aquelarre = PLANES.find((p) => p.id === 'aquelarre')!
  const oferta = Date.now() <= OFERTA.hasta
  const precioDe = (x: { id: string; total: number }) => (deVenta === 'circulo' && oferta && OFERTA.precios[x.id as 'trimestral']) || x.total
  const opciones = vista.periodos.map((id) => plan.periodos!.find((x) => x.id === id)!).filter(Boolean)
  const elegido = opciones.find((x) => x.id === periodos[deVenta]) ?? opciones[0]
  const mensual = plan.periodos!.find((x) => x.id === 'mensual')!.total
  const semanas = (m: number) => (m * 52) / 12
  const usd = (n: number) => n.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const cada = (m: number) => (m === 1 ? 'al mes' : `cada ${m} meses`)
  const total = precioDe(elegido)
  const primero = Math.max(0, total - descuento)
  const trimestral = elegido.id === 'trimestral'
  const whatsapp = ENLACES.whatsappEscuela
    ? `https://wa.me/${ENLACES.whatsappEscuela}?text=${encodeURIComponent('Hola, quiero información para formarme como Tarotista Consciente profesional.')}`
    : ENLACES.aquelarreContacto

  return (
    <main className="app stack">
      {conStripe && <PagoStripe plan={conStripe.plan} periodo={conStripe.periodo} titulo={conStripe.titulo} emailInicial={correo} cerrar={() => setConStripe(null)} />}
      {verRegalo && <RegaloNavidad cerrar={() => setVerRegalo(false)} />}
      <Cabecera titulo="Elige tu camino" sub="Planes" />
      <p className="muted" style={{ marginTop: -6 }}>La app es gratis para siempre. Si quieres ir más hondo:</p>

      {oferta && (
        <section className="franja-oferta">
          <p className="fo-linea">👑 <strong>Oferta de Reyes</strong> · termina en <Falta hasta={OFERTA.hasta} /></p>
        </section>
      )}

      {/* La tarjeta regalo, como tarjeta: se ve que la tienes y que se aplica sola */}
      {vigente ? (
        <div className="regalo-en-planes">
          <TarjetaRegalo regalo={regalo} pequena />
          <p className="regalo-aplicada">✓ Se descuenta sola en el plan que elijas. Mira el recibo abajo.</p>
        </div>
      ) : hayNavidad() && regalo === null ? (
        <button className="franja-oferta fo-boton" onClick={() => setVerRegalo(true)}>🎁 Tienes un regalo de Navidad sin abrir · <u>Ábrelo</u></button>
      ) : null}

      {/* Dos niveles */}
      <div className="caminos" role="tablist" aria-label="Elige tu camino">
        {(['circulo', 'esencial', 'profesional'] as const).map((c) => (
          <button key={c} role="tab" aria-selected={camino === c} className={'camino tema-' + c + (camino === c ? ' activo' : '')} onClick={() => setCamino(c)}>
            {c === 'esencial' && <span className="camino-cinta">Recomendado</span>}
            <span className="nivel-barras" aria-hidden="true">{[1, 2, 3].map((n) => <i key={n} className={n <= NIVEL[c].nivel ? 'lleno' : ''} />)}</span>
            <span className="camino-nivel">Nivel {NIVEL[c].nivel}</span>
            <strong>{NIVEL[c].nombre}</strong>
            <span className="small">{NIVEL[c].para}</span>
            {c === 'esencial' && <span className="camino-incluye">+ Círculo</span>}
            {c === 'profesional' && <span className="camino-incluye">Con Alejandro</span>}
          </button>
        ))}
      </div>

      {camino === 'profesional' ? (
        <section className="plan tema-profesional">
          <h2 style={{ margin: 0 }}>Formación Profesional</h2>
          <p style={{ margin: '4px 0 14px' }}>¿Quieres formarte como Tarotista Consciente profesional? Es la formación completa, acompañada por Alejandro.</p>
          <p className="label" style={{ margin: '0 0 6px' }}>Qué incluye</p>
          <ul className="rasgos">
            {aquelarre.incluye.map((t) => (
              <li key={t}><span className="rasgo-marca" aria-hidden="true">✓</span><span>{t}</span></li>
            ))}
          </ul>
          <EnlaceExterno href={whatsapp} className="btn block btn-latido">Escríbenos por WhatsApp</EnlaceExterno>
          <p className="confianza small">💬 Te contamos todo sin compromiso</p>
        </section>
      ) : (
      <section className={'plan tema-' + camino}>
        <h2 style={{ margin: 0 }}>{plan.nombre}</h2>
        <p style={{ margin: '4px 0 14px' }}>{vista.promesa}</p>

        <div role="radiogroup" aria-label="Forma de pago" className="stack" style={{ gap: 10 }}>
          {opciones.map((x, i) => {
            const t = precioDe(x)
            const tachado = t < x.total ? x.total : x.antes
            const ahorro = Math.round((1 - t / (mensual * x.meses)) * 100)
            return (
              <button
                key={x.id}
                role="radio"
                aria-checked={x.id === elegido.id}
                className={'periodo' + (x.id === elegido.id ? ' activo' : '') + (i === 0 ? ' estrella' : '')}
                onClick={() => setPeriodos((s) => ({ ...s, [deVenta]: x.id }))}
              >
                {i === 0 && <span className="periodo-cinta">⭐ Recomendado{ahorro > 0 ? ` · ahorras ${ahorro} %` : ''}</span>}
                <span className="periodo-punto" aria-hidden="true" />
                <span className="stack" style={{ gap: 2, alignItems: 'flex-start', flex: 1 }}>
                  <strong>{x.nombre}</strong>
                  <span className="small muted">{tachado && <s>{tachado}</s>} <strong className={tachado ? 'rebajado' : ''}>{t} USD</strong> {cada(x.meses)}</span>
                  {vista.extra?.[x.id] && <span className="small" style={{ fontWeight: 700 }}>{vista.extra[x.id]}</span>}
                </span>
                <span className="periodo-semana">
                  <strong>{usd(t / semanas(x.meses))}</strong>
                  <span className="small muted">USD/semana</span>
                </span>
              </button>
            )
          })}
        </div>

        <p className="label" style={{ margin: '16px 0 6px' }}>Qué incluye</p>
        <ul className="rasgos">
          {vista.rasgos.map((r) => {
            const fuera = r.soloTrimestral && !trimestral
            return (
              <li key={r.t} className={fuera ? 'fuera' : r.soloTrimestral ? 'extra' : ''}>
                <span className="rasgo-marca" aria-hidden="true">{fuera ? '✕' : '✓'}</span>
                <span>{fuera ? <s>{r.t}</s> : r.t}{fuera && <span className="solo-trimestral">Solo en el trimestral</span>}</span>
              </li>
            )
          })}
        </ul>

        {/* Recibo: aquí se ve el descuento de la tarjeta */}
        <div className="recibo">
          {plan.prueba ? (
            <>
              <p className="recibo-fila"><span>Hoy, 3 días de prueba</span><strong>1 USD</strong></p>
              <p className="recibo-fila"><span>Desde el día 4 · {elegido.nombre.toLowerCase()}</span><span>{total} USD</span></p>
              {descuento > 0 && <p className="recibo-fila recibo-regalo"><span>🎁 Tu tarjeta regalo</span><strong>−{descuento} USD</strong></p>}
              {descuento > 0 && <p className="recibo-fila recibo-total"><span>Tu primer cobro</span><strong>{primero} USD</strong></p>}
            </>
          ) : (
            <>
              <p className="recibo-fila"><span>{plan.nombre} · {elegido.nombre.toLowerCase()}</span><span>{total} USD</span></p>
              {descuento > 0 && <p className="recibo-fila recibo-regalo"><span>🎁 Tu tarjeta regalo</span><strong>−{descuento} USD</strong></p>}
              <p className="recibo-fila recibo-total"><span>Hoy pagas</span><strong>{primero} USD</strong></p>
            </>
          )}
          <p className="small muted" style={{ margin: '6px 0 0' }}>Se renueva {cada(elegido.meses)} por {total} USD. Cancelas cuando quieras.</p>
        </div>

        <button className="btn block btn-latido" onClick={() => setConStripe({ plan: deVenta, periodo: elegido.id, titulo: plan.nombre })}>{vista.boton}</button>
        <p className="confianza small">🔒 Pago seguro · ✋ Cancelas en 2 toques · 💌 Aviso antes del cobro</p>
      </section>
      )}

      <details className="card small condiciones">
        <summary><strong>Condiciones y preguntas</strong></summary>
        <p>• Precios en dólares (USD). Tu banco puede cobrar en tu moneda con su cambio. Verás el total antes de pagar.</p>
        <p>• Círculo: los 3 días por 1 USD son solo la primera vez. Después se renueva solo según lo que elegiste. Oferta de Reyes: 99 USD cada 6 meses (o 59 USD cada 3 meses) para quien entre hasta el 6 de enero de 2027 a las 23:59 (hora de España); mantienes ese precio mientras sigas.</p>
        <p>• Esencial: las lecciones se abren día a día desde la compra. El trimestral suma una meditación personalizada por trimestre (lista en 24 a 48 horas) y 4 directos de preguntas y respuestas con Alejandro, los lunes a las 20:00 (hora de España).</p>
        <p>• Regalo de Navidad: una tarjeta regalo por correo, de 10 a 25 USD. Se descuenta sola del primer cobro de cualquier plan y vale 48 horas desde que la abres.</p>
        <p>• Sin permanencia: cancelas cuando quieras desde la app. Garantía de 7 días: si no te convence, te devolvemos el dinero.</p>
        <p>• Paga con tarjeta, Apple Pay o Google Pay. Al pagar aceptas los <Link to="/terminos">términos</Link> y la <Link to="/devoluciones">política de devoluciones</Link>.</p>
      </details>
    </main>
  )
}

// Cuenta atrás compacta: «13 d 10 h 33 min» o, con reloj, «46:32:53»
function Falta({ hasta, reloj = false }: { hasta: number; reloj?: boolean }) {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const f = Math.max(0, hasta - ahora)
  const dos = (n: number) => String(n).padStart(2, '0')
  const h = Math.floor(f / 36e5)
  if (reloj) return <strong className="numeros">{dos(h)}:{dos(Math.floor(f / 6e4) % 60)}:{dos(Math.floor(f / 1e3) % 60)}</strong>
  return <strong className="numeros">{Math.floor(h / 24)} d {h % 24} h {dos(Math.floor(f / 6e4) % 60)} min {dos(Math.floor(f / 1e3) % 60)} s</strong>
}

export function Perfil() {
  const { perfil, cerrarSesion, racha } = useEstado()
  const { email, nivel, salir, borrarMiCuenta } = useAcceso()
  const [borrando, setBorrando] = useState(false)
  const [gestionar, setGestionar] = useState(false)
  async function borrarCuenta() {
    await borrarMiCuenta()
    Object.keys(localStorage).filter((k) => k.startsWith('taroti.')).forEach((k) => localStorage.removeItem(k))
    cerrarSesion()
  }
  const nombrePlan = ['Gratis', 'Círculo Consciente', 'Familia Consciente', 'Aquelarre Consciente'][nivel] ?? 'Gratis'
  const { puede, instalar, abierta, cerrar } = useInstalar()
  const nav = useNavigate()
  return (
    <main className="app stack">
      <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => nav(-1)}>← Volver</button>
      <div className="center stack" style={{ alignItems: 'center' }}>
        <img className="avatar" src="/taroti.png" alt="" width={96} height={96} />
        <h1>{perfil?.nombre}</h1>
        <p className="muted">{perfil?.email}</p>
      </div>
      <section className="card stack">
        <div className="row between"><span className="muted">Días seguidos</span><strong>🔥 {racha.dias}</strong></div>
        <div className="row between"><span className="muted">Tu plan</span><strong>{email ? nombrePlan : 'Gratis'}</strong></div>
      </section>
      {puede && <button className="btn white block" onClick={instalar}>📲 Instalar Taroti en mi móvil</button>}
      <Link className="btn white block" to="/planes">Ver planes</Link>
      {nivel > 0 && <button className="btn white block" onClick={() => setGestionar(true)}>Cancelar o gestionar mi plan</button>}
      {gestionar && <MiPlan cerrar={() => setGestionar(false)} />}
      <button className="btn white block" onClick={async () => { await salir(); cerrarSesion(); nav('/bienvenida', { replace: true }) }}>Cerrar sesión</button>
      {!borrando ? (
        <button className="btn ghost block" onClick={() => setBorrando(true)}>Borrar mi cuenta</button>
      ) : (
        <section className="card stack" role="alertdialog" aria-label="Borrar mi cuenta">
          <h2>¿Borrar tu cuenta?</h2>
          <p className="small">Borramos tu cuenta, tu perfil y todo lo guardado en este móvil. No se puede deshacer.</p>
          {nivel > 0 && <p className="small"><strong>Ojo:</strong> esto no cancela tu plan. Cancélalo primero en «Cancelar o gestionar mi plan».</p>}
          <p className="small">Para dejar de recibir correos, usa «darte de baja» al final de cualquier correo.</p>
          <button className="btn block" style={{ background: '#c0392b' }} onClick={async () => { await borrarCuenta(); nav('/bienvenida', { replace: true }) }}>Sí, borrar todo</button>
          <button className="btn white block" onClick={() => setBorrando(false)}>No, volver</button>
        </section>
      )}
      <EnlacesLegales />
      {abierta && <HojaInstalar cerrar={cerrar} />}
    </main>
  )
}

export function Respira() {
  const { marcar } = useEstado()
  const nav = useNavigate()
  const [fase, setFase] = useState<'listo' | 'inhala' | 'sosten' | 'exhala' | 'fin'>('listo')
  const [vueltas, setVueltas] = useState(0)

  useEffect(() => {
    if (fase === 'listo' || fase === 'fin') return
    const dur = { inhala: 4000, sosten: 4000, exhala: 6000 }[fase]
    const t = setTimeout(() => {
      if (fase === 'inhala') setFase('sosten')
      else if (fase === 'sosten') setFase('exhala')
      else if (vueltas + 1 >= 4) { setFase('fin'); marcar('respira') }
      else { setVueltas(vueltas + 1); setFase('inhala') }
    }, dur)
    return () => clearTimeout(t)
  }, [fase, vueltas, marcar])

  const escala = fase === 'inhala' || fase === 'sosten' ? 1.15 : 0.8
  const dur = fase === 'inhala' ? 4 : fase === 'exhala' ? 6 : 0.3
  const texto = { listo: 'Empezar', inhala: 'Inhala…', sosten: 'Sostén…', exhala: 'Exhala…', fin: '💜' }[fase]

  return (
    <main className="app">
      <button className="btn ghost small" onClick={() => nav('/')}>← Volver</button>
      <div className="respira">
        <h1 className="center">Respira 1 minuto</h1>
        <button className="circulo-respira" style={{ transform: `scale(${escala})`, transition: `transform ${dur}s ease-in-out`, border: 'none' }}
          onClick={() => fase === 'listo' && setFase('inhala')} aria-live="polite">
          {texto}
        </button>
        <p className="muted center" style={{ maxWidth: 300 }}>
          {fase === 'fin' ? 'Muy bien. Tu cuerpo ya está más en calma. Llévate esta paz a tu día.' : 'Inhala 4 segundos, sostén 4 y suelta en 6. Cuatro veces.'}
        </p>
        {fase === 'fin' && <button className="btn" onClick={() => nav('/')}>Volver a Hoy</button>}
      </div>
    </main>
  )
}
