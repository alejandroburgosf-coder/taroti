import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Cabecera, toast } from '../components/Marco'
import { supabase, useAcceso } from '../lib/acceso'
import { ReproductorMeditacion } from '../components/ReproductorMeditacion'
import { activarAvisos, esIphoneSinInstalar } from '../lib/avisos'

// Plan Esencial: lecciones de la Formación Esencial (se abren día a día), directos de los lunes
// y la meditación personalizada de cada trimestre.

type Med = { id: string; nombre: string; creado: string; lista: boolean; url: string | null; musica: string | null }
type Estado = { esencial: boolean; trimestral: boolean; puedePedir: boolean; meditaciones: Med[]; directo: { empieza: string; enlace: string | null } | null; admin: boolean }
type Leccion = { id: string; datos: { titulo: string; vimeo: string; dia: number; descripcion?: string } }

const TOTAL_LECCIONES = 21

export async function llamar<T>(accion: string, datos: Record<string, unknown> = {}): Promise<T & { error?: string }> {
  if (!supabase) return { error: 'Muy pronto disponible.' } as T & { error?: string }
  const { data, error } = await supabase.functions.invoke('meditacion', { body: { accion, ...datos } })
  if (error) {
    let msg = 'No pudimos conectar. Revisa tu internet y prueba otra vez.'
    try {
      const cuerpo = await (error as { context?: Response }).context?.json()
      if (cuerpo?.error) msg = cuerpo.error
    } catch {
      /* sin detalle */
    }
    return { error: msg } as T & { error?: string }
  }
  return data as T & { error?: string }
}

// Próximo lunes a las 20:00 de España, mostrado en la hora de la persona
function proximoDirecto() {
  const ahora = new Date()
  for (let i = 0; i < 8; i++) {
    const d = new Date(ahora.getTime() + i * 864e5)
    const partes = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d)
    const v = (t: string) => partes.find((p) => p.type === t)?.value ?? ''
    if (v('weekday') !== 'Mon') continue
    // 20:00 en Madrid: probamos con +01:00 (invierno) y +02:00 (verano)
    for (const zona of ['+01:00', '+02:00']) {
      const f = new Date(`${v('year')}-${v('month')}-${v('day')}T20:00:00${zona}`)
      const hora = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' }).format(f)
      if (hora === '20:00' && f.getTime() + 90 * 6e4 > ahora.getTime()) return f
    }
  }
  return null
}

