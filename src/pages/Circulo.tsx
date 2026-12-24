import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase, useAcceso } from '../lib/acceso'
import { useEstado } from '../lib/estado'
import { YaTengoElPlan } from '../components/Acceso'
import { CARTAS } from '../data/cartas'

// Contenido semanal del Círculo: lo escribe cada lunes el repositorio privado «taroti-contenido».
type Semana = {
  tipo: 'semana'; semana: string; desde: string; hasta: string; titulo: string
  cartas: { id: number; nombre: string; posicion: string; texto: string }[]
  mensaje: string; practica: string; pregunta: string
}
type Luna = {
  tipo: 'luna'; fecha: string; fase: 'nueva' | 'llena'; titulo: string; intro: string
  carta: { id: number; nombre: string; por_que: string }
  necesitas: string[]; pasos: string[]; cierre: string
}

const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const fechaBonita = (s: string) => new Date(s + 'T12:00:00').toLocaleDateString('es', { day: 'numeric', month: 'long' })

function useUltimo<T>(prefijo: 'semana-' | 'luna-') {
  const { nivel, email } = useAcceso()
  const [datos, setDatos] = useState<T | null>(null)
  const [listo, setListo] = useState(false)
  useEffect(() => {
    if (!supabase || !email || nivel === 0) { setListo(true); return }
    let q = supabase.from('contenido').select('datos').like('id', prefijo + '%')
    // Los rituales se escriben antes de su luna: solo se muestran desde su día.
    if (prefijo === 'luna-') q = q.lte('id', 'luna-' + hoyISO() + '~')
    q.order('id', { ascending: false }).limit(1).maybeSingle().then(({ data }) => {
      if (data) setDatos(data.datos as T)
      setListo(true)
    })
  }, [prefijo, nivel, email])
  return { datos, listo }
}

function MiniCarta({ id }: { id: number }) {
  const c = CARTAS[id]
  if (!c) return null
  return <img src={c.img} alt={c.nombre} width={72} style={{ borderRadius: 10, flex: 'none', boxShadow: '0 4px 12px rgba(0,0,0,.08)' }} />
}

export default function Circulo() {
  const nav = useNavigate()
  const { tiene } = useAcceso()
  const { perfil } = useEstado()
  const [pidiendo, setPidiendo] = useState(false)
  const socia = tiene('circulo')
  const semana = useUltimo<Semana>('semana-')
  const luna = useUltimo<Luna>('luna-')

  return (
    <main className="app stack">
      <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => nav(-1)}>← Volver</button>
      <div>
        <p className="label">Círculo Consciente</p>
        <h1>Tu semana con el Tarot</h1>
      </div>

      {!socia ? (
        <section className="card stack" style={{ gap: 12 }}>
          <p>Cada lunes, una lectura de tres cartas para tu semana. Y en cada luna nueva y luna llena, un ritual con el Tarot.</p>
          <div className="row" style={{ gap: 10 }}><span aria-hidden="true">🔮</span><strong style={{ flex: 1 }}>Lectura de la semana</strong><span aria-hidden="true">🔒</span></div>
          <div className="row" style={{ gap: 10 }}><span aria-hidden="true">🌙</span><strong style={{ flex: 1 }}>Ritual de luna</strong><span aria-hidden="true">🔒</span></div>
          <Link className="btn block" to="/planes">Unirme al Círculo</Link>
          {!pidiendo ? (
            <button className="btn ghost block" onClick={() => setPidiendo(true)}>Ya soy del Círculo</button>
          ) : (
            <YaTengoElPlan plan="circulo" emailPerfil={perfil?.email} alAbrir={() => setPidiendo(false)} />
          )}
        </section>
      ) : (
        <>
          <section className="card stack" style={{ background: 'var(--lilac)', border: 'none', gap: 12 }}>
            <p className="label">🔮 Lectura de la semana</p>
            {!semana.listo ? <p className="muted">Cargando…</p> : !semana.datos ? (
              <p>La primera lectura llega el lunes. Vuelve entonces.</p>
            ) : (
              <>
                <h2>{semana.datos.titulo}</h2>
                <p className="small muted">Del {fechaBonita(semana.datos.desde)} al {fechaBonita(semana.datos.hasta)}</p>
                {semana.datos.cartas.map((c) => (
                  <div key={c.posicion} className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
                    <MiniCarta id={c.id} />
                    <div className="stack" style={{ gap: 4 }}>
                      <p className="small" style={{ fontWeight: 800, color: 'var(--muted)' }}>{c.posicion}</p>
                      <h3>{c.nombre}</h3>
                      <p className="small">{c.texto}</p>
                    </div>
                  </div>
                ))}
                <p>{semana.datos.mensaje}</p>
                <p className="small"><strong>Tu práctica:</strong> {semana.datos.practica}</p>
                <p className="small" style={{ fontWeight: 800, color: 'var(--primary)' }}>{semana.datos.pregunta}</p>
              </>
            )}
          </section>

          <section className="card stack" style={{ background: 'var(--sky)', border: 'none', gap: 12 }}>
            <p className="label">🌙 Ritual de luna</p>
            {!luna.listo ? <p className="muted">Cargando…</p> : !luna.datos ? (
              <p>El primer ritual llega con la próxima luna.</p>
            ) : (
              <>
                <h2>{luna.datos.titulo}</h2>
                <p className="small muted">Luna {luna.datos.fase} · {fechaBonita(luna.datos.fecha)}</p>
                <p>{luna.datos.intro}</p>
                <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
                  <MiniCarta id={luna.datos.carta.id} />
                  <div className="stack" style={{ gap: 4 }}>
                    <h3>{luna.datos.carta.nombre}</h3>
                    <p className="small">{luna.datos.carta.por_que}</p>
                  </div>
                </div>
                <p className="small"><strong>Necesitas:</strong> {luna.datos.necesitas.join(' · ')}</p>
                <ol className="stack small" style={{ gap: 6, paddingLeft: 20, margin: 0 }}>
                  {luna.datos.pasos.map((p, i) => <li key={i}>{p}</li>)}
                </ol>
                <p className="small" style={{ fontWeight: 800, color: 'var(--primary)' }}>{luna.datos.cierre}</p>
              </>
            )}
          </section>
        </>
      )}
      <p className="small muted center">El Tarot es una guía de reflexión. No predice el futuro.</p>
    </main>
  )
}
