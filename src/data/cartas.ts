export type Carta = {
  id: number
  nombre: string
  numero: string
  palo: 'mayor' | 'copas' | 'oros' | 'espadas' | 'bastos'
  mensaje: string
  pregunta: string
  img: string
}

const mayores: [string, string, string, string][] = [
  ['El Loco', '0', 'Hoy la vida te invita a empezar algo nuevo sin tenerlo todo resuelto. Confía en el primer paso.', '¿Qué harías si no tuvieras miedo a equivocarte?'],
  ['El Mago', 'I', 'Ya tienes lo que necesitas. Tus manos, tu voz y tu intención bastan para empezar.', '¿Qué recurso tuyo estás olvidando usar?'],
  ['La Sacerdotisa', 'II', 'Hoy la respuesta no está fuera. Haz silencio un momento y escucha lo que ya sabes.', '¿Qué te dice tu intuición antes de que tu mente opine?'],
  ['La Emperatriz', 'III', 'Cuida lo que estás haciendo crecer. Tu ternura también es fuerza.', '¿Qué parte de tu vida necesita más cuidado hoy?'],
  ['El Emperador', 'IV', 'Pon orden y límites con calma. La estructura también te protege.', '¿Dónde necesitas decir un «hasta aquí» amable?'],
  ['El Sumo Sacerdote', 'V', 'Busca a quien sabe y deja que te enseñe. Aprender también es un acto de humildad.', '¿Qué consejo sabio has escuchado y aún no aplicas?'],
  ['Los Enamorados', 'VI', 'Hoy toca elegir desde el corazón, no desde el miedo a perder.', '¿Qué eliges cuando te escuchas de verdad?'],
  ['El Carro', 'VII', 'Avanza. Tienes dirección y fuerza. Sostén el rumbo aunque haya ruido.', '¿Hacia dónde quieres llevar tu energía hoy?'],
  ['La Justicia', 'VIII', 'Mira las cosas tal como son. La verdad dicha con calma ordena todo.', '¿Qué decisión justa estás postergando?'],
  ['El Ermitaño', 'IX', 'Date un momento a solas. En tu propio silencio encuentras tu luz.', '¿Qué necesitas entender antes de seguir?'],
  ['La Rueda de la Fortuna', 'X', 'Todo cambia, y eso es bueno. Fluye con el giro en vez de resistirte.', '¿Qué ciclo se está cerrando para que otro empiece?'],
  ['La Fuerza', 'XI', 'Tu fuerza de hoy es suave. No necesitas pelear contigo: abrázate y sigue.', '¿Qué emoción puedes acompañar en lugar de controlar?'],
  ['El Colgado', 'XII', 'Pausa. Mira la situación desde otro ángulo y verás lo que antes no veías.', '¿Qué cambia si lo miras al revés?'],
  ['La Muerte', 'XIII', 'Algo termina para que tú puedas renacer. Suelta con gratitud.', '¿Qué estás lista o listo para dejar ir?'],
  ['La Templanza', 'XIV', 'Calma y equilibrio. Mezcla con paciencia lo que sientes y lo que piensas.', '¿Dónde te pide la vida ir más despacio?'],
  ['El Diablo', 'XV', 'Mira con honestidad qué te ata. Reconocerlo ya es empezar a soltarlo.', '¿Qué hábito o vínculo te quita libertad?'],
  ['La Torre', 'XVI', 'Lo que cae hoy no era tan firme. Deja espacio a algo más verdadero.', '¿Qué certeza se está moviendo para liberarte?'],
  ['La Estrella', 'XVII', 'Vuelve la esperanza. Estás en el camino correcto aunque no veas el final.', '¿Qué sueño merece tu confianza otra vez?'],
  ['La Luna', 'XVIII', 'No todo está claro, y está bien. Camina despacio y confía en tu sentir.', '¿Qué miedo puedes mirar con cariño hoy?'],
  ['El Sol', 'XIX', 'Día de luz y alegría. Muéstrate tal como eres: es suficiente.', '¿Qué te hace sentir como cuando eras niña o niño?'],
  ['El Juicio', 'XX', 'Escucha tu llamado. Es momento de despertar a una versión más tuya.', '¿Qué parte de ti está pidiendo nacer?'],
  ['El Mundo', 'XXI', 'Cierras un ciclo con plenitud. Celebra todo lo que has recorrido.', '¿Qué logro tuyo aún no has celebrado?'],
]

