import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EMPRESA, HOTMART_COMPRAS } from '../config'

function Pagina({ titulo, children }: { titulo: string; children: ReactNode }) {
  const nav = useNavigate()
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return (
    <main className="app texto-legal">
      <button className="btn ghost small" onClick={() => nav(-1)}>← Volver</button>
      <h1 className="mt16">{titulo}</h1>
      <p className="small">Última actualización: {EMPRESA.actualizado}</p>
      {children}
      <EnlacesLegales />
    </main>
  )
}

function Contacto() {
  return EMPRESA.correo ? <a href={`mailto:${EMPRESA.correo}`}>{EMPRESA.correo}</a> : <>respondiendo a cualquier correo de la escuela</>
}

export function DatosEmpresa() {
  return (
    <ul>
      <li>{EMPRESA.razonSocial} ({EMPRESA.marca})</li>
      {EMPRESA.rut && <li>RUT: {EMPRESA.rut}</li>}
      {EMPRESA.direccion && <li>Dirección: {EMPRESA.direccion}, {EMPRESA.pais}</li>}
      {!EMPRESA.direccion && <li>País: {EMPRESA.pais}</li>}
      {EMPRESA.correo && <li>Correo: <a href={`mailto:${EMPRESA.correo}`}>{EMPRESA.correo}</a></li>}
    </ul>
  )
}

export function EnlacesLegales() {
  return (
    <nav className="legal-links mt24" aria-label="Información legal">
      <Link to="/privacidad">Privacidad</Link>
      <Link to="/terminos">Términos</Link>
      <Link to="/devoluciones">Devoluciones</Link>
      <Link to="/cookies">Cookies</Link>
      <Link to="/creditos">Créditos</Link>
    </nav>
  )
}

export function Privacidad() {
  return (
    <Pagina titulo="Política de privacidad">
      <h2>Quién cuida tus datos</h2>
      <DatosEmpresa />
      <h2>Qué datos guardamos y para qué</h2>
      <ul>
        <li><strong>Tu nombre y tu correo:</strong> para crear tu cuenta, enviarte el código para entrar y saber qué plan tienes.</li>
        <li><strong>Los temas que eliges</strong> (amor, dinero…): son opcionales. Sirven para acompañarte mejor.</li>
        <li><strong>Si aceptas recibir correos:</strong> te enviamos tu carta, consejos y novedades de la escuela. Solo si marcaste esa casilla.</li>
        <li><strong>Tu meditación personalizada (Plan Esencial trimestral):</strong> las respuestas de tu formulario (cómo quieres que te llamemos y lo que nos cuentas de tu momento) se usan solo para crear tu meditación. Las guardamos mientras tengas el plan y las borramos si nos lo pides.</li>
        <li><strong>Tus pagos:</strong> el pago lo hace Stripe (o Hotmart, si pagaste por ahí). Nosotros solo recibimos tu correo, el plan y si está activo. Nunca vemos tu tarjeta.</li>
        <li><strong>Tu fecha de nacimiento</strong> (para tu Arcano del Alma) y tu racha de días: se quedan solo en tu móvil. No nos llegan.</li>
      </ul>
      <p>No pedimos más datos de los necesarios. No vendemos tus datos a nadie. No usamos publicidad ni rastreadores dentro de la app.</p>
      <h2>Por qué podemos usarlos</h2>
      <ul>
        <li>Para darte la app y tus planes: porque lo pides tú al crear tu cuenta (contrato).</li>
        <li>Para enviarte correos de la escuela: porque das tu permiso. Puedes quitarlo cuando quieras.</li>
        <li>Para guardar los registros de pago: porque la ley nos obliga.</li>
      </ul>
      <h2>Con quién trabajamos</h2>
      <p>Usamos estos servicios para que la app funcione. Solo reciben lo necesario:</p>
      <ul>
        <li><strong>Supabase:</strong> guarda tu cuenta y tu plan.</li>
        <li><strong>Resend:</strong> envía el correo con tu código.</li>
        <li><strong>HighLevel:</strong> envía los correos de la escuela si los aceptaste, y da acceso al portal de cursos.</li>
        <li><strong>Stripe:</strong> cobra los planes (tarjeta, Apple Pay y Google Pay).</li>
        <li><strong>Anthropic (Claude):</strong> escribe el texto de las meditaciones personalizadas a partir de tus respuestas. No usa tus datos para entrenar sus modelos.</li>
        <li><strong>ElevenLabs:</strong> pone la voz de Alejandro a tu meditación personalizada.</li>
        <li><strong>Hotmart:</strong> cobró los planes de quien pagó antes por esa vía.</li>
        <li><strong>Vimeo:</strong> reproduce las meditaciones (sin rastreo).</li>
        <li><strong>GitHub Pages:</strong> aloja la app.</li>
      </ul>
      <p>Algunos de estos servicios están fuera de tu país (por ejemplo, en Estados Unidos o Brasil). Todos se comprometen a proteger tus datos.</p>
      <h2>Cuánto tiempo los guardamos</h2>
      <p>Mientras tengas tu cuenta. Si la borras, borramos tu cuenta y tu perfil. Los registros de pago los guardamos el tiempo que pide la ley.</p>
      <h2>Tus derechos</h2>
      <p>Puedes pedir ver, corregir o borrar tus datos, oponerte a su uso o llevártelos. Escríbenos <Contacto />. También puedes reclamar ante la autoridad de protección de datos de tu país.</p>
      <ul>
        <li><strong>Borrar tu cuenta:</strong> desde la app, en Perfil → «Borrar mi cuenta».</li>
        <li><strong>Dejar de recibir correos:</strong> toca «darte de baja» al final de cualquier correo.</li>
      </ul>
      <h2>Menores de edad</h2>
      <p>Taroti es para personas mayores de 18 años. Si eres menor, no crees una cuenta.</p>
      <h2>Cambios</h2>
      <p>Si cambiamos algo importante de esta política, te avisaremos en la app.</p>
    </Pagina>
  )
}

