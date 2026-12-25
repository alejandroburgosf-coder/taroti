import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from '../components/Marco'
import { EntrarConCorreo } from '../components/Acceso'
import { useAcceso } from '../lib/acceso'
import { activarAvisos } from '../lib/avisos'
import { MUSICAS, Revisar, llamar } from './Esencial'

// Panel de administrador: solo lo abren los correos de ADMIN_EMAILS (lo comprueba el servidor).
type Resumen = {
  planes: Record<string, number>
  nuevos7: number
  meditaciones: { porRevisar: number; creandose: number; errores: number; entregadas: number }
  directos: { empieza: string; enlace: string }[]
  avisos: number
  musica: { clave: string; url: string | null }[]
}
type Persona = {
  email: string
  planes: { plan: string; estado: string; hasta: string }[]
  meditaciones: { creado: string; estado: string }[]
  avisos: boolean
}

const PESTANAS = ['Resumen', 'Meditaciones', 'Música', 'Voz', 'Directos', 'Personas'] as const
type Pestana = (typeof PESTANAS)[number]
const NOMBRE_PLAN: Record<string, string> = { circulo: 'Círculo', familia: 'Familia', esencial: 'Esencial', aquelarre: 'Aquelarre' }
const fecha = (d: string, hora = false) =>
  new Date(d).toLocaleString('es', { timeZone: 'Europe/Madrid', weekday: hora ? 'short' : undefined, day: 'numeric', month: 'short', ...(hora ? { hour: '2-digit', minute: '2-digit' } : {}) })

// La app de admin se instala aparte, así que tiene su propia entrada (sin el recorrido de bienvenida)
export function Admin() {
  const { email } = useAcceso()
  return (
    <main className="app stack">
      <header className="top">
        <div>
          <p className="muted small" style={{ fontWeight: 700 }}>Taroti Admin</p>
          <h1>Panel de administrador</h1>
        </div>
        <img className="avatar" src="/icons/admin-192.png" alt="" />
      </header>
      {email ? <Panel /> : (
        <section className="card stack">
          <p className="small" style={{ margin: 0 }}>Entra con tu correo de administrador.</p>
          <EntrarConCorreo alEntrar={() => {}} />
        </section>
      )}
    </main>
  )
}

function Panel() {
  const nav = useNavigate()
  const [pestana, setPestana] = useState<Pestana>('Resumen')
  const [r, setR] = useState<Resumen | null>(null)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const x = await llamar<Resumen>('admin')
    // Quien no es administrador sigue a la app normal, sin mensajes
    if (x.error === 'acción') return nav('/', { replace: true })
    if (x.error) return setError(x.error)
    setR(x)
  }, [])
  useEffect(() => {
    cargar()
  }, [cargar])

  const avisarme = async () => {
    const x = await activarAvisos()
    toast(x === 'si' ? '🔔 Listo: este móvil te avisará cuando haya una meditación para revisar.' : x === 'imposible' ? 'Este navegador no permite avisos. En iPhone, instala la app en la pantalla de inicio.' : 'No se activaron los avisos. Revisa el permiso de notificaciones.')
    cargar()
  }

  const alertas: string[] = []
  if (r) {
    if (r.meditaciones.porRevisar) alertas.push(`${r.meditaciones.porRevisar} meditación${r.meditaciones.porRevisar > 1 ? 'es' : ''} por revisar`)
    if (r.meditaciones.errores) alertas.push(`${r.meditaciones.errores} meditación${r.meditaciones.errores > 1 ? 'es' : ''} con error`)
    const futuros = r.directos.filter((d) => Date.parse(d.empieza) > Date.now()).length
    if (futuros <= 3) alertas.push(futuros ? `Solo quedan ${futuros} directos creados` : 'No quedan directos creados')
  }

  return (
    <>
      {error && <p>{error}</p>}
      {!r && !error && <p className="muted">Cargando…</p>}
      {r && (
        <>
          <div className="chips" style={{ flexWrap: 'wrap' }}>
            {PESTANAS.map((p) => (
              <button key={p} type="button" className={'chip' + (pestana === p ? ' on' : '')} onClick={() => setPestana(p)}>
                {p}
                {p === 'Meditaciones' && r.meditaciones.porRevisar ? ` · ${r.meditaciones.porRevisar}` : ''}
              </button>
            ))}
          </div>

          {alertas.length > 0 && (
            <section className="card stack" style={{ gap: 4, background: '#fdebe4', border: 'none' }}>
              {alertas.map((a) => <strong key={a} className="small">⚠️ {a}</strong>)}
            </section>
          )}

          {pestana === 'Resumen' && (
            <>
              <section className="card stack" style={{ gap: 8 }}>
                <h3 style={{ margin: 0 }}>Suscripciones activas</h3>
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  {['circulo', 'familia', 'esencial', 'aquelarre'].map((p) => (
                    <div key={p} className="card center" style={{ flex: '1 1 40%', padding: 12 }}>
                      <div style={{ fontSize: 28, fontWeight: 700 }}>{r.planes[p] ?? 0}</div>
                      <div className="small muted">{NOMBRE_PLAN[p]}</div>
                    </div>
                  ))}
                </div>
                <p className="small muted" style={{ margin: 0 }}>Altas o renovaciones en los últimos 7 días: {r.nuevos7}</p>
              </section>
              <section className="card stack" style={{ gap: 6 }}>
                <h3 style={{ margin: 0 }}>Meditaciones</h3>
                <p className="small" style={{ margin: 0 }}>👂 Por revisar: <strong>{r.meditaciones.porRevisar}</strong> · ⏳ Creándose: {r.meditaciones.creandose} · ✅ Entregadas: {r.meditaciones.entregadas} · ⚠️ Con error: {r.meditaciones.errores}</p>
                <button className="btn white block" onClick={() => setPestana('Meditaciones')}>Ir a revisar</button>
              </section>
              <section className="card stack" style={{ gap: 6 }}>
                <h3 style={{ margin: 0 }}>Avisos</h3>
                <p className="small" style={{ margin: 0 }}>{r.avisos} móviles reciben notificaciones de la app.</p>
                <button className="btn white block" onClick={avisarme}>🔔 Avisarme en este móvil cuando haya meditaciones por revisar</button>
              </section>
            </>
          )}

          {pestana === 'Meditaciones' && <Revisar dentro />}

          {pestana === 'Música' && (
            <section className="stack" style={{ gap: 10 }}>
              <p className="small muted" style={{ margin: 0 }}>Las 8 pistas de fondo, de 20 minutos, con su frecuencia binaural. Escúchalas con auriculares.</p>
              {r.musica.map((m) => (
                <div key={m.clave} className="card stack" style={{ gap: 6 }}>
                  <strong className="small">{MUSICAS[m.clave] ?? m.clave}</strong>
                  {m.url ? <audio controls preload="none" src={m.url} style={{ width: '100%' }} /> : <span className="small muted">No encontrada.</span>}
                </div>
              ))}
            </section>
          )}

          {pestana === 'Directos' && (
            <section className="card stack" style={{ gap: 8 }}>
              <h3 style={{ margin: 0 }}>Directos de los lunes</h3>
              <p className="small muted" style={{ margin: 0 }}>Hora de España. El botón aparece en la app 1 hora antes, solo para el Esencial trimestral.</p>
              {r.directos.length === 0 && <p className="small">No hay directos creados. Pídeme que cree los siguientes.</p>}
              {r.directos.map((d) => (
                <div key={d.empieza} className="row between" style={{ gap: 8 }}>
                  <span className="small">{fecha(d.empieza, true)}</span>
                  <a className="small" href={d.enlace} target="_blank" rel="noreferrer">Abrir Meet</a>
                </div>
              ))}
            </section>
          )}

          {pestana === 'Voz' && <Voz />}
          {pestana === 'Personas' && <Personas />}
        </>
      )}
    </>
  )
}

