import { createClient, type Session } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { SUPABASE, type Plan } from '../config'

// Cuenta de la persona (correo + código de 6 números) y planes de pago que tiene activos.
export const supabase = SUPABASE.url && SUPABASE.clave ? createClient(SUPABASE.url, SUPABASE.clave) : null

const NIVEL: Record<Plan, number> = { gratis: 0, circulo: 1, familia: 2, esencial: 2, aquelarre: 3 }
const CLAVE_NIVEL = 'taroti.nivel'

type Acceso = {
  servidor: boolean
  email: string | null
  nivel: number
  tiene: (p: Plan) => boolean
  enviarCodigo: (email: string, nombre?: string) => Promise<string | null>
  verificar: (email: string, codigo: string) => Promise<string | null>
  recargar: () => Promise<number>
  salir: () => Promise<void>
  borrarMiCuenta: () => Promise<void>
}

const Ctx = createContext<Acceso | null>(null)

function traducir(msg: string) {
  const m = msg.toLowerCase()
  if (m.includes('expired') || m.includes('invalid')) return 'Ese código no es correcto o ya caducó. Pide uno nuevo.'
  if (m.includes('rate') || m.includes('seconds')) return 'Espera un minuto antes de pedir otro código.'
  return 'No pudimos conectar. Revisa tu internet y prueba otra vez.'
}

export function AccesoProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Session | null>(null)
  const [nivel, setNivel] = useState(() => Number(localStorage.getItem(CLAVE_NIVEL) ?? 0))

  const recargar = useCallback(async () => {
    if (!supabase) return 0
    const { data, error } = await supabase.rpc('mi_nivel')
    if (error) return nivel
    const n = Number(data ?? 0)
    setNivel(n)
    localStorage.setItem(CLAVE_NIVEL, String(n))
    return n
  }, [nivel])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSesion(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!supabase) return
    if (!sesion) {
      setNivel(0)
      localStorage.removeItem(CLAVE_NIVEL)
      return
    }
    recargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesion?.user.id])

  const enviarCodigo = useCallback(async (email: string, nombre?: string) => {
    if (!supabase) return 'Muy pronto disponible.'
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: true, data: nombre ? { nombre } : undefined },
    })
    return error ? traducir(error.message) : null
  }, [])

  const verificar = useCallback(async (email: string, codigo: string) => {
    if (!supabase) return 'Muy pronto disponible.'
    const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: codigo.trim(), type: 'email' })
    return error ? traducir(error.message) : null
  }, [])

  const salir = useCallback(async () => {
    await supabase?.auth.signOut()
  }, [])

  const borrarMiCuenta = useCallback(async () => {
    if (!supabase) return
    await supabase.rpc('borrar_mi_cuenta')
    await supabase.auth.signOut()
  }, [])

  const v = useMemo<Acceso>(
    () => ({
      servidor: !!supabase,
      email: sesion?.user.email ?? null,
      nivel,
      tiene: (p) => nivel >= NIVEL[p],
      enviarCodigo,
      verificar,
      recargar,
      salir,
      borrarMiCuenta,
    }),
    [sesion, nivel, enviarCodigo, verificar, recargar, salir, borrarMiCuenta],
  )
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>
}

export function useAcceso() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAcceso fuera de AccesoProvider')
  return c
}

// Contenido de pago: lo entrega el servidor solo si la persona tiene el plan.
const cache = new Map<string, unknown>()
export function useContenido<T>(id: string | null) {
  const { nivel, email } = useAcceso()
  const [datos, setDatos] = useState<T | null>(() => (id ? ((cache.get(id) as T) ?? null) : null))
  const [cargando, setCargando] = useState(false)
  useEffect(() => {
    if (!id || !supabase || !email || nivel === 0) return
    if (cache.has(id)) {
      setDatos(cache.get(id) as T)
      return
    }
    setCargando(true)
    supabase
      .from('contenido')
      .select('datos')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          cache.set(id, data.datos)
          setDatos(data.datos as T)
        }
        setCargando(false)
      })
  }, [id, nivel, email])
  return { datos, cargando }
}

export async function guardarPerfilServidor(nombre: string, intereses: string[], aceptaCorreos: boolean) {
  if (!supabase) return
  const { data } = await supabase.auth.getUser()
  if (!data.user) return
  const ahora = new Date().toISOString()
  await supabase.from('perfiles').upsert({ id: data.user.id, nombre, intereses, acepta_correos: aceptaCorreos, acepto_terminos: ahora, mayor_de_edad: true })
}

export async function leerPerfilServidor() {
  if (!supabase) return null
  const { data } = await supabase.from('perfiles').select('nombre, intereses').maybeSingle()
  return data as { nombre: string | null; intereses: string[] } | null
}
