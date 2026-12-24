import { useState } from 'react'
import type { Plan } from '../config'
import { supabase, useAcceso } from '../lib/acceso'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Entrar con el correo: Taroti envía un código de 6 números y la persona lo escribe.
export function EntrarConCorreo({ emailInicial = '', nombre, alEntrar, boton = 'Enviarme el código', conContrasena = false }: {
  emailInicial?: string
  nombre?: string
  alEntrar: () => void
  boton?: string
  // Solo en «Ya tengo cuenta»: la contraseña es para las cuentas de revisión de Hotmart
  conContrasena?: boolean
}) {
  const { enviarCodigo, verificar } = useAcceso()
  const [email, setEmail] = useState(emailInicial)
  const [enviado, setEnviado] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [conClave, setConClave] = useState(false)
  const [clave, setClave] = useState('')

  async function entrarConClave() {
    if (!supabase) return
    setOcupado(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: clave })
    setOcupado(false)
    if (error) setError('Correo o contraseña incorrectos.')
    else alEntrar()
  }

  async function pedir() {
    setOcupado(true)
    setError('')
    const e = await enviarCodigo(email, nombre)
    setOcupado(false)
    if (e) setError(e)
    else setEnviado(true)
  }
  async function comprobar(c = codigo) {
    setOcupado(true)
    setError('')
    const e = await verificar(email, c)
    setOcupado(false)
    if (e) setError(e)
    else alEntrar()
  }

  // Entrada con contraseña: solo para cuentas de revisión (Hotmart). Las alumnas entran con código.
  if (conClave) {
    return (
      <div className="stack" style={{ gap: 10 }}>
        <input className="input" type="email" autoComplete="username" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} placeholder="Correo" aria-label="Correo" />
        <input className="input" type="password" autoComplete="current-password" value={clave} onChange={(e) => { setClave(e.target.value); setError('') }} placeholder="Contraseña" aria-label="Contraseña" onKeyDown={(e) => e.key === 'Enter' && entrarConClave()} />
        {error && <p className="small center" style={{ color: '#c0392b' }}>{error}</p>}
        <button className="btn block" disabled={!EMAIL.test(email.trim()) || !clave || ocupado} onClick={entrarConClave}>{ocupado ? 'Entrando…' : 'Entrar'}</button>
        <button className="btn ghost small" style={{ alignSelf: 'center' }} onClick={() => { setConClave(false); setError('') }}>Entrar con código</button>
      </div>
    )
  }

  if (!enviado) {
    return (
      <div className="stack" style={{ gap: 10 }}>
        <label className="stack" style={{ gap: 6 }}>
          <span className="label">Tu correo</span>
          <input className="input" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} placeholder="tucorreo@ejemplo.com" onKeyDown={(e) => e.key === 'Enter' && EMAIL.test(email.trim()) && pedir()} />
        </label>
        {error && <p className="small center" style={{ color: '#c0392b' }}>{error}</p>}
        <button className="btn block" disabled={!EMAIL.test(email.trim()) || ocupado} onClick={pedir}>{ocupado ? 'Enviando…' : boton}</button>
        {conContrasena && <button className="small muted" style={{ alignSelf: 'center', background: 'none', border: 0, textDecoration: 'underline', padding: 8 }} onClick={() => setConClave(true)}>Entrar con contraseña</button>}
      </div>
    )
  }

  return (
    <div className="stack" style={{ gap: 10 }}>
      <p className="center">Te enviamos un código de 6 números a <strong>{email.trim().toLowerCase()}</strong>.</p>
      <input className="input codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} aria-label="Código de 6 números" placeholder="······"
        onChange={(e) => { const c = e.target.value.replace(/\D/g, '').slice(0, 6); setCodigo(c); setError(''); if (c.length === 6) comprobar(c) }} />
      {error && <p className="small center" style={{ color: '#c0392b' }}>{error}</p>}
      <button className="btn block" disabled={codigo.length !== 6 || ocupado} onClick={() => comprobar()}>{ocupado ? 'Comprobando…' : 'Entrar'}</button>
      <p className="small muted center">¿No llega? Mira en spam o promociones.</p>
      <button className="btn ghost small" style={{ alignSelf: 'center' }} onClick={() => { setEnviado(false); setCodigo('') }}>Cambiar correo o pedir otro código</button>
    </div>
  )
}

// «Ya soy del Círculo»: comprueba con la cuenta si el plan está activo.
export function YaTengoElPlan({ plan, emailPerfil, alAbrir }: { plan: Plan; emailPerfil?: string; alAbrir: () => void }) {
  const { email, recargar, salir } = useAcceso()
  const [mensaje, setMensaje] = useState('')
  const [otro, setOtro] = useState(false)
  const nivelPlan = { gratis: 0, circulo: 1, familia: 2, esencial: 2, aquelarre: 3 }[plan]

  async function revisar() {
    const n = await recargar()
    if (n >= nivelPlan) alAbrir()
    else setMensaje(`El correo ${email ?? ''} todavía no tiene este plan activo. Si pagaste con otro correo, entra con ese.`)
  }

  if (!email || otro) {
    return (
      <>
        <p className="center muted">Entra con el correo con el que pagaste.</p>
        <EntrarConCorreo emailInicial={otro ? '' : emailPerfil} alEntrar={() => { setOtro(false); setMensaje(''); revisar() }} />
      </>
    )
  }
  return (
    <>
      {mensaje ? <p className="center small">{mensaje}</p> : <p className="center muted">Comprobamos tu plan con tu correo <strong>{email}</strong>.</p>}
      <button className="btn block" onClick={revisar}>{mensaje ? 'Comprobar otra vez' : 'Abrir'}</button>
      <button className="btn ghost block" onClick={async () => { await salir(); setOtro(true); setMensaje('') }}>Entrar con otro correo</button>
    </>
  )
}
