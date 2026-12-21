import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Plan } from '../config'
import { fechaClave } from '../data/cartas'

export type Perfil = {
  nombre: string
  email: string
  intereses: string[]
  plan: Plan
  creado: string
}

type Racha = { dias: number; ultimo: string }
type Hoy = { fecha: string; carta: boolean; consejo: boolean; respira: boolean }

type Estado = {
  perfil: Perfil | null
  racha: Racha
  hoy: Hoy
  guardarPerfil: (p: Perfil) => void
  marcar: (k: 'carta' | 'consejo' | 'respira') => void
  cerrarSesion: () => void
}

const Ctx = createContext<Estado | null>(null)

function leer<T>(k: string, def: T): T {
  try {
    const v = localStorage.getItem(k)
    return v ? (JSON.parse(v) as T) : def
  } catch {
    return def
  }
}
function escribir(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* almacenamiento lleno o bloqueado */
  }
}

function ayer(f: string) {
  const d = new Date(f + 'T12:00:00')
  d.setDate(d.getDate() - 1)
  return fechaClave(d)
}

export function EstadoProvider({ children }: { children: ReactNode }) {
  const hoyClave = fechaClave()
  const [perfil, setPerfil] = useState<Perfil | null>(() => leer('taroti.perfil', null))
  const [racha, setRacha] = useState<Racha>(() => leer('taroti.racha', { dias: 0, ultimo: '' }))
  const [hoy, setHoy] = useState<Hoy>(() => {
    const h = leer<Hoy>('taroti.hoy', { fecha: hoyClave, carta: false, consejo: false, respira: false })
    return h.fecha === hoyClave ? h : { fecha: hoyClave, carta: false, consejo: false, respira: false }
  })

  // racha: cuenta un día cuando abres la app
  useEffect(() => {
    if (!perfil) return
    setRacha((r) => {
      if (r.ultimo === hoyClave) return r
      const n = { dias: r.ultimo === ayer(hoyClave) ? r.dias + 1 : 1, ultimo: hoyClave }
      escribir('taroti.racha', n)
      return n
    })
  }, [perfil, hoyClave])

  const guardarPerfil = useCallback((p: Perfil) => {
    setPerfil(p)
    escribir('taroti.perfil', p)
  }, [])

  const marcar = useCallback((k: 'carta' | 'consejo' | 'respira') => {
    setHoy((h) => {
      const n = { ...h, [k]: true }
      escribir('taroti.hoy', n)
      return n
    })
  }, [])

  const cerrarSesion = useCallback(() => {
    localStorage.removeItem('taroti.perfil')
    setPerfil(null)
  }, [])

  const v = useMemo(
    () => ({ perfil, racha, hoy, guardarPerfil, marcar, cerrarSesion }),
    [perfil, racha, hoy, guardarPerfil, marcar, cerrarSesion],
  )
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>
}

export function useEstado() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useEstado fuera de EstadoProvider')
  return c
}
