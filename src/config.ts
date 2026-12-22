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
    incluye: ['Todas las meditaciones guiadas por Alejandro', 'La lectura completa de tu Arcano del Alma y su ritual', 'Rituales de luna cada mes', 'Canal privado del Círculo', 'Regalos y talleres gratis'],
  },
  {
    id: 'biblioteca',
    nombre: 'Biblioteca Consciente',
    precio: '97 USD',
    periodo: 'al mes',
    color: 'var(--sky)',
    incluye: ['Todo el Círculo', 'Cursos Origen y Canal', 'Talleres de Pareja, Abundancia e Intuición'],
    nota: 'Sin acompañamiento de Alejandro',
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
  { id: 'regalos', nombre: 'Regalos gratis', desc: 'Tu Arcano Personal, test de intuición y taller gratis', color: 'var(--peach)', emoji: '🎁', planes: ['gratis', 'circulo', 'biblioteca', 'aquelarre'] },
  { id: 'circulo', nombre: 'Rituales de luna', desc: 'Un ritual guiado cada luna', color: 'var(--mint)', emoji: '🌙', planes: ['circulo', 'biblioteca'] },
  { id: 'origen', nombre: 'Origen', desc: 'Las bases del tarot consciente', color: 'var(--lilac)', emoji: '🌱', planes: ['biblioteca', 'aquelarre'] },
  { id: 'canal', nombre: 'Canal', desc: 'Lectura intuitiva paso a paso', color: 'var(--sky)', emoji: '✨', planes: ['biblioteca', 'aquelarre'] },
  { id: 'pareja', nombre: 'Pareja', desc: 'El tarot para entender tus vínculos', color: 'var(--peach)', emoji: '💞', planes: ['biblioteca', 'aquelarre'] },
  { id: 'abundancia', nombre: 'Abundancia', desc: 'Tu relación con el dinero', color: 'var(--butter)', emoji: '🌻', planes: ['biblioteca', 'aquelarre'] },
  { id: 'intuicion', nombre: 'Intuición', desc: 'Aprende a escucharte', color: 'var(--lilac)', emoji: '🔮', planes: ['biblioteca', 'aquelarre'] },
]

// Meditaciones guiadas por Alejandro. Todas en el Círculo (33 USD): el portal de GHL comprueba el acceso.
// Código que reciben las personas del Círculo para abrir el contenido dentro de la app.
// Se guarda solo su huella (SHA-256). Para cambiarlo: python3 -c "import hashlib;print(hashlib.sha256('NUEVO'.encode()).hexdigest())"
export const CIRCULO_HUELLA = '8900ca8b05876b41c5fc28beb9b34d571c76e1851c75e0d5bd0ba6dcddc7c82e'

export const MEDITACIONES: { id: string; nombre: string; desc: string; minutos: number; color: string; emoji: string; serie: string; vimeo: string }[] = [
  { id: 'antiestres', nombre: 'Meditación Antiestrés', desc: 'Baja la ansiedad y vuelve a la calma', minutos: 21, color: 'var(--mint)', emoji: '🌿', serie: 'Calma', vimeo: '' },
  { id: 'conecta', nombre: 'Conecta con tu guía', desc: 'Encuentra tu ancla antes de sacar una carta', minutos: 15, color: 'var(--lilac)', emoji: '✨', serie: 'Intuición', vimeo: '1257192972' },
  { id: 'sanando', nombre: 'Sanando mi pareja actual', desc: 'Para mirar tu relación con amor y sin culpas', minutos: 12, color: 'var(--peach)', emoji: '💞', serie: 'Pareja', vimeo: '1214821671' },
  { id: 'ex', nombre: 'Liberando a los ex', desc: 'Suelta lo que quedó pendiente y recupera tu energía', minutos: 9, color: 'var(--sky)', emoji: '🕊️', serie: 'Pareja', vimeo: '1214821672' },
  { id: 'nueva', nombre: 'Mi nueva pareja', desc: 'Abre tu corazón a un amor sano', minutos: 9, color: 'var(--butter)', emoji: '🌷', serie: 'Pareja', vimeo: '1214821673' },
]

export const INTERESES = ['Amor', 'Dinero', 'Trabajo', 'Mi camino'] as const