export function Terminos() {
  return (
    <Pagina titulo="Términos y condiciones">
      <h2>Quiénes somos</h2>
      <DatosEmpresa />
      <h2>Qué es Taroti</h2>
      <p>Taroti es la app de la escuela. Te da una carta del día, consejos, meditaciones y contenido de tarot consciente.</p>
      <p><strong>Taroti es una herramienta de reflexión y autoconocimiento.</strong> No predice el futuro. No sustituye a un médico, psicólogo, abogado ni asesor financiero. Si estás pasando por un momento difícil, busca ayuda profesional.</p>
      <h2>Tu cuenta</h2>
      <ul>
        <li>Debes tener 18 años o más.</li>
        <li>Tu cuenta es personal. No compartas tu código de acceso.</li>
        <li>El contenido de la app es para tu uso personal. No lo copies ni lo vendas.</li>
      </ul>
      <h2>Lo gratis y lo de pago</h2>
      <p>La app es gratis. Hay planes de pago con más contenido:</p>
      <ul>
        <li><strong>Círculo Consciente:</strong> 33 USD al mes, 79 USD cada 3 meses o 139 USD cada 6 meses. La primera vez, los primeros 3 días cuestan 1 USD; desde el día 4 se cobra la forma de pago elegida.</li>
        <li><strong>Regalo de Navidad:</strong> hasta el 6 de enero de 2027, cada correo puede abrir un regalo en la app. Siempre trae una tarjeta regalo de 10, 15, 20 o 25 USD, elegida al azar. Se descuenta una sola vez del primer cobro de cualquier plan, no se cambia por dinero y vale 48 horas desde que se abre.</li>
        <li><strong>Oferta de Reyes:</strong> quien se suscribe hasta el 6 de enero de 2027 a las 23:59 (hora de España) paga 59 USD cada 3 meses o 99 USD cada 6 meses, y mantiene ese precio mientras siga en el Círculo sin cancelar.</li>
        <li><strong>Plan Esencial:</strong> 97 USD al mes, o 197 USD cada 3 meses. El trimestral incluye además una meditación personalizada por cada trimestre pagado (lista en 24 a 48 horas desde que envías el formulario) y un directo de preguntas y respuestas con Alejandro cada lunes a las 20:00 (hora de España). Las lecciones se abren día a día desde la compra.</li>
        <li><strong>Aquelarre Consciente:</strong> 997 USD por 6 meses de acompañamiento.</li>
      </ul>
      <p>Los planes se renuevan solos al final de cada periodo (1, 3 o 6 meses) hasta que los canceles. Antes de que terminen esos 3 días te avisamos por correo. Puedes cancelar cuando quieras desde la app, también durante los primeros 3 días, y no se cobra nada más. Al cancelar, sigues teniendo acceso hasta el final del periodo que ya pagaste.</p>
      <p>Los precios están en dólares (USD). Tu banco puede cobrarte en tu moneda con su cambio. Verás el total antes de pagar.</p>
      <p>Los pagos los gestiona Stripe, que también tiene sus propias condiciones. Quien pagó por Hotmart sigue con las condiciones de Hotmart.</p>
      <h2>Devoluciones</h2>
      <p>Mira nuestra <Link to="/devoluciones">política de devoluciones</Link>.</p>
      <h2>Cambios en la app</h2>
      <p>Podemos mejorar o cambiar el contenido. Si un cambio afecta a lo que pagas, te avisaremos antes.</p>
      <h2>Contacto</h2>
      <p>Para cualquier duda, escríbenos <Contacto />.</p>
      <p>Estos términos se rigen por las leyes de {EMPRESA.pais}, sin quitarte los derechos que te da la ley de tu país como consumidor.</p>
    </Pagina>
  )
}

