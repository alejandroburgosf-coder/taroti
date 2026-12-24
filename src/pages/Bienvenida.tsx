import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ENLACES, INTERESES } from '../config'
import { EntrarConCorreo } from '../components/Acceso'
import { guardarPerfilServidor, leerPerfilServidor, supabase, useAcceso } from '../lib/acceso'
import { useEstado } from '../lib/estado'
import { PantallaInstalar, esMovil, estaInstalada } from '../components/Instalar'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function Bienvenida() {
  const { guardarPerfil } = useEstado()
  const nav = useNavigate()
  const { servidor, email: emailCuenta } = useAcceso()
  const [paso, setPaso] = useState<0 | 1 | 2 | 'codigo' | 'entrar'>(0)
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [intereses, setIntereses] = useState<string[]>([])
  const [acepto, setAcepto] = useState(false)
  const [correos, setCorreos] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [instalar, setInstalar] = useState(() => esMovil() && !estaInstalada())

  async function terminar() {
    setEnviando(true)
    const perfil = { nombre: nombre.trim(), email: emailCuenta ?? email.trim().toLowerCase(), intereses, plan: 'gratis' as const, creado: new Date().toISOString() }
    try {
      if (ENLACES.altaWebhook && correos) {
        // Alta en GHL: flujo «App Taroti · Alta» (disparador Inbound Webhook)
        const datos = new URLSearchParams({
          first_name: perfil.nombre,
          email: perfil.email,
          intereses: intereses.join(', '),
          source: 'App Taroti',
        })
        await fetch(ENLACES.altaWebhook, { method: 'POST', mode: 'no-cors', body: datos })
      }
      await guardarPerfilServidor(perfil.nombre, intereses, correos)
      // Alta en GHL desde el servidor (función «alta»): solo si aceptó correos
      if (correos && supabase) await supabase.functions.invoke('alta').catch(() => {})
    } catch {
      /* si falla el registro, la persona entra igual */
    }
    guardarPerfil(perfil)
    nav('/', { replace: true })
  }

  if (instalar) return <PantallaInstalar seguir={() => setInstalar(false)} />

  if (paso === 0) {
    return (
      <main className="app stack center" style={{ justifyContent: 'center', minHeight: '100dvh', paddingBottom: 40 }}>
        <div style={{ background: 'var(--lilac)', borderRadius: '50%', padding: 14, width: 210, height: 210, margin: '0 auto' }}>
          <img className="avatar" src="/taroti.png" alt="Taroti" width={182} height={182} />
        </div>
        <p className="label mt16">Tarot Consciente</p>
        <h1 style={{ fontSize: 34 }}>Ya estás en casa.</h1>
        <p className="muted" style={{ fontSize: 18 }}>Tu carta del día, un consejo y una familia que te acompaña.</p>
        <div className="stack mt24">
          <button className="btn block" onClick={() => setPaso(1)}>Empezar gratis</button>
          <button className="btn ghost block" onClick={() => setPaso('entrar')}>Ya tengo cuenta</button>
          <p className="muted small">Con Alejandro Burgos y una comunidad de más de 60.000 personas en Instagram.</p>
        </div>
      </main>
    )
  }

  if (paso === 1) {
    const ok = nombre.trim().length >= 2 && EMAIL.test(email.trim()) && acepto
    return (
      <main className="app stack" style={{ paddingBottom: 40 }}>
        <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setPaso(0)}>← Volver</button>
        <h1 className="mt8">¿Cómo te llamas?</h1>
        <p className="muted">Así Taroti puede hablarte por tu nombre.</p>
        <label className="stack" style={{ gap: 6 }}>
          <span className="label">Tu nombre</span>
          <input className="input" autoComplete="given-name" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre" />
        </label>
        <label className="stack" style={{ gap: 6 }}>
          <span className="label">Tu correo</span>
          <input className="input" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@ejemplo.com" />
        </label>
        <label className="row small" style={{ alignItems: 'flex-start' }}>
          <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} style={{ width: 22, height: 22, marginTop: 2, flex: 'none' }} />
          <span>Tengo 18 años o más y acepto los <Link to="/terminos">términos</Link> y la <Link to="/privacidad">política de privacidad</Link>. <span className="muted">(Obligatorio)</span></span>
        </label>
        <label className="row small" style={{ alignItems: 'flex-start' }}>
          <input type="checkbox" checked={correos} onChange={(e) => setCorreos(e.target.checked)} style={{ width: 22, height: 22, marginTop: 2, flex: 'none' }} />
          <span>Quiero recibir mi carta, consejos y novedades de la escuela por correo. <span className="muted">(Opcional. Te das de baja cuando quieras.)</span></span>
        </label>
        <button className="btn block mt8" disabled={!ok} onClick={() => setPaso(servidor && !emailCuenta ? 'codigo' : 2)}>Seguir</button>
      </main>
    )
  }

  if (paso === 'codigo') {
    return (
      <main className="app stack" style={{ paddingBottom: 40 }}>
        <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setPaso(1)}>← Volver</button>
        <h1 className="mt8">Confirma tu correo</h1>
        <p className="muted">Así tu cuenta y tus planes te siguen en cualquier móvil.</p>
        <EntrarConCorreo emailInicial={email.trim()} nombre={nombre.trim()} alEntrar={() => setPaso(2)} />
      </main>
    )
  }

  if (paso === 'entrar') {
    return (
      <main className="app stack" style={{ paddingBottom: 40 }}>
        <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setPaso(0)}>← Volver</button>
        <h1 className="mt8">Hola de nuevo 💜</h1>
        <p className="muted">Escribe tu correo y te enviamos un código para entrar.</p>
        <EntrarConCorreo conContrasena alEntrar={async () => {
          const p = await leerPerfilServidor()
          const { data } = await supabase!.auth.getUser()
          const correo = data.user?.email ?? ''
          if (!p?.nombre) { setEmail(correo); setPaso(1); return }
          guardarPerfil({ nombre: p.nombre, email: correo, intereses: p.intereses ?? [], plan: 'gratis', creado: new Date().toISOString() })
          nav('/', { replace: true })
        }} />
      </main>
    )
  }

  return (
    <main className="app stack" style={{ paddingBottom: 40 }}>
      <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setPaso(1)}>← Volver</button>
      <h1 className="mt8">{nombre.trim()}, ¿en qué te gustaría que te acompañe?</h1>
      <p className="muted">Puedes elegir varias, o ninguna.</p>
      <div className="row wrap">
        {INTERESES.map((i) => {
          const on = intereses.includes(i)
          return (
            <button key={i} className={'chip' + (on ? ' on' : '')} aria-pressed={on}
              onClick={() => setIntereses((x) => (on ? x.filter((y) => y !== i) : [...x, i]))}>
              {i}
            </button>
          )
        })}
      </div>
      <button className="btn block mt16" disabled={enviando} onClick={terminar}>
        {enviando ? 'Un momento…' : 'Entrar en casa'}
      </button>
    </main>
  )
}
