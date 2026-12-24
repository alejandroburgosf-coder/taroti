import Player from '@vimeo/player'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Portada } from '../components/Portada'
import { MEDITACIONES } from '../config'
import { useAcceso, useContenido } from '../lib/acceso'

function reloj(s: number) {
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

export default function Meditacion() {
  const { id } = useParams()
  const nav = useNavigate()
  const { tiene } = useAcceso()
  const activo = tiene('circulo')
  const m = MEDITACIONES.find((x) => x.id === id)
  const { datos, cargando } = useContenido<{ vimeo: string }>(m && activo ? `med-${m.id}` : null)
  // «id» o «id:hash» (los vídeos ocultos de Vimeo necesitan su hash)
  const [vimeo, hashVimeo] = (datos?.vimeo ?? '').split(':')
  const marco = useRef<HTMLIFrameElement>(null)
  const player = useRef<Player | null>(null)
  const [sonando, setSonando] = useState(false)
  const [listo, setListo] = useState(false)
  const [t, setT] = useState(0)
  const [total, setTotal] = useState((m?.minutos ?? 0) * 60)

  useEffect(() => {
    if (!marco.current || !vimeo) return
    const p = new Player(marco.current)
    player.current = p
    p.ready().then(() => setListo(true))
    p.getDuration().then(setTotal).catch(() => {})
    p.on('play', () => setSonando(true))
    p.on('pause', () => setSonando(false))
    p.on('ended', () => setSonando(false))
    p.on('timeupdate', (d: { seconds: number; duration: number }) => {
      setT(d.seconds)
      if (d.duration) setTotal(d.duration)
    })
    return () => {
      p.destroy().catch(() => {})
    }
  }, [vimeo])

  if (!m) return <Navigate to="/meditaciones" replace />
  if (!activo) return <Navigate to="/meditaciones" replace />

  const alternar = () => {
    const p = player.current
    if (!p) return
    if (sonando) p.pause()
    else p.play().catch(() => {})
  }
  const saltar = (seg: number) => {
    const p = player.current
    if (!p) return
    p.setCurrentTime(Math.max(0, Math.min(total - 1, t + seg))).catch(() => {})
  }
  const ir = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value)
    setT(v)
    player.current?.setCurrentTime(v).catch(() => {})
  }

  return (
    <main className="app stack" style={{ gap: 18 }}>
      <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => nav(-1)}>← Volver</button>

      <div style={{ position: 'relative' }}>
        <Portada serie={m.serie} emoji={m.emoji} grande />
        {vimeo && (
          <iframe
            ref={marco}
            src={`https://player.vimeo.com/video/${vimeo}?${hashVimeo ? `h=${hashVimeo}&` : ''}title=0&byline=0&portrait=0&controls=0&dnt=1&playsinline=1`}
            allow="autoplay; fullscreen"
            title={m.nombre}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, opacity: 0.01, borderRadius: 28 }}
          />
        )}
      </div>

      <header className="stack center" style={{ gap: 4 }}>
        <p className="label">{m.serie} · {m.minutos} min</p>
        <h1 style={{ fontSize: 26 }}>{m.nombre}</h1>
        <p className="muted">{m.desc}</p>
      </header>

      {vimeo ? (
        <section className="stack" style={{ gap: 10 }}>
          <input type="range" min={0} max={Math.max(1, Math.floor(total))} value={Math.floor(t)} onChange={ir} aria-label="Avance de la meditación" className="barra" />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="small muted">{reloj(t)}</span>
            <span className="small muted">{reloj(total)}</span>
          </div>
          <div className="row" style={{ justifyContent: 'center', gap: 26 }}>
            <button className="redondo" onClick={() => saltar(-15)} aria-label="Retroceder 15 segundos">↺<small>15</small></button>
            <button className="redondo grande" onClick={alternar} disabled={!listo} aria-label={sonando ? 'Pausar' : 'Reproducir'}>
              {sonando ? '❚❚' : '▶'}
            </button>
            <button className="redondo" onClick={() => saltar(15)} aria-label="Avanzar 15 segundos">↻<small>15</small></button>
          </div>
          <p className="small muted center">Usa auriculares y busca un lugar tranquilo.</p>
        </section>
      ) : (
        <p className="card center muted">{cargando || !datos ? 'Preparando tu meditación…' : 'Muy pronto disponible.'}</p>
      )}
    </main>
  )
}
