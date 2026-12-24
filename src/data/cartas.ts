import BIBLIOTECA from './biblioteca.json'

// Biblioteca de las 78 cartas: textos sacados de los apuntes de clase de Alejandro
// (Origen y Canal). Para cambiar un texto, edita biblioteca.json.
export type Carta = {
  id: number
  nombre: string
  numero: string
  palo: 'mayor' | 'copas' | 'oros' | 'espadas' | 'bastos'
  esencia: string
  mensaje: string
  invita: string
  sombra: string
  pregunta: string
  img: string
}

const FOTOS_MAYORES = [
  'loco', 'mago', 'sacerdotisa', 'emperatriz', 'emperador', 'hierofante', 'enamorados', 'carro',
  'justicia', 'ermitano', 'rueda', 'fuerza', 'colgado', 'muerte', 'templanza', 'diablo',
  'torre', 'estrella', 'luna', 'sol', 'juicio', 'mundo',
]
const FOTOS_RANGOS = ['as', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'paje', 'caballero', 'reina', 'rey']
const PALOS = ['copas', 'oros', 'espadas', 'bastos'] as const

export const CARTAS: Carta[] = (BIBLIOTECA as Omit<Carta, 'palo' | 'img'>[]).map((c) => {
  if (c.id < 22) return { ...c, palo: 'mayor' as const, img: `/cartas/${FOTOS_MAYORES[c.id]}.webp?v=1909` }
  const p = PALOS[Math.floor((c.id - 22) / 14)]
  const r = (c.id - 22) % 14
  return { ...c, palo: p, img: `/cartas/${FOTOS_RANGOS[r]}-${p}.webp?v=1909` }
})

export const CONSEJOS: string[] = [
  'Antes de responder a alguien hoy, respira una vez. Esa pausa es tuya.',
  'Bebe un vaso de agua y dile a tu cuerpo: gracias por sostenerme.',
  'No tienes que tenerlo todo claro para dar el siguiente paso.',
  'Escribe tres cosas por las que hoy das gracias. Solo tres.',
  'Lo que te molesta de otros a veces te muestra algo tuyo. Míralo con cariño.',
  'Hoy elige una conversación honesta en lugar de un silencio incómodo.',
  'Tu intuición habla bajito. Apaga un rato el móvil para escucharla.',
  'Pide ayuda en algo pequeño. Recibir también es un arte.',
  'Ordena un cajón. Cuando ordenas fuera, algo se ordena dentro.',
  'Hoy no te compares. Tu camino tiene su propio ritmo.',
  'Mira tu carta del día dos veces: al despertar y antes de dormir.',
  'Di que no a algo que no quieres hacer. Con amor, pero di que no.',
  'Sal a caminar diez minutos sin auriculares. Escucha lo que pasa.',
  'Llama a alguien que quieres solo para decirle que te acuerdas.',
  'Si hoy te equivocas, háblate como le hablarías a una amiga.',
  'Pon una mano en el pecho y pregúntate: ¿qué necesito ahora?',
  'Celebra un avance pequeño. Los grandes cambios están hechos de pequeños.',
  'No tomes decisiones importantes con hambre, cansancio o enfado.',
  'Hoy suelta una expectativa. Deja que la vida te sorprenda.',
  'Tu energía es valiosa: dásela a lo que te nutre.',
  'Mira el cielo un minuto. Todo es más grande que tu preocupación.',
  'Escribe la pregunta que te ronda. A veces escribirla ya la responde.',
  'Agradece a tu yo de hace un año todo lo que ha atravesado.',
  'Haz una cosa a la vez. La calma también se practica.',
  'Perdonar no es olvidar: es dejar de cargar algo que pesa.',
  'Tu familia, la de sangre y la elegida, es parte de tu camino.',
  'Hoy elige una palabra para tu día y vuelve a ella cuando te pierdas.',
  'Lo que hoy parece un obstáculo puede ser una puerta.',
  'Duerme un poco antes esta noche. Tu cuerpo te lo agradecerá.',
  'Antes de tirar las cartas, pregúntate qué quieres entender, no qué va a pasar.',
  'Eres parte de una familia que se acompaña. No estás sola, no estás solo.',
]

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function fechaClave(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

export function lunes(d = new Date()) {
  const x = new Date(d)
  const dia = (x.getDay() + 6) % 7
  x.setDate(x.getDate() - dia)
  return fechaClave(x)
}

// Arcano de una fecha: día + mes + año, y se suman las cifras hasta que quede 22 o menos (22 = El Loco).
export function arcanoDelAlma(dia: number, mes: number, anio: number) {
  let n = dia + mes + anio
  while (n > 22) n = String(n).split('').reduce((a, c) => a + Number(c), 0)
  return n === 0 ? 22 : n
}

// Carta del día: el arcano que sale de sumar la fecha completa de hoy. Es la misma para todo el mundo.
export function cartaDelDia(d = new Date()) {
  const n = arcanoDelAlma(d.getDate(), d.getMonth() + 1, d.getFullYear())
  return CARTAS[n === 22 ? 0 : n]
}

// Carta de la semana: cada persona saca un Arcano Mayor al azar. Se queda con ella hasta el lunes siguiente.
export function cartaDeLaSemana(d = new Date()) {
  const semana = lunes(d)
  try {
    const g = JSON.parse(localStorage.getItem('taroti.carta-semana') || 'null')
    if (g && g.semana === semana && g.id >= 0 && g.id < 22) return CARTAS[g.id]
  } catch { /* se saca otra */ }
  const id = crypto.getRandomValues(new Uint32Array(1))[0] % 22
  localStorage.setItem('taroti.carta-semana', JSON.stringify({ semana, id }))
  return CARTAS[id]
}

export function consejoDelDia(d = new Date()) {
  return CONSEJOS[hash('consejo' + fechaClave(d)) % CONSEJOS.length]
}

export function tiradaAleatoria(n: number) {
  const usadas = new Set<number>()
  const out: Carta[] = []
  const buf = new Uint32Array(n * 4)
  crypto.getRandomValues(buf)
  let i = 0
  while (out.length < n) {
    const idx = buf[i++ % buf.length] % CARTAS.length
    if (!usadas.has(idx)) {
      usadas.add(idx)
      out.push(CARTAS[idx])
    } else {
      crypto.getRandomValues(buf)
    }
  }
  return out
}
