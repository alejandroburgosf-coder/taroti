// Enlaces de la app. Si un enlace está vacío, el botón muestra «Muy pronto».
export const ENLACES = {
  // URL del disparador «Inbound Webhook» del flujo de GHL «App Taroti · Alta»
  altaWebhook: '',
  comunidad: 'https://escuelainternacionaldetarotconsciente.app.clientclub.net/communities/groups/familia-tarot-consciente/home',
  portal: 'https://escuelainternacionaldetarotconsciente.app.clientclub.net',
  whatsappAvisos: '',
  regalo: 'https://aleburgos.com/arcanodelalma',
  testIntuicion: 'https://aleburgos.com/test-intuicion',
  directo: { titulo: 'Directo con Alejandro', cuando: 'Jueves · 19:00 (España)', url: '' },
  instagram: 'https://www.instagram.com/tarotconsciente.oficial/',
  checkout: {
    circulo: '',
    biblioteca: '',
    aquelarre: '',
  },
}

export type Plan = 'gratis' | 'circulo' | 'biblioteca' | 'aquelarre'

export const PLANES: {
  id: Exclude<Plan, 'gratis'>
  nombre: string
  precio: string
  periodo: string
  color: string
  destacado?: boolean
  incluye: string[]
  nota?: string
}[] = [
  {
    id: 'circulo',
    nombre: 'Círculo Consciente',
    precio: '33 USD',
    periodo: 'al mes',
    color: 'var(--mint)',
    incluye: ['Rituales de luna cada mes', 'Canal privado del Círculo', 'Regalos y talleres gratis'],
  },
  {
    id: 'biblioteca',
    nombre: 'Biblioteca Consciente',
    precio: '97 USD',
    periodo: 'al mes',
    color: 'var(--sky)',
    incluye: ['Todo el Círculo', 'Cursos Origen y Canal', 'Talleres de Pareja, Abundancia e Intuición', 'Meditaciones de pareja'],
    nota: 'Sin acompañamiento de Alejandro',
  },
  {
    id: 'aquelarre',
    nombre: 'Aquelarre Consciente',
    precio: '997 USD',
    periodo: '6 meses',
    color: 'var(--butter)',
    destacado: true,
    incluye: ['Acompañamiento de Alejandro', 'Mentorías en directo y grabaciones', 'Grupo de prácticas semanal', 'Origen, Canal y pack de talleres incluido'],
  },
]

export const CURSOS: { id: string; nombre: string; desc: string; color: string; emoji: string; planes: Plan[] }[] = [
  { id: 'regalos', nombre: 'Regalos gratis', desc: 'Tu Arcano Personal, test de intuición y taller gratis', color: 'var(--peach)', emoji: '🎁', planes: ['gratis', 'circulo', 'biblioteca', 'aquelarre'] },
  { id: 'circulo', nombre: 'Rituales de luna', desc: 'Un ritual guiado cada luna', color: 'var(--mint)', emoji: '🌙', planes: ['circulo', 'biblioteca'] },
  { id: 'origen', nombre: 'Origen', desc: 'Las bases del tarot consciente', color: 'var(--lilac)', emoji: '🌱', planes: ['biblioteca', 'aquelarre'] },
  { id: 'canal', nombre: 'Canal', desc: 'Lectura intuitiva paso a paso', color: 'var(--sky)', emoji: '✨', planes: ['biblioteca', 'aquelarre'] },
  { id: 'pareja', nombre: 'Pareja', desc: 'El tarot para entender tus vínculos', color: 'var(--peach)', emoji: '💞', planes: ['biblioteca', 'aquelarre'] },
  { id: 'abundancia', nombre: 'Abundancia', desc: 'Tu relación con el dinero', color: 'var(--butter)', emoji: '🌻', planes: ['biblioteca', 'aquelarre'] },
  { id: 'intuicion', nombre: 'Intuición', desc: 'Aprende a escucharte', color: 'var(--lilac)', emoji: '🔮', planes: ['biblioteca', 'aquelarre'] },
  { id: 'meditaciones', nombre: 'Meditaciones de pareja', desc: 'Audios para sanar y reconectar', color: 'var(--mint)', emoji: '🧘', planes: ['biblioteca', 'aquelarre'] },
]

export const INTERESES = ['Amor', 'Dinero', 'Trabajo', 'Mi camino'] as const
