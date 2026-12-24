import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { OFERTA } from '../config'
import { useAcceso } from '../lib/acceso'
import { EntrarConCorreo } from './Acceso'
import { llamarPago } from './Pago'

// Regalo de Navidad: la persona elige 1 regalo por intuición y siempre gana una tarjeta regalo
// (USD de descuento en el primer cobro del plan). El importe lo decide el servidor, al azar y una sola vez.
export type Regalo = { importe: number; caduca: string; usado: boolean }

const VISTO = 'taroti.regalo-navidad-visto'
let guardado: Regalo | null | undefined
const avisos = new Set<(r: Regalo | null) => void>()
function poner(r: Regalo | null) {
  guardado = r
  avisos.forEach((f) => f(r))
}

export const hayNavidad = () => Date.now() <= OFERTA.hasta
export const regaloVigente = (r: Regalo | null | undefined): r is Regalo => !!r && !r.usado && Date.parse(r.caduca) > Date.now()

export function useRegalo() {
  const { email } = useAcceso()
  const [r, setR] = useState<Regalo | null | undefined>(guardado)
  useEffect(() => {
    avisos.add(setR)
    return () => void avisos.delete(setR)
  }, [])
  useEffect(() => {
    if (!email) return poner(null)
    if (guardado !== undefined) return
    llamarPago('regalo').then((x) => poner((x as { regalo?: Regalo }).regalo ?? null), () => {})
  }, [email])
  return r
}

// Se abre sola una vez por móvil, mientras dure la Navidad
export function useRegaloAutomatico() {
  const [abierto, setAbierto] = useState(false)
  useEffect(() => {
    if (!hayNavidad() || localStorage.getItem(VISTO)) return
    const t = setTimeout(() => setAbierto(true), 1200)
    return () => clearTimeout(t)
  }, [])
  const cerrar = () => {
    localStorage.setItem(VISTO, '1')
    setAbierto(false)
  }
  return { abierto, abrir: () => setAbierto(true), cerrar }
}

function useFalta(hasta: string) {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const f = Math.max(0, Date.parse(hasta) - ahora)
  const dos = (n: number) => String(n).padStart(2, '0')
  return `${dos(Math.floor(f / 36e5))}:${dos(Math.floor(f / 6e4) % 60)}:${dos(Math.floor(f / 1e3) % 60)}`
}

export function TarjetaRegalo({ regalo, pequena = false, usar }: { regalo: Regalo; pequena?: boolean; usar?: { texto: string; accion: () => void } }) {
  const falta = useFalta(regalo.caduca)
  return (
    <div className={'tarjeta-regalo' + (pequena ? ' pequena' : '')}>
      <span className="tr-lazo" aria-hidden="true">🎀</span>
      <p className="tr-titulo">Tarjeta regalo de Navidad</p>
      <p className="tr-importe">{regalo.importe / 100} USD</p>
      <p className="tr-texto">de descuento en tu primer cobro, en cualquier plan</p>
      <p className="tr-caduca">⏳ Vence en <strong>{falta}</strong></p>
      {usar && <button className="btn block tr-usar" onClick={usar.accion}>{usar.texto}</button>}
    </div>
  )
}

const CAJAS = [
  { c: '#ff9db1', l: '#ffd36e' },
  { c: '#8fd3b6', l: '#ff8a8a' },
  { c: '#b9a8ff', l: '#ffd36e' },
  { c: '#ffd36e', l: '#5b4cd6' },
  { c: '#8ec5ff', l: '#ff9db1' },
  { c: '#ffb38a', l: '#8fd3b6' },
]

export function RegaloNavidad({ cerrar }: { cerrar: () => void }) {
  const { email } = useAcceso()
  const regalo = useRegalo()
  const nav = useNavigate()
  const [elegida, setElegida] = useState<number | null>(null)
  const [mostrar, setMostrar] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = antes }
  }, [])

  const elegir = async (i: number) => {
    if (elegida !== null) return
    setElegida(i)
    setError('')
    const [r] = await Promise.all([llamarPago('elegir'), new Promise((ok) => setTimeout(ok, 1400))])
    const nuevo = (r as { regalo?: Regalo }).regalo
    if (!nuevo) {
      setElegida(null)
      return setError(r.error ?? 'No pudimos abrir tu regalo. Prueba otra vez en un momento.')
    }
    poner(nuevo)
    setMostrar(true)
  }

  const usar = () => {
    cerrar()
    nav('/planes')
  }

  const yaLoTiene = regalo && !mostrar && elegida === null
  return (
    <div className="velo velo-centro" role="dialog" aria-modal="true" aria-label="Tu regalo de Navidad" onClick={cerrar}>
      <div className="hoja regalo-hoja" onClick={(e) => e.stopPropagation()}>
        <button className="regalo-cerrar" onClick={cerrar} aria-label="Cerrar">✕</button>
        {!email ? (
          <div className="stack">
            <p className="regalo-copos" aria-hidden="true">❄️ 🎄 ❄️</p>
            <h2 className="center">Tienes un regalo de Navidad</h2>
            <p className="muted center">Escribe tu correo para guardarlo. Después eliges tu regalo.</p>
            <EntrarConCorreo alEntrar={() => {}} boton="Ver mi regalo" />
          </div>
        ) : mostrar || yaLoTiene ? (
          <div className="stack center" style={{ alignItems: 'center' }}>
            {mostrar && <p className="regalo-confeti" aria-hidden="true">🎉✨🎊✨🎉</p>}
            <h2>{mostrar ? '¡Tu intuición acertó!' : 'Tu regalo te espera'}</h2>
            <TarjetaRegalo regalo={regalo!} />
            {regaloVigente(regalo) ? (
              <>
                <p className="small muted">Se aplica sola al pagar cualquier plan. Sin códigos.</p>
                <button className="btn block btn-latido" onClick={usar}>🎁 Usar mi regalo ahora</button>
                <button className="btn ghost block" onClick={cerrar}>Más tarde</button>
              </>
            ) : (
              <button className="btn white block" onClick={cerrar}>Cerrar</button>
            )}
          </div>
        ) : (
          <div className="stack">
            <p className="regalo-copos" aria-hidden="true">❄️ 🎄 ❄️</p>
            <h2 className="center">Tu regalo de Navidad</h2>
            <p className="muted center">Respira. Sigue tu intuición y toca el regalo que te llama. Todos tienen premio.</p>
            <div className="regalo-cajas">
              {CAJAS.map((x, i) => (
                <button
                  key={i}
                  className={'regalo-caja' + (elegida === i ? ' abriendo' : elegida !== null ? ' apagada' : '')}
                  style={{ ['--c' as string]: x.c, ['--l' as string]: x.l, animationDelay: `${i * 0.25}s` }}
                  onClick={() => elegir(i)}
                  disabled={elegida !== null}
                  aria-label={`Regalo ${i + 1}`}
                >
                  <span className="rc-tapa" />
                  <span className="rc-caja" />
                </button>
              ))}
            </div>
            {elegida !== null && <p className="center" style={{ fontWeight: 800 }}>✨ Abriendo tu regalo…</p>}
            {error && <p className="center small">{error}</p>}
          </div>
        )}
      </div>
    </div>
  )
}

// Recordatorio en «Hoy»: si tiene un regalo sin usar, se ve arriba con su botón
export function RecordatorioRegalo() {
  const regalo = useRegalo()
  const nav = useNavigate()
  if (!regaloVigente(regalo)) return null
  return <TarjetaRegalo regalo={regalo} pequena usar={{ texto: '🎁 Usar mi regalo', accion: () => nav('/planes') }} />
}
