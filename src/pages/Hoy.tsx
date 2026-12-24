import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Carta } from '../components/Carta'
import { HojaInstalar, useInstalar } from '../components/Instalar'
import { Cabecera } from '../components/Marco'
import { ENLACES } from '../config'
import { cartaDeLaSemana, cartaDelDia, consejoDelDia } from '../data/cartas'
import { useEstado } from '../lib/estado'
import { useAcceso } from '../lib/acceso'
import { RecordatorioRegalo, RegaloNavidad, useRegaloAutomatico } from '../components/Regalo'

function saludo() {
  const h = new Date().getHours()
  if (h < 13) return 'Buenos días'
  if (h < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

export default function Hoy() {
  const { perfil, hoy, marcar } = useEstado()
  const carta = cartaDelDia()
  const [semana] = useState(() => cartaDeLaSemana())
  const { hash } = useLocation()
  // Desde «Familia» se llega a una sección concreta (#carta-dia, #carta-semana, #consejo)
  useEffect(() => {
    if (!hash) return
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    return () => clearTimeout(t)
  }, [hash])
  const consejo = consejoDelDia()
  const [verSemana, setVerSemana] = useState(false)
  const { puede, instalar, abierta, cerrar } = useInstalar()
  const regaloAuto = useRegaloAutomatico()
  const { nivel } = useAcceso()
  const hechos = [hoy.carta, hoy.consejo, hoy.respira].filter(Boolean).length

  return (
    <main className="app stack">
      {regaloAuto.abierto && <RegaloNavidad cerrar={regaloAuto.cerrar} />}
      <Cabecera sub={saludo() + ','} titulo={perfil?.nombre ?? 'Hola'} />
      <RecordatorioRegalo />

      <section className="card" aria-labelledby="ritual">
        <div className="row between">
          <h2 id="ritual">Tu momento de hoy</h2>
          <span className="muted small" style={{ fontWeight: 800 }}>{hechos} de 3</span>
        </div>
        <div className="barra mt8"><i style={{ width: `${(hechos / 3) * 100}%` }} /></div>
        <div className="ritual mt16">
          <a className="ritual-item" href="#carta-dia" style={{ textDecoration: 'none', color: 'inherit' }}>
            <span className={'check' + (hoy.carta ? ' ok' : '')}>{hoy.carta ? '✓' : ''}</span>Descubre tu carta del día
          </a>
          <button className="ritual-item" onClick={() => marcar('consejo')}>
            <span className={'check' + (hoy.consejo ? ' ok' : '')}>{hoy.consejo ? '✓' : ''}</span>Lee el consejo de Taroti
          </button>
          <Link className="ritual-item" to="/respira" style={{ textDecoration: 'none', color: 'inherit' }}>
            <span className={'check' + (hoy.respira ? ' ok' : '')}>{hoy.respira ? '✓' : ''}</span>Respira 1 minuto
          </Link>
        </div>
        {hechos === 3 && <p className="mt16 center" style={{ fontWeight: 800, color: 'var(--green)' }}>¡Hecho! Hoy te has regalado un momento para ti 💜</p>}
      </section>

      <section id="carta-dia" className="card" style={{ background: 'var(--lilac)', border: 'none' }} aria-labelledby="cdd">
        <p className="label">Carta del día · {new Date().toLocaleDateString('es', { day: 'numeric', month: 'long' })}</p>
        <div className="row mt8" style={{ alignItems: 'flex-start', gap: 16 }}>
          <div style={{ width: 130, flex: 'none' }}>
            <Carta carta={carta} girada={hoy.carta} onGirar={hoy.carta ? undefined : () => marcar('carta')} etiqueta="tu carta del día" />
          </div>
          <div className="stack" style={{ gap: 8 }}>
            {hoy.carta ? (
              <>
                <h2 id="cdd">{carta.nombre}</h2>
                <p className="small muted">La suma de hoy: {new Date().getDate()} + {new Date().getMonth() + 1} + {new Date().getFullYear()} → {carta.numero === '0' ? 'XXII' : carta.numero}</p>
                <p className="small" style={{ fontWeight: 800, color: 'var(--muted)' }}>{carta.esencia}</p>
                <p>{carta.mensaje}</p>
                <p className="small" style={{ fontWeight: 800, color: 'var(--primary)' }}>{carta.pregunta}</p>
                <details className="profundiza">
                  <summary>Profundizar</summary>
                  <p className="small"><strong>Te invita a integrar:</strong> {carta.invita}</p>
                  <p className="small"><strong>Su sombra:</strong> {carta.sombra}</p>
                </details>
              </>
            ) : (
              <>
                <h2 id="cdd">Tu carta te espera</h2>
                <p className="muted">Respira, piensa en tu día y toca la carta.</p>
              </>
            )}
          </div>
        </div>
      </section>

      <section id="consejo" className="card" style={{ background: 'var(--mint)', border: 'none' }}>
        <p className="label">Consejo de Taroti</p>
        <div className="row mt8" style={{ alignItems: 'flex-start' }}>
          <img className="avatar" src="/taroti.png" alt="" width={44} height={44} />
          {hoy.consejo ? (
            <p style={{ fontWeight: 700, fontSize: 18 }}>{consejo}</p>
          ) : (
            <button className="btn white small" onClick={() => marcar('consejo')}>Ver el consejo de hoy</button>
          )}
        </div>
      </section>

      <section id="carta-semana" className="card" style={{ background: 'var(--butter)', border: 'none' }}>
        <p className="label">Carta de la semana</p>
        <div className="row mt8" style={{ alignItems: 'flex-start', gap: 16 }}>
          <div style={{ width: 96, flex: 'none' }}>
            <Carta carta={semana} girada={verSemana} onGirar={verSemana ? undefined : () => setVerSemana(true)} etiqueta="la carta de la semana" />
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <h3>{verSemana ? semana.nombre : 'La energía de tu semana'}</h3>
            <p className="small">{verSemana ? semana.mensaje : 'Toca la carta para ver qué te acompaña estos días.'}</p>
            {verSemana && <p className="small" style={{ fontWeight: 800, color: 'var(--primary)' }}>{semana.pregunta}</p>}
          </div>
        </div>
      </section>

      <Link to="/circulo" className="card row" style={{ textDecoration: 'none', color: 'inherit', background: 'var(--lilac)', border: 'none' }}>
        <span style={{ fontSize: 30 }} aria-hidden="true">🔮</span>
        <span style={{ flex: 1 }}><strong>Tu semana con el Tarot</strong><br /><span className="small muted">Lectura de 3 cartas y rituales de luna · 🔒 Círculo</span></span>
        <span aria-hidden="true" style={{ fontWeight: 900, color: 'var(--primary)' }}>›</span>
      </Link>

      <Link to="/meditaciones" className="card row" style={{ textDecoration: 'none', color: 'inherit', background: 'var(--sky)', border: 'none' }}>
        <span style={{ fontSize: 30 }} aria-hidden="true">🧘</span>
        <span style={{ flex: 1 }}><strong>Medita con Alejandro</strong><br /><span className="small muted">Meditaciones guiadas · 🔒 Círculo</span></span>
        <span aria-hidden="true" style={{ fontWeight: 900, color: 'var(--primary)' }}>›</span>
      </Link>

      {nivel >= 2 && (
        <Link to="/esencial" className="card row" style={{ textDecoration: 'none', color: 'inherit', background: 'var(--sky)', border: 'none' }}>
          <span style={{ fontSize: 30 }} aria-hidden="true">📚</span>
          <span style={{ flex: 1 }}><strong>Tu Formación Esencial</strong><br /><span className="small muted">Lecciones, directos y tu meditación</span></span>
          <span aria-hidden="true">›</span>
        </Link>
      )}

      <section className="grid2">
        <Link to="/arcano" className="tile" style={{ background: 'var(--peach)' }}>
          <span className="emoji" aria-hidden="true">🎁</span>
          <span>Tu regalo: descubre tu Arcano Personal</span>
        </Link>
        <Link to="/familia" className="tile" style={{ background: 'var(--sky)' }}>
          <span className="emoji" aria-hidden="true">🎥</span>
          <span>{ENLACES.directo.titulo}<br /><span className="small muted">{ENLACES.directo.cuando}</span></span>
        </Link>
      </section>

      {puede && (
        <button className="card row" style={{ textAlign: 'left', width: '100%' }} onClick={instalar}>
          <span style={{ fontSize: 28 }} aria-hidden="true">📲</span>
          <span><strong>Instala Taroti en tu móvil</strong><br /><span className="muted small">Ábrela cada día con un toque.</span></span>
        </button>
      )}
      {abierta && <HojaInstalar cerrar={cerrar} />}
    </main>
  )
}
