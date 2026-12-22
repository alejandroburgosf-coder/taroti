import { useState } from 'react'
import { CIRCULO_HUELLA } from '../config'

const CLAVE = 'taroti.circulo'

async function huella(texto: string) {
  const datos = new TextEncoder().encode(texto.trim().toUpperCase())
  const h = await crypto.subtle.digest('SHA-256', datos)
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// El Círculo se abre en este móvil con el código que recibe cada persona del Círculo.
export function useCirculo() {
  const [activo, setActivo] = useState(() => localStorage.getItem(CLAVE) === CIRCULO_HUELLA)
  async function activar(codigo: string) {
    const h = await huella(codigo)
    if (h !== CIRCULO_HUELLA) return false
    localStorage.setItem(CLAVE, h)
    setActivo(true)
    return true
  }
  return { activo, activar }
}