export function Devoluciones() {
  return (
    <Pagina titulo="Devoluciones y cancelación">
      <h2>Garantía de {EMPRESA.garantiaDias} días</h2>
      <p>Si no te convence tu plan, pide la devolución en los primeros {EMPRESA.garantiaDias} días desde tu pago. Te devolvemos el 100 %, sin preguntas.</p>
      <h2>Cómo pedirla</h2>
      <ul>
        <li>Escríbenos <Contacto /> con el correo de tu cuenta. Lo hacemos por ti.</li>
        <li>Si pagaste por Hotmart, también puedes pedirlo en tu zona de compras: <a href={HOTMART_COMPRAS} target="_blank" rel="noopener noreferrer">consumer.hotmart.com</a>.</li>
      </ul>
      <p>El dinero vuelve a tu misma tarjeta o medio de pago. El plazo depende de tu banco.</p>
      <h2>Cancelar tu plan mensual</h2>
      <p>Puedes cancelar cuando quieras, en dos toques, dentro de Taroti: Perfil › «Cancelar o gestionar mi plan». No hay permanencia ni penalización. Sigues con acceso hasta el final del periodo que ya pagaste. Si cancelas en tus primeros 3 días, no se cobra nada más después del 1 USD.</p>
      <h2>Después de los {EMPRESA.garantiaDias} días</h2>
      <p>Los meses ya empezados no se devuelven, pero tu plan no se renueva más en cuanto lo cancelas.</p>
    </Pagina>
  )
}

export function Cookies() {
  return (
    <Pagina titulo="Política de cookies">
      <p>Taroti <strong>no usa cookies de publicidad ni de análisis</strong>. No te seguimos por internet.</p>
      <h2>Qué guarda la app en tu móvil</h2>
      <p>Solo lo necesario para funcionar. Por eso no hace falta pedirte permiso:</p>
      <ul>
        <li><strong>Tu sesión:</strong> para que no tengas que entrar cada vez.</li>
        <li><strong>Tu perfil y tu racha de días.</strong></li>
        <li><strong>Tu fecha de nacimiento</strong>, si calculaste tu Arcano del Alma.</li>
        <li><strong>Copias de las cartas y pantallas</strong>, para que la app abra rápido y sin internet.</li>
      </ul>
      <h2>Meditaciones</h2>
      <p>Las meditaciones se reproducen con Vimeo en modo «no rastrear». Vimeo puede guardar datos técnicos para que el audio funcione.</p>
      <h2>Cómo borrarlo</h2>
      <p>Desde Perfil → «Borrar mi cuenta», o borrando los datos del sitio en los ajustes de tu navegador.</p>
    </Pagina>
  )
}

export function Creditos() {
  return (
    <Pagina titulo="Créditos y licencias">
      <h2>Imágenes</h2>
      <ul>
        <li><strong>Cartas del tarot:</strong> baraja Rider-Waite-Smith (1909), ilustrada por Pamela Colman Smith. Es de dominio público. Imágenes de Wikimedia Commons.</li>
        <li><strong>Taroti</strong> y las portadas de las meditaciones: creadas para Tarot Consciente.</li>
      </ul>
      <h2>Letra</h2>
      <ul>
        <li><strong>Nunito</strong>, de Vernon Adams. Licencia SIL Open Font License 1.1. Va incluida en la app.</li>
      </ul>
      <h2>Programas de código abierto</h2>
      <ul>
        <li>React y React DOM: licencia MIT.</li>
        <li>React Router: licencia MIT.</li>
        <li>Supabase JS: licencia MIT.</li>
        <li>Vimeo Player: licencia MIT.</li>
        <li>Vite y Workbox: licencia MIT.</li>
      </ul>
      <h2>Contenido</h2>
      <p>Los textos, meditaciones y lecturas son de Alejandro Burgos y la {EMPRESA.marca}. Todos los derechos reservados.</p>
    </Pagina>
  )
}

// Aviso de cookies: informa, una sola vez. No hay cookies opcionales que aceptar.
export function AvisoCookies() {
  const [ver, setVer] = useState(() => !localStorage.getItem('taroti.aviso-cookies'))
  if (!ver) return null
  return (
    <div className="aviso-cookies" role="region" aria-label="Aviso de cookies">
      <span style={{ flex: 1 }}>🍪 Solo guardamos lo necesario para que la app funcione. Sin publicidad ni rastreo. <Link to="/cookies">Saber más</Link></span>
      <button className="btn small" onClick={() => { localStorage.setItem('taroti.aviso-cookies', '1'); setVer(false) }}>Entendido</button>
    </div>
  )
}