const palos = {
  copas: { nombre: 'Copas', tema: 'en tus emociones y tus vínculos' },
  oros: { nombre: 'Oros', tema: 'en tu dinero, tu cuerpo y lo material' },
  espadas: { nombre: 'Espadas', tema: 'en tus pensamientos y decisiones' },
  bastos: { nombre: 'Bastos', tema: 'en tu energía, tus proyectos y tu pasión' },
} as const

const rangos: [string, string, string][] = [
  ['As', 'Una semilla nueva aparece', '¿Qué oportunidad pequeña puedes regar hoy?'],
  ['Dos', 'Toca elegir o equilibrar dos caminos', '¿Qué balanza necesitas ajustar?'],
  ['Tres', 'Algo empieza a dar fruto, sobre todo si lo compartes', '¿Con quién puedes celebrar o crear hoy?'],
  ['Cuatro', 'Busca estabilidad y descanso', '¿Qué base firme ya tienes y no valoras?'],
  ['Cinco', 'Hay un pequeño desafío que viene a enseñarte', '¿Qué aprendizaje trae esta dificultad?'],
  ['Seis', 'Llega alivio y armonía', '¿A quién puedes dar o de quién puedes recibir ayuda?'],
  ['Siete', 'Revisa con paciencia antes de actuar', '¿Qué necesitas evaluar con calma?'],
  ['Ocho', 'Es tiempo de moverte y comprometerte', '¿Qué paso concreto puedes dar hoy?'],
  ['Nueve', 'Estás cerca de lo que deseas', '¿Qué te falta para sentirte en plenitud?'],
  ['Diez', 'Un ciclo se completa', '¿Qué cierre te pide la vida?'],
  ['Sota', 'Llega un mensaje o una ganas de aprender', '¿Qué te da curiosidad ahora mismo?'],
  ['Caballo', 'Avanza con entusiasmo', '¿Hacia dónde quieres galopar?'],
  ['Reina', 'Cuida desde la madurez y la escucha', '¿Cómo puedes cuidarte como cuidas a otros?'],
  ['Rey', 'Lidera con calma y responsabilidad', '¿Dónde puedes tomar el mando con serenidad?'],
]

const FOTOS_MAYORES = [
  'loco', 'mago', 'sacerdotisa', 'emperatriz', 'emperador', 'hierofante', 'enamorados', 'carro',
  'justicia', 'ermitano', 'rueda', 'fuerza', 'colgado', 'muerte', 'templanza', 'diablo',
  'torre', 'estrella', 'luna', 'sol', 'juicio', 'mundo',
]
const FOTOS_RANGOS = ['as', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'paje', 'caballero', 'reina', 'rey']
const foto = (n: string) => `/cartas/${n}.webp`

export const CARTAS: Carta[] = [
  ...mayores.map(([nombre, numero, mensaje, pregunta], i) => ({
    id: i, nombre, numero, palo: 'mayor' as const, mensaje, pregunta, img: foto(FOTOS_MAYORES[i]),
  })),
  ...(Object.keys(palos) as (keyof typeof palos)[]).flatMap((p, pi) =>
    rangos.map(([rango, sentido, pregunta], ri) => ({
      id: 22 + pi * 14 + ri,
      nombre: `${rango} de ${palos[p].nombre}`,
      numero: ri < 10 ? String(ri + 1) : rango,
      palo: p,
      mensaje: `${sentido} ${palos[p].tema}. Recíbelo con calma.`,
      pregunta,
      img: foto(`${FOTOS_RANGOS[ri]}-${p}`),
    })),
  ),
]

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

export function cartaDelDia(d = new Date()) {
  return CARTAS[hash('dia' + fechaClave(d)) % CARTAS.length]
}

export function cartaDeLaSemana(d = new Date()) {
  // la carta de la semana siempre es un Arcano Mayor
  return CARTAS[hash('semana' + lunes(d)) % 22]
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
