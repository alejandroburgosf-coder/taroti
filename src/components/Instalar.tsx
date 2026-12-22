import { useEffect, useState } from 'react'

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

export function estaInstalada() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function esIphone() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

let eventoGuardado: BIPEvent | null = null
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  eventoGuardado = e as BIPEvent
})

export function useInstalar() {
  const [abierta, setAbierta] = useState(false)
  const [puede, setPuede] = useState(!estaInstalada())
  useEffect(() => {
    const f = () => setPuede(false)
    window.addEventListener('appinstalled', f)
    return () => window.removeEventListener('appinstalled', f)
  }, [])
  async function instalar() {
    if (eventoGuardado) {
      await eventoGuardado.prompt()
      eventoGuardado = null
      return
    }
    setAbierta(true)
  }
  return { puede, instalar, abierta, cerrar: () => setAbierta(false) }
}

export function HojaInstalar({ cerrar }: { cerrar: () => void }) {
  const iphone = esIphone()
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && cerrar()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [cerrar])
  return (
    <div className="velo" onClick={cerrar} role="dialog" aria-modal="true" aria-label="Instalar Taroti">
      <div className="hoja stack" onClick={(e) => e.stopPropagation()}>
        <div className="row">
          <img className="avatar" src="/taroti.png" alt="" width={56} height={56} />
          <div>
            <h2>Instala Taroti</h2>
            <p className="muted small">Tenla en tu pantalla, como cualquier app.</p>
          </div>
        </div>
        {iphone ? (
          <>
            <div className="paso"><b>1</b><p>Abre esta página en <strong>Safari</strong>.</p></div>
            <div className="paso"><b>2</b><p>Toca el botón <strong>Compartir</strong> <span aria-hidden="true">⬆️</span> abajo en la pantalla.</p></div>
            <div className="paso"><b>3</b><p>Elige <strong>«Añadir a pantalla de inicio»</strong>.</p></div>
            <div className="paso"><b>4</b><p>Toca <strong>Añadir</strong>. ¡Listo! Ya verás a Taroti en tu móvil.</p></div>
          </>
        ) : (
          <>
            <div className="paso"><b>1</b><p>Abre esta página en <strong>Chrome</strong>.</p></div>
            <div className="paso"><b>2</b><p>Toca los <strong>tres puntos ⋮</strong> arriba a la derecha.</p></div>
            <div className="paso"><b>3</b><p>Elige <strong>«Instalar app»</strong> o «Añadir a pantalla de inicio».</p></div>
          </>
        )}
        <button className="btn block" onClick={cerrar}>Entendido</button>
      </div>
    </div>
  )
}
