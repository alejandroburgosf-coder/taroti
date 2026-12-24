// Enlaces de la app. Si un enlace está vacío, el botón muestra «Muy pronto».
export const ENLACES = {
  // URL del disparador «Inbound Webhook» del flujo de GHL «App Taroti · Alta»
  altaWebhook: '',
  comunidad: 'https://escuelainternacionaldetarotconsciente.app.clientclub.net/communities/groups/familia-tarot-consciente/home',
  portal: 'https://escuelainternacionaldetarotconsciente.app.clientclub.net/courses',
  whatsappAvisos: '',
  regalo: 'https://aleburgos.com/arcanodelalma',
  testIntuicion: 'https://aleburgos.com/test-intuicion',
  directo: { titulo: 'Directo con Alejandro', cuando: 'Jueves · 19:00 (España)', url: '' },
  instagram: 'https://www.instagram.com/tarotconsciente.oficial/',
  checkout: {
    // Hotmart (se abren DENTRO de la app). Producto Círculo 9378530, Familia 9384752.
    circulo: 'https://pay.hotmart.com/U109129328B',
    familia: 'https://pay.hotmart.com/Q109137242Q',
    esencial: '',
    // Aquelarre = Formación Completa: se paga por Stripe (Stripe no deja incrustarse, abre aparte)
    aquelarre: '',
  },
  // Mientras el Aquelarre no tenga enlace de pago, su botón abre una conversación con Alejandro
  aquelarreContacto: 'https://ig.me/m/tarotconsciente.oficial',
  // WhatsApp de la escuela, solo números con prefijo (p. ej. 56912345678). Vacío = Instagram.
  whatsappEscuela: '',
}

// Datos legales de la empresa (se muestran en Privacidad y Términos). Si un dato está vacío, no se muestra.
export const EMPRESA = {
  razonSocial: 'Camino Consciente SpA',
  marca: 'Escuela Internacional de Tarot Consciente',
  rut: '78.243.885-9',
  direccion: 'Pasaje Tiahuanaco 122, América del Sur, Maipú, Región Metropolitana',
  pais: 'Chile',
  correo: 'hola@aleburgos.com',
  actualizado: '22 de diciembre de 2026',
  garantiaDias: 7,
}

// Stripe: la clave publicable está hecha para ir en la app (no da acceso a nada).
// Los planes Círculo y Familia se pagan con Stripe dentro de Taroti.
export const STRIPE = {
  clavePublica: 'pk_live_51NmNwMLF1f47T1AjZblAOSSjWFixK8xyQm7HkZ3SLzgKQSO8MOKl6BpQ6pQnvW1jqyhvgkfkBR6lT35zMSyg4GVx00ZLtP1eKe',
  planes: ['circulo', 'familia', 'esencial'] as string[],
}

// Zona de compras de Hotmart (para quien ya pagó por Hotmart): ahí cada persona cancela su suscripción o pide el reembolso
export const HOTMART_COMPRAS = 'https://consumer.hotmart.com'

// Oferta de Reyes (la misma fecha y precios que en supabase/functions/_shared/stripe.ts)
export const OFERTA = {
  nombre: 'Oferta de Reyes',
  hasta: Date.parse('2027-01-06T23:59:59+01:00'),
  precios: { trimestral: 59, semestral: 99 } as Partial<Record<'mensual' | 'trimestral' | 'semestral', number>>,
}

export type Plan = 'gratis' | 'circulo' | 'familia' | 'esencial' | 'aquelarre'

export const PLANES: {
  id: Exclude<Plan, 'gratis'>
  nombre: string
  precio: string
  periodo: string
  color: string
  destacado?: boolean
  // Formas de pago (cobro cada N meses). Se muestran por semana, con el cobro real bien claro.
  periodos?: { id: 'mensual' | 'trimestral' | 'semestral'; nombre: string; total: number; meses: number; destacado?: boolean; antes?: number }[]
  // Lo que se suma al elegir la forma trimestral
  extraTrimestral?: string[]
  etiqueta?: string
  // Primeros 3 días por 1 USD (solo la primera vez)
  prueba?: boolean
  // Oculto en la pantalla de planes (p. ej. mientras su contenido no esté dentro de la app)
  oculto?: boolean
  incluye: string[]
  nota?: string
}[] = [
  {
    id: 'circulo',
    nombre: 'Círculo Consciente',
    precio: '33 USD',
    periodo: 'al mes',
    color: 'var(--mint)',
    prueba: true,
    periodos: [
      { id: 'mensual', nombre: 'Mensual', total: 33, meses: 1 },
      { id: 'trimestral', nombre: 'Trimestral', total: 79, meses: 3 },
      { id: 'semestral', nombre: 'Semestral', total: 139, meses: 6, destacado: true },
    ],
    incluye: ['Lectura de la semana: 3 cartas cada lunes', 'Ritual de luna nueva y luna llena con el Tarot', 'Todas las meditaciones guiadas por Alejandro', 'La lectura completa de tu Arcano del Alma y su ritual'],
  },
  {
    id: 'esencial',
    nombre: 'Plan Esencial',
    precio: '97 USD',
    periodo: 'al mes',
    color: 'var(--sky)',
    etiqueta: 'Aprende Tarot',
    periodos: [
      { id: 'mensual', nombre: 'Mensual', total: 97, meses: 1 },
      { id: 'trimestral', nombre: 'Trimestral', total: 197, meses: 3, destacado: true, antes: 297 },
    ],
    incluye: ['La Formación Esencial: 21 lecciones que se abren solas, a tu ritmo', 'Aprende a leerte el Tarot desde cero', 'Todo el Círculo Consciente incluido'],
    extraTrimestral: ['🎙️ Una meditación personalizada cada trimestre, hecha para ti, con tu nombre y la voz de Alejandro', '🎥 Un directo cada lunes con Alejandro, de preguntas y respuestas (20:00, hora de España)'],
  },
  {
    id: 'aquelarre',
    nombre: 'Aquelarre Consciente',
    precio: '997 USD',
    periodo: '6 meses',
    color: 'var(--butter)',
    destacado: true,
    incluye: ['Acompañamiento de Alejandro', 'Mentorías en directo y grabaciones', 'Grupo de prácticas semanal', 'Origen, Canal, talleres y meditaciones incluidos'],
  },
]

