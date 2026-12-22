import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Carta as TCarta } from '../data/cartas'

const SIMBOLO: Record<TCarta['palo'], string> = {
  mayor: '☀️',
  copas: '💧',
  oros: '🌻',
  espadas: '🕊️',
  bastos: '🔥',
}

export function Dorso() {
  return (
    <svg viewBox="0 0 120 200" width="70%" aria-hidden="true">
      <circle cx="60" cy="100" r="26" fill="#fff1c2" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * Math.PI) / 6
        return (
          <line key={i} x1={60 + Math.cos(a) * 32} y1={100 + Math.sin(a) * 32} x2={60 + Math.cos(a) * 42} y2={100 + Math.sin(a) * 42}
            stroke="#fff1c2" strokeWidth="4" strokeLinecap="round" />
        )
      })}
      {[[20, 30], [100, 40], [25, 170], [98, 162], [60, 22], [60, 180]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y - 6} L${x + 2} ${y - 2} L${x + 6} ${y} L${x + 2} ${y + 2} L${x} ${y + 6} L${x - 2} ${y + 2} L${x - 6} ${y} L${x - 2} ${y - 2} Z`} fill="#fff" opacity=".85" />
      ))}
    </svg>
  )
}

export function Carta({ carta, girada, onGirar, etiqueta }: { carta: TCarta; girada: boolean; onGirar?: () => void; etiqueta?: string }) {
  const [grande, setGrande] = useState(false)
  const [fallo, setFallo] = useState(false)
  const pulsar = girada ? () => setGrande(true) : onGirar
  useEffect(() => {
    if (!grande) return
    const cerrar = (e: KeyboardEvent) => e.key === 'Escape' && setGrande(false)
    window.addEventListener('keydown', cerrar)
    return () => window.removeEventListener('keydown', cerrar)
  }, [grande])
  return (
    <div className="carta-wrap">
      <button
        className={'carta' + (girada ? ' girada' : '')}
        onClick={pulsar}
        aria-label={girada ? `${carta.nombre}. Toca para verla en grande` : `Toca para descubrir ${etiqueta ?? 'tu carta'}`}
        disabled={!pulsar}
        style={{ cursor: pulsar ? 'pointer' : 'default' }}
      >
        <div className="cara dorso">
          <Dorso />
        </div>
        {fallo ? (
          <div className={'cara frente ' + carta.palo}>
            <span className="num">{carta.numero}</span>
            <span className="simbolo" aria-hidden="true">{SIMBOLO[carta.palo]}</span>
            <span className="nom">{carta.nombre}</span>
          </div>
        ) : (
          <div className="cara frente foto">
            <img src={carta.img} alt={carta.nombre} decoding="async" onError={() => setFallo(true)} />
          </div>
        )}
      </button>
      {grande && !fallo && createPortal(
        <div className="carta-grande" role="dialog" aria-modal="true" aria-label={carta.nombre} onClick={() => setGrande(false)}>
          <img src={carta.img} alt={carta.nombre} />
          <p>{carta.nombre}</p>
          <button className="btn white small" autoFocus onClick={() => setGrande(false)}>Cerrar</button>
        </div>,
        document.body,
      )}
    </div>
  )
}