export default function Esencial() {
  const { email, nivel } = useAcceso()
  const nav = useNavigate()
  const [estado, setEstado] = useState<Estado | null>(null)
  const [lecciones, setLecciones] = useState<Leccion[] | null>(null)
  const [viendo, setViendo] = useState<Leccion | null>(null)
  const [formulario, setFormulario] = useState(false)

  const cargar = useCallback(async () => {
    const r = await llamar<Estado>('estado')
    if (!r.error) setEstado(r)
    if (supabase) {
      const { data } = await supabase.from('contenido').select('id, datos').like('id', 'esencial-%')
      setLecciones(((data ?? []) as Leccion[]).sort((a, b) => a.datos.dia - b.datos.dia))
    }
    return r
  }, [])

  useEffect(() => {
    if (!email) return
    cargar().then((r) => {
      // Recién comprado: se abre el formulario de la meditación
      if (new URLSearchParams(location.search).get('formulario') && r.puedePedir) setFormulario(true)
    })
  }, [email, cargar])

  const tiene = estado?.esencial || nivel >= 3
  const directo = proximoDirecto()

  return (
    <main className="app stack">
      {viendo && <VerLeccion leccion={viendo} cerrar={() => setViendo(null)} />}
      {formulario && <FormularioMeditacion cerrar={() => setFormulario(false)} alEnviar={() => { setFormulario(false); cargar() }} />}
      <Cabecera titulo="Formación Esencial" sub="Plan Esencial" />

      {!email || (estado && !tiene) ? (
        <section className="card stack center" style={{ alignItems: 'center' }}>
          <p style={{ fontSize: 40, margin: 0 }}>📚</p>
          <h2>Aprende a leerte el Tarot</h2>
          <p className="muted">21 lecciones que se abren solas, a tu ritmo. Con el trimestral, además, tu meditación personalizada y un directo cada lunes con Alejandro.</p>
          <button className="btn block" onClick={() => nav('/planes')}>Ver el Plan Esencial</button>
        </section>
      ) : !estado ? (
        <p className="muted center">Cargando…</p>
      ) : (
        <>
          {estado.admin && (
            <Link to="/admin" className="card row" style={{ textDecoration: 'none', color: 'inherit', background: 'var(--butter)', border: 'none' }}>
              <span style={{ flex: 1 }}><strong>🛠️ Panel de administrador</strong><br /><span className="small muted">Solo lo ves tú, Alejandro</span></span>
              <span aria-hidden="true">›</span>
            </Link>
          )}

          {/* Meditación personalizada */}
          {estado.trimestral ? (
            <section className="card stack" style={{ background: 'var(--lilac)', border: 'none' }}>
              <p className="label">🎙️ Tu meditación personalizada</p>
              {estado.puedePedir && (
                <>
                  <h3>Alejandro va a crear una meditación solo para ti</h3>
                  <p className="small">Responde unas preguntas. En 24 a 48 horas la tendrás aquí, con tu nombre y su voz.</p>
                  <button className="btn block btn-latido" onClick={() => setFormulario(true)}>✨ Crear mi meditación</button>
                </>
              )}
              {estado.meditaciones.map((m) => (
                <div key={m.id} className="stack" style={{ gap: 6 }}>
                  {m.lista && m.url ? (
                    <>
                      <strong>Tu meditación, {m.nombre}</strong>
                      <ReproductorMeditacion voz={m.url} musica={m.musica} />
                    </>
                  ) : (
                    <p className="small" style={{ margin: 0 }}>⏳ Tu meditación se está preparando con mucho cariño. Estará aquí entre 24 y 48 horas después de pedirla ({new Date(m.creado).toLocaleDateString('es', { day: 'numeric', month: 'long' })}).</p>
                  )}
                </div>
              ))}
              {!estado.puedePedir && <p className="small muted" style={{ margin: 0 }}>Cada trimestre que renuevas, te espera una meditación nueva.</p>}
            </section>
          ) : (
            <section className="card stack" style={{ background: 'var(--butter)', border: 'none' }}>
              <strong>✨ Con el trimestral sumas</strong>
              <p className="small" style={{ margin: 0 }}>Una meditación personalizada cada trimestre, con tu nombre y la voz de Alejandro, y un directo cada lunes de preguntas y respuestas con él.</p>
              <button className="btn white block" onClick={() => nav('/planes')}>Ver el trimestral</button>
            </section>
          )}

          {/* Directos */}
          {estado.trimestral && (
            <section className="card stack" style={{ background: 'var(--mint)', border: 'none' }}>
              <p className="label">🎥 Directo de preguntas y respuestas</p>
              <h3>Cada lunes a las 20:00 (hora de España)</h3>
              {(estado.directo || directo) && <p className="small" style={{ margin: 0 }}>Próximo: <strong>{(estado.directo ? new Date(estado.directo.empieza) : directo!).toLocaleString('es', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</strong> en tu hora.</p>}
              <p className="small muted" style={{ margin: 0 }}>Lleva tus preguntas de las lecciones. Cada directo tiene su propio enlace.</p>
              {estado.directo?.enlace ? (
                <a className="btn block" href={estado.directo.enlace} target="_blank" rel="noreferrer">Entrar al directo</a>
              ) : (
                <p className="small" style={{ margin: 0 }}>El botón para entrar aparece aquí 1 hora antes del directo.</p>
              )}
            </section>
          )}

          {/* Lecciones */}
          <section className="stack">
            <h2>Tus lecciones</h2>
            {lecciones === null && <p className="muted">Cargando…</p>}
            {lecciones?.map((l, i) => (
              <button key={l.id} className="card row" style={{ textAlign: 'left', font: 'inherit', color: 'inherit', cursor: 'pointer' }} onClick={() => setViendo(l)}>
                <span className="leccion-num">{i + 1}</span>
                <span style={{ flex: 1 }}><strong>{l.datos.titulo}</strong>{l.datos.descripcion && <><br /><span className="small muted">{l.datos.descripcion}</span></>}</span>
                <span aria-hidden="true">▶</span>
              </button>
            ))}
            {lecciones && lecciones.length < TOTAL_LECCIONES && (
              <div className="card row muted" style={{ background: 'transparent', borderStyle: 'dashed' }}>
                <span className="leccion-num">🔒</span>
                <span style={{ flex: 1 }}><strong>{lecciones.length === 0 ? 'Tu primera lección' : 'Tu próxima lección'}</strong><br /><span className="small">Se abre sola muy pronto. Te quedan {TOTAL_LECCIONES - lecciones.length} por descubrir.</span></span>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  )
}

function VerLeccion({ leccion, cerrar }: { leccion: Leccion; cerrar: () => void }) {
  const [id, hash] = leccion.datos.vimeo.split(':')
  return (
    <div className="pago" role="dialog" aria-modal="true" aria-label={leccion.datos.titulo}>
      <header className="pago-barra">
        <button className="btn ghost small" onClick={cerrar}>← Volver</button>
        <strong className="small">{leccion.datos.titulo}</strong>
      </header>
      <div className="pago-cuerpo" style={{ padding: 16 }}>
        <div style={{ position: 'relative', paddingTop: '56.25%', borderRadius: 16, overflow: 'hidden', background: '#000' }}>
          <iframe
            title={leccion.datos.titulo}
            src={`https://player.vimeo.com/video/${id}?${hash ? `h=${hash}&` : ''}title=0&byline=0&portrait=0&dnt=1&playsinline=1`}
            allow="autoplay; fullscreen; picture-in-picture"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
          />
        </div>
        {leccion.datos.descripcion && <p className="mt16">{leccion.datos.descripcion}</p>}
      </div>
    </div>
  )
}

const SENTIR = ['Calma', 'Confianza', 'Amor propio', 'Claridad', 'Fuerza', 'Abundancia', 'Paz con mi pasado']

function FormularioMeditacion({ cerrar, alEnviar }: { cerrar: () => void; alEnviar: () => void }) {
  const [r, setR] = useState({ nombre: '', genero: '', vive: '', sanar: '', sentir: '', momento: '' })
  const [acepto, setAcepto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const poner = (k: keyof typeof r) => (e: { target: { value: string } }) => setR((x) => ({ ...x, [k]: e.target.value }))
  const listo = r.nombre.trim() && r.genero && r.vive.trim().length > 10 && r.sanar.trim().length > 5 && r.sentir && acepto

  const enviar = async () => {
    setEnviando(true)
    setError('')
    // Primero el permiso de avisos (el navegador solo lo deja pedir justo tras un toque)
    const avisos = await activarAvisos()
    const x = await llamar<{ ok?: boolean }>('enviar', { respuestas: r })
    setEnviando(false)
    if (x.error) return setError(x.error)
    toast(avisos === 'si' ? '💜 Recibido. Te avisamos aquí cuando tu meditación esté lista.' : '💜 Recibido. Tu meditación estará lista en 24 a 48 horas.')
    alEnviar()
  }

  return (
    <div className="pago" role="dialog" aria-modal="true" aria-label="Tu meditación personalizada">
      <header className="pago-barra">
        <button className="btn ghost small" onClick={cerrar}>← Más tarde</button>
        <strong className="small">🎙️ Tu meditación</strong>
      </header>
      <div className="pago-cuerpo stack" style={{ padding: 16, gap: 14 }}>
        <h2>Una meditación hecha para ti</h2>
        <p className="muted">Alejandro la crea con lo que le cuentes. Tus respuestas son privadas y solo se usan para tu meditación.</p>

        <label className="campo">¿Cómo quieres que te llame Alejandro?
          <input value={r.nombre} onChange={poner('nombre')} maxLength={60} placeholder="Tu nombre o como te gusta que te digan" />
        </label>

        <fieldset className="campo">
          <legend>¿Cómo prefieres que te hable?</legend>
          <div className="chips">
            {['En femenino', 'En masculino', 'Sin marcar género'].map((g) => (
              <button key={g} type="button" className={'chip' + (r.genero === g ? ' on' : '')} onClick={() => setR((x) => ({ ...x, genero: g }))}>{g}</button>
            ))}
          </div>
        </fieldset>

        <label className="campo">¿Qué estás viviendo ahora mismo?
          <textarea value={r.vive} onChange={poner('vive')} rows={4} maxLength={1500} placeholder="Cuéntaselo como a un amigo: tu momento, lo que te pesa, lo que te ilusiona…" />
        </label>

        <label className="campo">¿Qué te gustaría sanar, soltar o transformar?
          <textarea value={r.sanar} onChange={poner('sanar')} rows={3} maxLength={1500} placeholder="Por ejemplo: el miedo a equivocarme, una relación, mi relación con el dinero…" />
        </label>

        <fieldset className="campo">
          <legend>¿Qué te gustaría sentir al terminar?</legend>
          <div className="chips">
            {SENTIR.map((s) => (
              <button key={s} type="button" className={'chip' + (r.sentir === s ? ' on' : '')} onClick={() => setR((x) => ({ ...x, sentir: s }))}>{s}</button>
            ))}
          </div>
        </fieldset>


        <fieldset className="campo">
          <legend>¿Cuándo la escucharás? (opcional)</legend>
          <div className="chips">
            {['Al despertar', 'Antes de dormir', 'En cualquier momento'].map((m) => (
              <button key={m} type="button" className={'chip' + (r.momento === m ? ' on' : '')} onClick={() => setR((x) => ({ ...x, momento: m }))}>{m}</button>
            ))}
          </div>
        </fieldset>

        <label className="row small" style={{ gap: 10, alignItems: 'flex-start' }}>
          <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} style={{ marginTop: 3 }} />
          <span>Acepto que mis respuestas se usen para crear mi meditación, con ayuda de herramientas de inteligencia artificial (texto y voz). Ver <Link to="/privacidad">privacidad</Link>.</span>
        </label>

        {error && <p className="small" style={{ color: '#b8471b' }}>{error}</p>}
        <button className="btn block" disabled={!listo || enviando} onClick={enviar}>{enviando ? 'Enviando…' : '💜 Enviar a Alejandro'}</button>
        <p className="small muted center">Estará lista en tu app entre 24 y 48 horas. Te pediremos permiso para avisarte aquí cuando esté.</p>
        {esIphoneSinInstalar() && <p className="small center" style={{ margin: 0 }}>📲 En iPhone, el aviso solo llega si instalas Taroti en tu pantalla de inicio (Compartir → «Añadir a pantalla de inicio»).</p>}
      </div>
    </div>
  )
}

// ───────────── Panel de revisión (solo Alejandro) ─────────────

type MedAdmin = {
  id: string
  email: string
  respuestas: Record<string, string>
  estado: string
  guion: string | null
  error: string | null
  aprobada: string | null
  publicar_en: string | null
  visible: boolean
  creado: string
  url: string | null
  musica: string | null
  musicaUrl: string | null
}

export const MUSICAS: Record<string, string> = {
  amor: '💗 Amor (528 Hz · theta 6 Hz)',
  perdon: '🕊️ Perdón (396 Hz · theta 5 Hz)',
  herida: '🩹 Sanar una herida (417 Hz · theta 4,5 Hz)',
  relacion: '🤝 Relación (639 Hz · 7,5 Hz)',
  calma: '🌿 Calma y ansiedad (432 Hz · alfa 10 Hz)',
  manifestar: '✨ Manifestar (852 Hz · theta 7 Hz)',
  foco: '🎯 Foco (741 Hz · beta 14 Hz)',
  dormir: '🌙 Dormir (174 Hz · delta 2 Hz)',
}

const ESTADOS: Record<string, string> = {
  pendiente: '⏳ En cola',
  guion: '✍️ Escribiendo el guion',
  voz: '🎙️ Grabando la voz',
  revision: '👂 Lista para revisar',
  error: '⚠️ Falló',
}

export function Revisar({ dentro = false }: { dentro?: boolean }) {
  const [lista, setLista] = useState<MedAdmin[] | null>(null)
  const [error, setError] = useState('')
  const [abierta, setAbierta] = useState<string | null>(null)
  const [texto, setTexto] = useState('')

  const cargar = useCallback(async () => {
    const r = await llamar<{ meditaciones: MedAdmin[] }>('revisar')
    if (r.error) return setError(r.error)
    setLista(r.meditaciones)
  }, [])
  useEffect(() => {
    cargar()
    const t = setInterval(cargar, 20000)
    return () => clearInterval(t)
  }, [cargar])

  const accion = async (a: string, id: string, extra: Record<string, unknown> = {}) => {
    const r = await llamar<{ ok?: boolean; publicar_en?: string }>(a, { id, ...extra })
    if (r.error) return toast(r.error)
    if (a === 'musica') return (toast('Música cambiada.'), cargar())
    toast(a === 'aprobar' ? `Aprobada. La ve el ${new Date(r.publicar_en!).toLocaleString('es', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.` : 'Rehaciéndola…')
    setAbierta(null)
    cargar()
  }

  const Caja = dentro ? 'div' : 'main'
  return (
    <Caja className={dentro ? 'stack' : 'app stack'}>
      {!dentro && <Cabecera titulo="Revisar meditaciones" sub="Solo Alejandro" />}
      {error && <p>{error}</p>}
      {!lista && !error && <p className="muted">Cargando…</p>}
      {lista?.length === 0 && <p className="muted">Todavía no hay meditaciones pedidas.</p>}
      {lista?.map((m) => (
        <section key={m.id} className="card stack" style={{ gap: 8 }}>
          <div className="row between">
            <strong>{m.respuestas.nombre}</strong>
            <span className="small">{m.visible ? '✅ Ya la escucha' : m.aprobada ? '✅ Aprobada' : ESTADOS[m.estado] ?? m.estado}</span>
          </div>
          <p className="small muted" style={{ margin: 0 }}>{m.email} · pedida el {new Date(m.creado).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
          {m.error && <p className="small" style={{ margin: 0, color: '#b8471b' }}>{m.error}</p>}
          {m.url && <ReproductorMeditacion voz={m.url} musica={m.musicaUrl} />}
          {m.estado !== 'pendiente' && (
            <label className="campo small">Música de fondo
              <select value={m.musica ?? ''} onChange={(e) => accion('musica', m.id, { musica: e.target.value })}>
                {!m.musica && <option value="">La elige al escribir el guion…</option>}
                {Object.entries(MUSICAS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
              </select>
            </label>
          )}
          {m.estado === 'revision' && !m.aprobada && m.publicar_en && (
            <p className="small" style={{ margin: 0 }}>Si no haces nada, la persona la recibe el {new Date(m.publicar_en).toLocaleString('es', { weekday: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}.</p>
          )}
          <button className="btn ghost small" onClick={() => { setAbierta(abierta === m.id ? null : m.id); setTexto(m.guion ?? '') }}>
            {abierta === m.id ? 'Ocultar respuestas y texto' : 'Ver respuestas y texto'}
          </button>
          {abierta === m.id && (
            <div className="stack" style={{ gap: 8 }}>
              <div className="small" style={{ background: 'var(--lilac)', borderRadius: 12, padding: 10 }}>
                <p><strong>Le hablas:</strong> {m.respuestas.genero}</p>
                <p><strong>Vive:</strong> {m.respuestas.vive}</p>
                <p><strong>Quiere sanar:</strong> {m.respuestas.sanar}</p>
                <p><strong>Quiere sentir:</strong> {m.respuestas.sentir}</p>
                <p><strong>Cuándo:</strong> {m.respuestas.momento || '—'}</p>
              </div>
              {m.guion && <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={14} style={{ width: '100%', font: 'inherit', fontSize: 14 }} />}
              {m.guion && texto !== m.guion && <button className="btn white block" onClick={() => accion('retocar', m.id, { guion: texto })}>Guardar mi texto y volver a grabar la voz</button>}
              <button className="btn ghost block" onClick={() => accion('rehacer', m.id)}>Rehacer desde cero</button>
            </div>
          )}
          {m.estado === 'revision' && !m.aprobada && <button className="btn block" onClick={() => accion('aprobar', m.id)}>✅ Aprobar</button>}
        </section>
      ))}
    </Caja>
  )
}
