import { useEffect, useState } from 'react'

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

const ua = navigator.userAgent

export function estaInstalada() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function esIphone() {
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}
export const esAndroid = () => /android/i.test(ua)
export const esMovil = () => esIphone() || esAndroid()

/** Navegador metido dentro de otra app (Instagram, Facebook, TikTok…): ahí no se puede instalar. */
export function enOtraApp() {
  return /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|musical_ly|BytedanceWebview|TikTok|LinkedInApp|Snapchat|Pinterest|Line\/|Twitter|GSA\/|; wv\)/i.test(ua)
}

type NavIphone = 'safari' | 'chrome' | 'firefox' | 'edge' | 'otro'
function navegadorIphone(): NavIphone {
  if (/CriOS/i.test(ua)) return 'chrome'
  if (/FxiOS/i.test(ua)) return 'firefox'
  if (/EdgiOS/i.test(ua)) return 'edge'
  if (/Safari/i.test(ua) && !/OPiOS|YaBrowser|DuckDuckGo/i.test(ua)) return 'safari'
  return 'otro'
}

// El aviso de instalación de Android llega cuando quiere: lo guardamos y avisamos.
let eventoGuardado: BIPEvent | null = null
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  eventoGuardado = e as BIPEvent
  window.dispatchEvent(new Event('taroti-instalable'))
})
window.addEventListener('appinstalled', () => {
  eventoGuardado = null
})

/** Abre esta misma página en el navegador del teléfono (fuera de Instagram, etc.). */
export function abrirEnNavegador() {
  const url = location.href
  if (esAndroid()) {
    location.href = `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`
  } else {
    location.href = 'x-safari-' + url
  }
}

export function useInstalar() {
  const [abierta, setAbierta] = useState(false)
  const [puede, setPuede] = useState(!estaInstalada())
  const [nativo, setNativo] = useState(!!eventoGuardado)
  const [hecha, setHecha] = useState(false)
  useEffect(() => {
    const listo = () => setNativo(true)
    const fin = () => { setPuede(false); setNativo(false); setHecha(true) }
    window.addEventListener('taroti-instalable', listo)
    window.addEventListener('appinstalled', fin)
    return () => {
      window.removeEventListener('taroti-instalable', listo)
      window.removeEventListener('appinstalled', fin)
    }
  }, [])
  async function instalar() {
    if (eventoGuardado) {
      const e = eventoGuardado
      await e.prompt()
      const { outcome } = await e.userChoice
      eventoGuardado = null
      setNativo(false)
      if (outcome === 'accepted') setHecha(true)
      return
    }
    setAbierta(true)
  }
  return { puede, nativo, hecha, instalar, abierta, cerrar: () => setAbierta(false) }
}

const ico = { width: 20, height: 20, verticalAlign: '-4px', display: 'inline-block', margin: '0 2px' } as const
const trazo = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
function IconoCompartir() {
  return <svg viewBox="0 0 24 24" style={ico} aria-label="icono compartir"><g {...trazo}><path d="M8 9H6.5A1.5 1.5 0 0 0 5 10.5v9A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 17.5 9H16" /><path d="M12 3v12M8.5 6.5 12 3l3.5 3.5" /></g></svg>
}
function IconoAnadir() {
  return <svg viewBox="0 0 24 24" style={ico} aria-label="icono añadir"><g {...trazo}><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8.5v7M8.5 12h7" /></g></svg>
}
function IconoPuntos() {
  return <svg viewBox="0 0 24 24" style={ico} aria-label="tres puntos"><g fill="currentColor"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></g></svg>
}

const Paso = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <div className="paso"><b>{n}</b><p>{children}</p></div>
)

