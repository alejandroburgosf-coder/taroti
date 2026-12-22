import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CARTAS } from '../data/cartas'
import { YaTengoElPlan } from '../components/Acceso'
import INTROS from '../data/arcanos-intro.json'
import { useAcceso, useContenido } from '../lib/acceso'
import { useEstado } from '../lib/estado'

type Bloque = { t: 'p' | 'li' | 'frase' | 'h'; x: string }
type Seccion = { titulo: string; bloques: Bloque[] }
type Intro = { numero: number; nombre: string; intro: Seccion; titulos: string[] }

const CLAVE = 'taroti.nacimiento'
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const ROMANOS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII']
const ICONO: Record<string, string> = { Amor: '❤️', 'Dinero y propósito': '💸', Salud: '🌿', 'Tus desafíos': '🧭', 'Tu ritual': '🕯️' }

// Arcano del Alma: día + mes + año, y se suman las cifras hasta que quede 22 o menos (22 = El Loco).
export function arcanoDelAlma(dia: number, mes: number, anio: number) {
  let n = dia + mes + anio
  while (n > 22) n = String(n).split('').reduce((a, c) => a + Number(c), 0)
  return n === 0 ? 22 : n
}

function Texto({ b }: { b: Bloque }) {
  if (b.t === 'frase') return <p className="frase-clave">{b.x}</p>
  if (b.t === 'h') return <h3 style={{ marginTop: 4 }}>{b.x}</h3>
  if (b.t === 'li') return <p className="punto">{b.x}</p>
  return <p>{b.x}</p>
}

export default function Arcano() {
  const nav = useNavigate()
  const { perfil } = useEstado()
  const { tiene } = useAcceso()
  const activo = tiene('circulo')
  const [pidiendo, setPidiendo] = useState(false)
  const guardada = localStorage.getItem(CLAVE)
  const [fecha, setFecha] = useState<{ d: number; m: number; a: number } | null>(guardada ? JSON.parse(guardada) : null)
  const [d, setD] = useState('')
  const [m, setM] = useState('')
  const [a, setA] = useState('')
  const numero = fecha ? arcanoDelAlma(fecha.d, fecha.m, fecha.a) : null
  const { datos: completa, cargando } = useContenido<{ secciones: Seccion[] }>(numero && activo ? `arcano-${numero}` : null)

  const anioActual = new Date().getFullYear()
  const valida = Number(d) >= 1 && Number(d) <= 31 && Number(m) >= 1 && Number(a) >= 1900 && Number(a) <= anioActual

  const calcular = () => {
    if (!valida) return
    const f = { d: Number(d), m: Number(m), a: Number(a) }
    localStorage.setItem(CLAVE, JSON.stringify(f))
    setFecha(f)
    window.scrollTo(0, 0)
  }

  if (!fecha) {
    return (
      <main className="app stack">
        <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => nav(-1)}>← Volver</button>
        <header className="stack" style={{ gap: 6 }}>
          <p className="label">Tu regalo</p>
          <h1>Descubre tu Arcano del Alma</h1>
          <p className="muted">Tu fecha de nacimiento guarda el arcano con el que naciste. Te acompaña toda la vida: habla de tu energía, tu forma de amar y tu misión.</p>
        </header>
        <section className="card stack" style={{ gap: 12 }}>
          <p style={{ fontWeight: 800 }}>¿Cuándo naciste?</p>
          <div className="row" style={{ gap: 8 }}>
            <input className="input" inputMode="numeric" placeholder="Día" value={d} onChange={(e) => setD(e.target.value.replace(/\D/g, '').slice(0, 2))} aria-label="Día" style={{ flex: 1 }} />
            <select className="input" value={m} onChange={(e) => setM(e.target.value)} aria-label="Mes" style={{ flex: 2 }}>
              <option value="">Mes</option>
              {MESES.map((x, i) => <option key={x} value={i + 1}>{x}</option>)}
            </select>
            <input className="input" inputMode="numeric" placeholder="Año" value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, '').slice(0, 4))} aria-label="Año" style={{ flex: 1.3 }} />
          </div>
          <button className="btn block" onClick={calcular} disabled={!valida}>Ver mi arcano</button>
          <p className="small muted center">Tu fecha se queda solo en tu móvil.</p>
        </section>
      </main>
    )
  }

  if (numero === null) return null
  const carta = CARTAS[numero === 22 ? 0 : numero]
  const lectura = (INTROS as Intro[]).find((l) => l.numero === numero)
  const intro = lectura?.intro

  return (
    <main className="app stack">
      <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => nav(-1)}>← Volver</button>
      <section className="card center stack" style={{ background: 'var(--lilac)', border: 'none', gap: 10 }}>
        <p className="label">Tu Arcano del Alma · {fecha.d} de {MESES[fecha.m - 1]} de {fecha.a}</p>
        <img src={carta.img} alt={lectura?.nombre ?? carta.nombre} style={{ width: 150, margin: '0 auto', borderRadius: 14, border: '5px solid #fff', boxShadow: '0 10px 30px rgba(60,40,120,.18)' }} />
        <h1>Arcano {ROMANOS[numero]} · {lectura?.nombre ?? carta.nombre}</h1>
      </section>

      {intro && (
        <section className="card stack lectura" style={{ gap: 12 }}>
          {intro.bloques.map((b, i) => <Texto key={i} b={b} />)}
        </section>
      )}

      {activo ? (
        !completa ? (
          <p className="muted center">{cargando ? 'Abriendo tu lectura completa…' : 'No pudimos abrir tu lectura. Revisa tu internet.'}</p>
        ) : completa.secciones.map((s) => (
          <details key={s.titulo} className="card lectura">
            <summary><span aria-hidden="true">{ICONO[s.titulo]}</span> {s.titulo}</summary>
            <div className="stack" style={{ gap: 12, marginTop: 12 }}>
              {s.bloques.map((b, i) => <Texto key={i} b={b} />)}
            </div>
          </details>
        ))
      ) : (
        <section className="card stack" style={{ background: '#fff', gap: 12 }}>
          <h2>Tu lectura completa</h2>
          <p className="muted">Profundiza en tu arcano con la lectura completa de Alejandro y tu ritual personal.</p>
          {(lectura?.titulos ?? []).map((t) => (
            <div key={t} className="row" style={{ gap: 10, padding: '10px 12px', borderRadius: 14, background: 'var(--bg-soft, #f6f3ff)' }}>
              <span aria-hidden="true">{ICONO[t]}</span>
              <strong style={{ flex: 1 }}>{t}</strong>
              <span aria-hidden="true">🔒</span>
            </div>
          ))}
          <p className="small muted">Incluida en el <strong>Círculo Consciente</strong> (33 USD/mes), junto con las meditaciones y los rituales de luna.</p>
          <Link className="btn block" to="/planes">Unirme al Círculo</Link>
          {!pidiendo ? (
            <button className="btn ghost block" onClick={() => setPidiendo(true)}>Ya soy del Círculo</button>
          ) : (
            <YaTengoElPlan plan="circulo" emailPerfil={perfil?.email} alAbrir={() => setPidiendo(false)} />
          )}
        </section>
      )}

      <p className="small muted center">Tu Arcano es una guía de reflexión. No predice el futuro ni sustituye el consejo de un médico, psicólogo o asesor.</p>
      <button className="btn ghost small" style={{ alignSelf: 'center' }} onClick={() => { localStorage.removeItem(CLAVE); setFecha(null) }}>Calcular otra fecha</button>
    </main>
  )
}
