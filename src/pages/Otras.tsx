import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { HojaInstalar, useInstalar } from '../components/Instalar'
import { Cabecera, EnlaceExterno, toast } from '../components/Marco'
import { CURSOS, ENLACES, MEDITACIONES, PLANES, STRIPE } from '../config'
import { EnlacesLegales } from './Legal'
import { useEstado } from '../lib/estado'
import { useAcceso } from '../lib/acceso'
import { YaTengoElPlan } from '../components/Acceso'
import { Portada } from '../components/Portada'
import { MiPlan, PagoDentro, PagoStripe, esperarPlan } from '../components/Pago'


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

export function Planes() {
  const { perfil } = useEstado()
  const { email } = useAcceso()
  const correo = email ?? perfil?.email ?? ''
  const enlace = (base: string) => {
    if (!base) return ''
    const q = new URLSearchParams()
    if (correo) q.set('email', correo)
    if (perfil?.nombre) q.set('name', perfil.nombre)
    return base + (base.includes('?') ? '&' : '?') + q.toString()
  }
  const [pagando, setPagando] = useState<{ url: string; titulo: string } | null>(null)
  const [conStripe, setConStripe] = useState<{ plan: 'circulo' | 'familia'; periodo: string; titulo: string } | null>(null)
  const [periodo, setPeriodo] = useState<string>('trimestral')
  const dentro = (u: string) => u.startsWith('https://pay.hotmart.com/')
  const { recargar } = useAcceso()
  const nav = useNavigate()
  // Vuelta de PayPal: Stripe regresa a /planes?pago=cs_… y abrimos el plan aquí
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
  return (
    <main className="app stack">
      {pagando && <PagoDentro url={pagando.url} titulo={pagando.titulo} cerrar={() => setPagando(null)} />}
      {conStripe && <PagoStripe plan={conStripe.plan} periodo={conStripe.periodo} titulo={conStripe.titulo} emailInicial={correo} cerrar={() => setConStripe(null)} />}
      <Cabecera titulo="Elige tu camino" sub="Planes" />
      <p className="muted">La app es gratis para siempre. Si quieres ir más hondo, aquí tienes tus caminos.</p>
      {PLANES.filter((p) => !p.oculto).map((p) => (
        <section key={p.id} className={'plan' + (p.destacado ? ' destacado' : '')} style={{ background: p.color }}>
          {p.destacado && <span className="badge">Con Alejandro</span>}
          <h2>{p.nombre}</h2>
          {!p.periodos && <p className="mt8"><span className="precio">{p.precio}</span> <span className="muted">{p.periodo}</span></p>}
          {p.periodos && (() => {
            const elegido = p.periodos.find((x) => x.id === periodo) ?? p.periodos[0]
            const semanas = (m: number) => (m * 52) / 12
            const usd = (n: number) => n.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            const cada = (m: number) => (m === 1 ? 'cada mes' : `cada ${m} meses`)
            return (
              <div className="stack" style={{ gap: 8, margin: '10px 0 14px' }}>
                {p.prueba && <p className="badge" style={{ position: 'static', alignSelf: 'flex-start' }}>🎁 Primera semana por 1 USD</p>}
                <div role="radiogroup" aria-label="Forma de pago" className="stack" style={{ gap: 8 }}>
                  {p.periodos.map((x) => (
                    <button
                      key={x.id}
                      role="radio"
                      aria-checked={x.id === elegido.id}
                      className={'periodo' + (x.id === elegido.id ? ' activo' : '')}
                      onClick={() => setPeriodo(x.id)}
                    >
                      <span className="stack" style={{ gap: 2, alignItems: 'flex-start' }}>
                        <strong>{x.nombre}{x.destacado && <span className="periodo-etiqueta">Más elegido</span>}</strong>
                        <span className="small muted">{x.total} USD {cada(x.meses)}</span>
                      </span>
                      <span className="periodo-semana"><strong>{usd(x.total / semanas(x.meses))} USD</strong><span className="small muted">/semana</span></span>
                    </button>
                  ))}
                </div>
                <p className="small" style={{ margin: 0 }}>
                  {p.prueba
                    ? <>Hoy pagas <strong>1 USD</strong> por tu primera semana. Desde el día 8 se cobran <strong>{elegido.total} USD {cada(elegido.meses)}</strong>. Te avisamos por correo antes del cobro. Cancelas cuando quieras desde la app.</>
                    : <>Se cobran <strong>{elegido.total} USD {cada(elegido.meses)}</strong>. Cancelas cuando quieras desde la app.</>}
                </p>
              </div>
            )
          })()}
          <ul>{p.incluye.map((x) => <li key={x}>{x}</li>)}</ul>
          {p.nota && <p className="small muted" style={{ marginTop: -6, marginBottom: 12 }}>{p.nota}</p>}
          {!ENLACES.checkout[p.id] && p.id === 'aquelarre' ? (
            <EnlaceExterno href={ENLACES.aquelarreContacto} className="btn block">
              Quiero hablar con Alejandro
            </EnlaceExterno>
          ) : STRIPE.clavePublica && STRIPE.planes.includes(p.id) ? (
            <button className="btn block" onClick={() => setConStripe({ plan: p.id as 'circulo' | 'familia', periodo: p.periodos ? periodo : 'mensual', titulo: p.nombre })}>
              {p.prueba ? 'Empezar por 1 USD' : `Elegir ${p.nombre.split(' ')[0]}`}
            </button>
          ) : dentro(ENLACES.checkout[p.id]) ? (
            <button className="btn block" onClick={() => setPagando({ url: enlace(ENLACES.checkout[p.id]), titulo: p.nombre })}>
              Elegir {p.nombre.split(' ')[0]}
            </button>
          ) : (
            <EnlaceExterno href={enlace(ENLACES.checkout[p.id])} className="btn block">
              Elegir {p.nombre.split(' ')[0]}
            </EnlaceExterno>
          )}
        </section>
      ))}
      <section className="card stack small" style={{ gap: 6 }}>
        <p>• Precios en dólares (USD). Tu banco puede cobrar en tu moneda con su cambio. Verás el total antes de pagar.</p>
        <p>• La primera semana por 1 USD es solo la primera vez. Después, el Círculo se renueva solo según la forma de pago que elegiste: cada mes, cada 3 meses o cada 6 meses. Sin permanencia.</p>
        <p>• El Aquelarre son 6 meses de acompañamiento con Alejandro. Escríbele y te cuenta si es para ti.</p>
        <p>• Garantía de 7 días: si no te convence, te devolvemos el dinero.</p>
      </section>
      <p className="small muted center">Paga con tarjeta, Apple Pay, Google Pay o PayPal. Pago seguro con Stripe. Al pagar aceptas los <Link to="/terminos">términos</Link> y la <Link to="/devoluciones">política de devoluciones</Link>.</p>
    </main>
  )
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
