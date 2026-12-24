import { useEffect, useState } from 'react'
import { useAcceso } from '../lib/acceso'

// Pago de Hotmart DENTRO de la app: la página de pago se abre en una hoja a pantalla completa
// (checkoutMode=2 es el modo «incrustado» de Hotmart). La persona no sale de Taroti.
export function PagoDentro({ url, titulo, cerrar, incrustado = true }: { url: string; titulo: string; cerrar: () => void; incrustado?: boolean }) {
  const { recargar } = useAcceso()
  const [cargada, setCargada] = useState(false)

  useEffect(() => {
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = antes }
  }, [])

  async function terminar() {
    // Si ya pagó, el aviso de Hotmart abre su plan en segundos: lo volvemos a mirar al cerrar.
    await recargar().catch(() => 0)
    cerrar()
  }

  const src = incrustado ? url + (url.includes('?') ? '&' : '?') + 'checkoutMode=2' : url
  return (
    <div className="pago" role="dialog" aria-modal="true" aria-label={titulo}>
      <header className="pago-barra">
        <button className="btn ghost small" onClick={terminar}>← Volver a Taroti</button>
        <strong className="small">🔒 {titulo}</strong>
      </header>
      {!cargada && <p className="center muted mt16">Cargando…</p>}
      <iframe
        title={titulo}
        src={src}
        allow="payment *; clipboard-write"
        onLoad={() => setCargada(true)}
        style={{ opacity: cargada ? 1 : 0 }}
      />
      <p className="pago-pie small muted center">
        Pago seguro con Hotmart. ¿No se ve bien? <a href={url} target="_blank" rel="noopener noreferrer">Ábrelo aquí</a>.
      </p>
    </div>
  )
}