export const CURSOS: { id: string; nombre: string; desc: string; color: string; emoji: string; planes: Plan[] }[] = [
  { id: 'regalos', nombre: 'Regalos gratis', desc: 'Tu Arcano Personal, test de intuición y taller gratis', color: 'var(--peach)', emoji: '🎁', planes: ['gratis', 'circulo', 'familia', 'esencial', 'aquelarre'] },
  { id: 'circulo', nombre: 'Rituales de luna', desc: 'Un ritual guiado cada luna', color: 'var(--mint)', emoji: '🌙', planes: ['circulo', 'familia', 'esencial'] },
  { id: 'origen', nombre: 'Origen', desc: 'Las bases del tarot consciente', color: 'var(--lilac)', emoji: '🌱', planes: ['familia', 'aquelarre'] },
  { id: 'canal', nombre: 'Canal', desc: 'Lectura intuitiva paso a paso', color: 'var(--sky)', emoji: '✨', planes: ['familia', 'aquelarre'] },
  { id: 'pareja', nombre: 'Pareja', desc: 'El tarot para entender tus vínculos', color: 'var(--peach)', emoji: '💞', planes: ['familia', 'aquelarre'] },
  { id: 'abundancia', nombre: 'Abundancia', desc: 'Tu relación con el dinero', color: 'var(--butter)', emoji: '🌻', planes: ['familia', 'aquelarre'] },
  { id: 'intuicion', nombre: 'Intuición', desc: 'Aprende a escucharte', color: 'var(--lilac)', emoji: '🔮', planes: ['familia', 'aquelarre'] },
]

// Servidor de cuentas (Supabase). La dirección y la clave pública se pueden ver sin problema:
// lo que protege el contenido son las reglas de la base de datos.
export const SUPABASE = {
  url: 'https://placopgynhltjjogecwo.supabase.co',
  // Clave pública (publishable): está hecha para ir en la app. La seguridad la da RLS.
  clave: 'sb_publishable_j0l1VLSelJCuKSCiJJ4ulA_IDCRujFb',
}

// Meditaciones guiadas por Alejandro (Círculo, 33 USD). El vídeo vive en el servidor, no aquí.
export const MEDITACIONES: { id: string; nombre: string; desc: string; minutos: number; color: string; emoji: string; serie: string }[] = [
  { id: 'antiestres', nombre: 'Meditación Antiestrés', desc: 'Suelta la tensión y vuelve a la calma', minutos: 21, color: 'var(--mint)', emoji: '🌿', serie: 'Calma' },
  { id: 'conecta', nombre: 'Conecta con tu guía', desc: 'Encuentra tu ancla antes de sacar una carta', minutos: 15, color: 'var(--lilac)', emoji: '✨', serie: 'Intuición' },
  { id: 'sanando', nombre: 'Sanando mi pareja actual', desc: 'Para mirar tu relación con amor y sin culpas', minutos: 12, color: 'var(--peach)', emoji: '💞', serie: 'Pareja' },
  { id: 'ex', nombre: 'Liberando a los ex', desc: 'Suelta lo que quedó pendiente y recupera tu energía', minutos: 9, color: 'var(--sky)', emoji: '🕊️', serie: 'Pareja' },
  { id: 'nueva', nombre: 'Mi nueva pareja', desc: 'Abre tu corazón a un amor sano', minutos: 9, color: 'var(--butter)', emoji: '🌷', serie: 'Pareja' },
]

export const INTERESES = ['Amor', 'Dinero', 'Trabajo', 'Mi camino'] as const