function Personas() {
  const [q, setQ] = useState('')
  const [lista, setLista] = useState<Persona[] | null>(null)
  const buscar = async () => {
    const x = await llamar<{ personas: Persona[] }>('persona', { email: q })
    if (x.error) return toast(x.error)
    setLista(x.personas)
  }
  return (
    <section className="stack" style={{ gap: 10 }}>
      <div className="row" style={{ gap: 8 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && buscar()} placeholder="Busca por correo" style={{ flex: 1 }} />
        <button className="btn" onClick={buscar} disabled={q.trim().length < 3}>Buscar</button>
      </div>
      {lista?.length === 0 && <p className="small muted">Nadie con ese correo.</p>}
      {lista?.map((p) => (
        <div key={p.email} className="card stack" style={{ gap: 4 }}>
          <strong className="small">{p.email}</strong>
          {p.planes.map((x) => (
            <span key={x.plan} className="small">
              {NOMBRE_PLAN[x.plan] ?? x.plan}: {Date.parse(x.hasta) > Date.now() && x.estado !== 'revocado' ? '✅' : '⛔'} {x.estado}, hasta el {fecha(x.hasta)}
            </span>
          ))}
          <span className="small muted">
            Meditaciones: {p.meditaciones.length ? p.meditaciones.map((m) => `${fecha(m.creado)} (${m.estado})`).join(' · ') : 'ninguna'} · Avisos: {p.avisos ? 'sí' : 'no'}
          </span>
        </div>
      ))}
    </section>
  )
}

const OPCIONES_VOZ: Record<string, string> = {
  c1: 'Actual · Clon rápido, modelo C (la que suena hoy en las meditaciones)',
  p1: 'P1 · Clon profesional (la de mejor calidad, base)',
  p2: 'P2 · P1 pegada a tu voz real (más fiel a tus grabaciones)',
  p3: 'P3 · P1 leyendo la «ll» como en Chile (estreya, yave)',
  p4: 'P4 · Modelo nuevo v3 con acento chileno pedido',
}

function Voz() {
  const [m, setM] = useState<Record<string, string | null> | null>(null)
  const [creando, setCreando] = useState(false)
  const pedir = async (crear: boolean) => {
    setCreando(crear)
    const x = await llamar<{ muestras: Record<string, string | null> }>('muestras-voz', { crear })
    setCreando(false)
    if (x.error) return toast(x.error)
    setM(x.muestras)
  }
  useEffect(() => {
    pedir(false)
  }, [])
  return (
    <section className="stack" style={{ gap: 10 }}>
      <p className="small muted" style={{ margin: 0 }}>La misma frase con tu voz actual y con tu clon profesional. Las P solo salen cuando ElevenLabs termine de entrenar el clon (unas horas). Escúchalas con auriculares y dime cuál suena más a ti.</p>
      <button className="btn block" onClick={() => pedir(true)} disabled={creando}>{creando ? 'Creando las muestras… (unos 30 segundos)' : '🎙️ Crear las muestras de nuevo'}</button>
      {Object.entries(OPCIONES_VOZ).map(([k, t]) => (
        <div key={k} className="card stack" style={{ gap: 6 }}>
          <strong className="small">{t}</strong>
          {m?.[k] ? <audio controls preload="none" src={m[k]!} style={{ width: '100%' }} /> : <span className="small muted">Todavía no está creada.</span>}
        </div>
      ))}
    </section>
  )
}