/** Los pasos exactos según el teléfono y el navegador de cada persona. */
export function PasosInstalar() {
  if (enOtraApp()) {
    return (
      <>
        <p>Estás dentro de otra app (Instagram, Facebook…). Desde aquí no se puede instalar.</p>
        <button className="btn block" onClick={abrirEnNavegador}>
          Abrir en {esIphone() ? 'Safari' : 'Chrome'}
        </button>
        <p className="muted small">
          Si no se abre, toca los <strong>tres puntos ···</strong> arriba a la derecha y elige
          <strong> «Abrir en el navegador»</strong>.
        </p>
      </>
    )
  }

  if (esIphone()) {
    const nav = navegadorIphone()
    const otro = nav === 'safari' ? null : (
      <div className="card stack small mt16" style={{ gap: 8 }}>
        <p><strong>¿No lo encuentras?</strong> Ábrelo en Safari, ahí siempre está:</p>
        <button className="btn white block" onClick={abrirEnNavegador}>Abrir en Safari</button>
      </div>
    )
    return (
      <>
        {nav === 'safari' ? (
          <Paso n={1}>Abajo a la derecha, toca los <strong>tres puntos</strong> <IconoPuntos />. Luego toca <strong>Compartir</strong> <IconoCompartir />.<br /><span className="muted small">En iPhone más antiguos el botón <IconoCompartir /> está directamente abajo, en el centro.</span></Paso>
        ) : nav === 'chrome' ? (
          <Paso n={1}>Busca este dibujo <IconoCompartir /> (un cuadrado con una flecha hacia arriba). Está <strong>en la barra de la dirección</strong> (taroti.aleburgos.com), a la derecha. Tócalo.<br /><span className="muted small">¿No lo ves? Toca los <strong>tres puntos</strong> <IconoPuntos /> (abajo o arriba a la derecha) y elige <strong>Compartir</strong>.</span></Paso>
        ) : (
          <Paso n={1}>Toca los <strong>tres puntos</strong> <IconoPuntos /> o las <strong>tres rayas ≡</strong> del navegador y elige <strong>Compartir</strong> <IconoCompartir />.</Paso>
        )}
        <Paso n={2}>Sube una lista. <strong>Desliza el dedo hacia arriba</strong> en esa lista hasta ver <strong>«Añadir a pantalla de inicio»</strong> <IconoAnadir />. Tócalo.<br /><span className="muted small">Si no está, al final de la lista toca <strong>«Editar acciones»</strong> y actívalo.</span></Paso>
        <Paso n={3}>Arriba a la derecha toca <strong>Añadir</strong>.</Paso>
        <Paso n={4}>Sal del navegador. En tu pantalla de inicio verás <strong>Taroti</strong>: ábrela desde ahí.</Paso>
        {otro}
      </>
    )
  }

  if (esAndroid()) {
    const samsung = /SamsungBrowser/i.test(ua)
    return (
      <>
        {samsung ? (
          <>
            <Paso n={1}>Toca el <strong>menú ≡</strong> abajo a la derecha.</Paso>
            <Paso n={2}>Elige <strong>«Añadir página a»</strong> y luego <strong>«Pantalla de inicio»</strong>.</Paso>
          </>
        ) : (
          <>
            <Paso n={1}>Toca los <strong>tres puntos ⋮</strong> arriba a la derecha.</Paso>
            <Paso n={2}>Elige <strong>«Instalar app»</strong> o <strong>«Añadir a pantalla de inicio»</strong>.</Paso>
          </>
        )}
        <Paso n={3}>Confirma con <strong>Instalar</strong>. ¡Listo!</Paso>
        <p className="muted small">¿No te sale? Si ves «Abrir en Chrome» en el menú, tócalo primero.</p>
      </>
    )
  }

  return <p>Abre <strong>taroti.aleburgos.com</strong> en tu móvil y sigue los pasos que te aparecerán allí.</p>
}

export function HojaInstalar({ cerrar }: { cerrar: () => void }) {
  const { nativo, instalar } = useInstalar()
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
        {nativo ? <button className="btn block" onClick={async () => { await instalar(); cerrar() }}>📲 Instalar Taroti</button> : <PasosInstalar />}
        <button className="btn ghost block" onClick={cerrar}>Cerrar</button>
      </div>
    </div>
  )
}

/** Primera pantalla en el móvil: antes de nada, Taroti a la pantalla de inicio. */
export function PantallaInstalar({ seguir }: { seguir: () => void }) {
  const { nativo, hecha, instalar } = useInstalar()
  return (
    <main className="app stack center" style={{ justifyContent: 'center', minHeight: '100dvh', paddingBottom: 40 }}>
      <div style={{ background: 'var(--lilac)', borderRadius: '50%', padding: 12, width: 150, height: 150, margin: '0 auto' }}>
        <img className="avatar" src="/taroti.png" alt="Taroti" width={126} height={126} />
      </div>
      <p className="label mt16">Primer paso</p>
      <h1 style={{ fontSize: 30 }}>{hecha ? '¡Ya la tienes!' : 'Pon Taroti en tu móvil'}</h1>
      {hecha ? (
        <>
          <p className="muted" style={{ fontSize: 18 }}>Taroti ya está en tu pantalla de inicio. Puedes abrirla desde allí o seguir aquí.</p>
          <button className="btn block mt16" onClick={seguir}>Seguir</button>
        </>
      ) : (
        <>
          <p className="muted" style={{ fontSize: 18 }}>Así la abres con un toque, como cualquier app. Es gratis y no ocupa casi nada.</p>
          <div className="card stack mt16" style={{ textAlign: 'left' }}>
            {nativo ? <button className="btn block" onClick={instalar}>📲 Instalar Taroti</button> : <PasosInstalar />}
          </div>
          <button className="btn ghost small mt16" onClick={seguir}>Ahora no, seguir en el navegador</button>
        </>
      )}
    </main>
  )
}
