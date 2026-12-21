import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useEstado } from '../lib/estado'

export function Nav() {
  return (
    <nav className="nav" aria-label="Menú principal">
      <NavLink to="/" end><span className="ico" aria-hidden="true">☀️</span>Hoy</NavLink>
      <NavLink to="/familia"><span className="ico" aria-hidden="true">🫶</span>Familia</NavLink>
      <NavLink to="/aprender"><span className="ico" aria-hidden="true">📚</span>Aprender</NavLink>
      <NavLink to="/planes"><span className="ico" aria-hidden="true">💜</span>Planes</NavLink>
    </nav>
  )
}

export function Cabecera({ titulo, sub }: { titulo: ReactNode; sub?: ReactNode }) {
  const { racha } = useEstado()
  return (
    <header className="top">
      <div>
        {sub && <p className="muted small" style={{ fontWeight: 700 }}>{sub}</p>}
        <h1>{titulo}</h1>
      </div>
      <div className="row" style={{ gap: 8 }}>
        {racha.dias > 0 && <span className="racha" aria-label={`${racha.dias} días seguidos`}>🔥 {racha.dias}</span>}
        <Link to="/perfil" aria-label="Tu perfil">
          <img className="avatar" src="/taroti.png" alt="" />
        </Link>
      </div>
    </header>
  )
}

let avisar: (t: string) => void = () => {}
export function toast(t: string) {
  avisar(t)
}
export function Toasts() {
  const [t, setT] = useState('')
  useEffect(() => {
    avisar = (x) => {
      setT(x)
      setTimeout(() => setT(''), 2600)
    }
  }, [])
  return t ? <div className="toast" role="status">{t}</div> : null
}

export function EnlaceExterno({ href, children, className, style }: { href: string; children: ReactNode; className?: string; style?: CSSProperties }) {
  if (!href) {
    return (
      <button className={className} style={style} onClick={() => toast('Muy pronto disponible ✨')}>
        {children}
      </button>
    )
  }
  return (
    <a className={className} style={style} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}
