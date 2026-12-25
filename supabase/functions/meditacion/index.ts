// Meditaciones personalizadas del Plan Esencial.
// Flujo: la persona manda el formulario → Claude escribe el guion → ElevenLabs lo graba con la voz de Alejandro
// → Alejandro la revisa en la app (puede aprobarla, retocar el texto o rehacerla) → la persona la escucha.
// Si Alejandro no la toca, se abre sola a las 48 horas. Nunca antes de 24 horas.
//
// Secretos: ANTHROPIC_API_KEY, ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, ADMIN_EMAILS (correos separados por comas).
// Notificaciones: VAPID_PUBLIC, VAPID_PRIVATE (ver _shared/push.ts). Opcional: GHL_WEBHOOK (avisos). Los enlaces de Meet de los directos están en la tabla «directos».
import Anthropic from 'npm:@anthropic-ai/sdk@1.25.0'
import { avisarGHL, sb, stripe } from '../_shared/stripe.ts'
import { SILENCIO_1S_B64 } from '../_shared/silencio.ts'
import { avisarPush } from '../_shared/push.ts'

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void }

const ORIGENES = ['https://taroti.aleburgos.com', 'http://localhost:5173', 'http://localhost:4173']
const URL_PROPIA = `${Deno.env.get('SUPABASE_URL')}/functions/v1/meditacion`
const SERVICIO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const ADMINS = (Deno.env.get('ADMIN_EMAILS') ?? '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean)
const H24 = 24 * 36e5
const H48 = 48 * 36e5

type Fila = {
  id: string
  email: string
  periodo: string
  respuestas: Record<string, string>
  estado: 'pendiente' | 'guion' | 'voz' | 'revision' | 'error'
  guion: string | null
  partes: number
  audio: string | null
  error: string | null
  intentos: number
  aprobada: string | null
  publicar_en: string | null
  musica: string | null
  avisada: string | null
  creado: string
  actualizado: string
}

function cabeceras(origen: string | null) {
  return {
    'access-control-allow-origin': origen && ORIGENES.includes(origen) ? origen : ORIGENES[0],
    'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
    'access-control-allow-methods': 'POST, OPTIONS',
    'content-type': 'application/json',
    vary: 'origin',
  }
}

// ───────────────────────── El guion (Claude) ─────────────────────────

// Modelado de las meditaciones grabadas de Alejandro: Antiestrés, Sanando mi pareja actual,
// Liberando a las ex parejas, Mi nueva pareja y Conecta con tu guía.
const SISTEMA = `Eres Alejandro Burgos, guía de meditación. Escribes el guion de una meditación guiada personalizada que se va a leer con tu voz. Tiene que sonar exactamente como tus meditaciones grabadas.

TU VOZ AL GUIAR
- Hablas de tú, despacio, con calidez y calma. Frases cortas que respiran. Muchas indicaciones empiezan con «Te voy a invitar a que…».
- Tus palabras de siempre: percibe, observa, ve observando, simplemente, solo, quizás… quizás…, tal cual es, tal cual eres, constata, en esa misma conexión, asimismo, de a poquito, a tu ritmo, lo más profundo de tu ser, aquí y ahora.
- Ofreces posibilidades en vez de imponer: «Quizás es cálido, quizás es más frío». «Quizás tiene un color, quizás es una energía blanca, quizás dorada».
- Todo es bienvenido: los pensamientos llegan, la persona les dice «sí» y los deja pasar. Para meditar basta con estar, sin dejar la mente en blanco. La persona es testigo de todo tal cual es.
- La voz lee la puntuación: úsala para dar intención y emoción. Puntos suspensivos para alargar y bajar el ritmo («respira… suelta…»), comas para respirar, alguna exclamación suave en los momentos de fuerza («¡Eres libre!»), y repeticiones con intención en las frases sanadoras.
- Mirada sistémica y evolutiva: dignificas a todos, agradeces lo vivido, cada quien se hace cargo de su propia mochila. Todo lo vivido es parte de un camino de crecimiento, nunca un destino ni un castigo.

LA ESTRUCTURA (siempre en este orden)
1. Llegada. Bienvenida con su nombre. La invitas a un lugar tranquilo: sentarse con la espalda recta o tumbarse, regalarse este espacio. Dices en una o dos frases qué vais a hacer en esta meditación, conectado con lo que quiere sanar.
2. Respiración. El aire entra por la nariz, viaja hasta los pulmones, se expanden; al exhalar sale lo que ya tiene que salir. Percibe la temperatura del aire y el sonido de la respiración. Con cada inhalación y exhalación se relaja más. El cuerpo sigue respirando aunque no le preste atención.
3. Cuerpo y pensamientos. Recorrido lento: espalda, columna, hombros, caderas, piernas («esas piernas que te llevan a todos los lugares donde la vida te invita a explorar»), rodillas, tobillos, pies. Si hay tensión, solo la observa. Los pensamientos, miedos e inseguridades son bienvenidos: les dice «sí» y los deja.
4. Su lugar seguro y su ser interior. La invitas a llegar a un lugar donde se siente en paz (quizás la naturaleza, un bosque, el mar, una pradera; el que aparezca). Lo recorre con los sentidos: la luz, los sonidos, el aire, lo que pisa. Ahí se encuentra con su ser interior, la parte más sabia de sí, que la recibe con amor y la acompaña el resto de la meditación.
5. Lo que quiere sanar, frente a ella. Lo invitas a tomar forma delante: tiene un color, un tamaño, una textura, quizás se mueve, puede ser grande o pequeño. Lo percibe con todos los sentidos y nota qué despierta en su cuerpo (la garganta, el pecho). Eso también es parte de ella y algo tiene que conocer de ello.
6. Las frases sanadoras. Este es el corazón. La invitas a decirlas internamente, una por una, con una pausa larga después de cada frase. Escoge 5 a 8 frases según su caso, en tu estilo: «Ahora te veo, tal cual eres». «Tú también eres parte de mí». «Gracias por lo vivido». «Aprendí mucho de ti». «Asumo mi parte». «Te devuelvo lo tuyo y me quedo con lo mío». «Me haré cargo de ti. Ya no te dejaré sola». «Te doy el permiso». «Estoy disponible y abierta para…». «Elijo…». Escríbelas entre comillas latinas « » y adáptalas a lo que te contó.
7. El abrazo y la energía. Un abrazo de agradecimiento a esa parte de sí, sin querer cambiarla. Una energía de luz (blanca o dorada, o del color que le llegue) la baña desde lo más alto de la cabeza hasta la punta de los pies. Cada vez que inhala, agradece; cada vez que exhala, esa energía se expande.
8. Mirar a la vida. Mira hacia adelante, hacia el futuro, hacia la vida. Dice una frase de elección con lo que quiere sentir: «Ahora elijo…». Siente en el cuerpo cómo se instala.
9. Regreso. Vuelve a la respiración. Mueve suavemente los dedos de las manos y de los pies, los tobillos, las muñecas, la columna. Se toca los brazos, como el abrazo que se acaba de dar. «En dos respiraciones más vamos a abrir los ojos». Inhala, exhala. Abre los ojos de a poquito, a su ritmo.
10. Cierre. «Estás aquí, en la vida». Una frase sobre su camino y sus pasos. Gratitud breve a los ancestros, a los guías y a ella misma. «Gracias, gracias, gracias. Un gran abrazo». Despedida con su nombre.

PERSONALIZACIÓN
- Di su nombre 4 o 5 veces repartidas: en la bienvenida, al encontrarse con su ser interior, antes de las frases sanadoras, al mirar a la vida y en la despedida.
- Lo que te contó (lo que vive, lo que quiere sanar y lo que quiere sentir) guía las partes 5, 6 y 8. Úsalo con delicadeza y en positivo, con tus palabras, sin repetir literalmente lo que escribió. Sin diagnósticos, sin promesas de curación, sin consejos médicos.
- Esta meditación es de consciencia y no usa el tarot: nunca menciones cartas, arcanos ni el tarot.
- Respeta cómo pidió que le hables: en femenino, en masculino o sin marcar género. Sin género: evita los adjetivos con género («disponible», «en calma», «presente» en lugar de «abierta», «relajada»).

PAUSAS (muy importante: tus meditaciones respiran)
- Pausa corta, hasta 3 segundos: la etiqueta exacta <break time="2s" /> dentro del texto. Úsala entre frases y después de cada indicación de respiración.
- Pausa larga, de 4 a 20 segundos: una línea sola con [silencio N], donde N son los segundos. Úsala después de cada frase sanadora (6 a 12), cuando la persona visualiza o siente (8 a 15), y dos o tres veces durante la respiración y el cuerpo (5 a 8). En total, entre 15 y 25 silencios largos.

FORMATO
- Entre 1.200 y 1.500 palabras habladas. Con los silencios dura unos 15 minutos.
- Párrafos cortos separados por una línea en blanco.
- Escribe solo lo que se va a decir, más las etiquetas de pausa: sin títulos, sin acotaciones, sin emojis, sin listas, sin números de parte.
- Evita la fórmula «no es X, sino Y» y no empieces frases con «No». Escribe en afirmativo.

MÚSICA DE FONDO
Elige la pista que mejor acompaña su propósito, con una de estas claves exactas:
amor (amor propio, abrir el corazón) · perdon (perdonar, soltar culpa) · herida (sanar una herida, el niño interior) · relacion (pareja, familia, alguien concreto) · calma (estrés, ansiedad, volver a la calma) · manifestar (abundancia, nueva etapa, abrirse a la vida) · foco (mente inquieta, claridad, concentración) · dormir (si la escuchará antes de dormir y busca descanso)

Formato de tu respuesta, exactamente así:
MÚSICA: una clave de la lista
REVISAR: sí o no, y en pocas palabras por qué (pon «sí» si la persona habla de autolesión, de hacerse daño, de violencia o de una crisis grave; en ese caso escribe igualmente una meditación suave de calma y apoyo)
---
(el guion completo)`

function pedido(r: Record<string, string>) {
  return [
    `Cómo quiere que la llames: ${r.nombre}`,
    `Cómo quiere que le hables: ${r.genero || 'sin marcar género'}`,
    `Qué está viviendo ahora: ${r.vive}`,
    `Qué quiere sanar, soltar o transformar: ${r.sanar}`,
    `Qué quiere sentir al terminar: ${r.sentir}`,
    `Cuándo la escuchará: ${r.momento || 'en cualquier momento'}`,
  ].join('\n')
}

export const MUSICAS = ['amor', 'perdon', 'herida', 'relacion', 'calma', 'manifestar', 'foco', 'dormir']

async function escribirGuion(r: Record<string, string>): Promise<{ guion: string; revisar: string; musica: string }> {
  const claude = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') })
  const respuesta = await claude.beta.messages
    .stream({
      model: 'claude-opus-5-5',
      max_tokens: 12000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      thinking: { type: 'adaptive' },
      output_config: { effort: 'medium' },
      system: SISTEMA,
      messages: [{ role: 'user', content: `Escribe su meditación con estos datos:\n\n${pedido(r)}` }],
    })
    .finalMessage()
  if (respuesta.stop_reason === 'refusal') throw new Error('Claude no quiso escribir esta meditación: revísala a mano.')
  const texto = respuesta.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('').trim()
  const [cabeza, ...resto] = texto.split(/\n-{3,}\n/)
  const guion = resto.join('\n').trim()
  if (!guion || guion.length < 2000) throw new Error('El guion salió incompleto.')
  const clave = (cabeza.match(/M[ÚU]SICA:\s*([a-záéíóú]+)/i)?.[1] ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const musica = MUSICAS.includes(clave) ? clave : 'calma'
  const revisar = (cabeza.match(/REVISAR:\s*([\s\S]*)/i)?.[1] ?? '').trim()
  return { guion, revisar, musica }
}

// ───────────────────────── La voz (ElevenLabs) ─────────────────────────

// El guion se corta en piezas: texto (máx. ~2.000 caracteres, entre párrafos) o silencio largo ([silencio N]).
type Pieza = { texto: string } | { silencio: number }
function trozos(guion: string): Pieza[] {
  const salida: Pieza[] = []
  for (const bloque of guion.split(/^\s*\[silencio\s+(\d+)\s*s?\]\s*$/im)) {
    if (/^\d+$/.test(bloque)) {
      salida.push({ silencio: Math.min(30, Math.max(1, Number(bloque))) })
      continue
    }
    const parrafos = bloque.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    let actual = ''
    for (const p of parrafos) {
      if (actual && actual.length + p.length > 2000) {
        salida.push({ texto: actual })
        actual = p
      } else actual = actual ? `${actual}\n\n${p}` : p
    }
    if (actual) salida.push({ texto: actual })
  }
  return salida
}
const textoDe = (p?: Pieza) => (p && 'texto' in p ? p.texto : '')

// Deja solo tramas MP3 completas (quita etiquetas ID3 y trozos cortados), para que al unir no haya clics
const KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
const HZ = [44100, 48000, 32000]
function tramasLimpias(b: Uint8Array): Uint8Array {
  let i = 0
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) i = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9])
  const salida: Uint8Array[] = []
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) { i++; continue }
    const mpeg1 = (b[i + 1] & 0x18) === 0x18
    const capa3 = (b[i + 1] & 0x06) === 0x02
    const kbps = KBPS[b[i + 2] >> 4]
    const hz = HZ[(b[i + 2] >> 2) & 3]
    if (!mpeg1 || !capa3 || !kbps || !hz) { i++; continue }
    const largo = Math.floor((144000 * kbps) / hz) + ((b[i + 2] >> 1) & 1)
    if (i + largo > b.length) break
    salida.push(b.subarray(i, i + largo))
    i += largo
  }
  const total = new Uint8Array(salida.reduce((s, x) => s + x.length, 0))
  let pos = 0
  for (const x of salida) { total.set(x, pos); pos += x.length }
  return total
}
const SILENCIO = tramasLimpias(Uint8Array.from(atob(SILENCIO_1S_B64), (c) => c.charCodeAt(0)))

// Ajustes de la voz. Las muestras del panel (pestaña Voz) prueban otras opciones para elegir la que suena más a Alejandro.
type AjustesVoz = { model_id: string; language_code?: string; voice_settings: Record<string, number | boolean>; voz?: string; texto?: 'chileno' | 'v3'; formato?: string }
// Clon profesional (35 min de sus meditaciones y su VSL), creado el 25-dic. Entrena unas horas.
const VOZ_PRO = 'WqTVUa0RwKkPZFAggnRq'
// Modelo C (Turbo 2.5 con el idioma fijado en español): el que eligió Alejandro el 25-dic, sin el acento argentino.
const C = (stability: number, style: number): AjustesVoz => ({ model_id: 'eleven_turbo_v2_5', language_code: 'es', voice_settings: { stability, similarity_boost: 0.95, style, use_speaker_boost: true, speed: 0.88 } })
const VOZ: AjustesVoz = C(0.45, 0.3)
// Más expresión = menos estabilidad y más estilo
const MUESTRAS: Record<string, AjustesVoz> = {
  c1: C(0.45, 0.3),
  // P3 es la que más suena a Alejandro (ll chilena). Las q buscan mejor calidad de audio.
  p3: { voz: VOZ_PRO, model_id: 'eleven_multilingual_v2', texto: 'chileno', voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: 1 } },
  q1: { voz: VOZ_PRO, model_id: 'eleven_multilingual_v2', texto: 'chileno', voice_settings: { stability: 0.5, similarity_boost: 0.6, style: 0, use_speaker_boost: false, speed: 1 } },
  q2: { voz: VOZ_PRO, model_id: 'eleven_multilingual_v2', texto: 'chileno', formato: 'mp3_44100_192', voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: 1 } },
  q3: { voz: VOZ_PRO, model_id: 'eleven_multilingual_v2', texto: 'chileno', formato: 'mp3_44100_192', voice_settings: { stability: 0.65, similarity_boost: 0.65, style: 0, use_speaker_boost: false, speed: 0.97 } },
}
const TEXTO_MUESTRA = 'Hola. Te voy a invitar a que cierres los ojos, de a poquito. <break time="1s" /> Imagina una estrella que brilla sobre ti, como una llave de luz. <break time="1s" /> Y ahora, desde lo más profundo de tu ser, dile a esa herida: «Ahora te veo, tal cual eres. Ya no te dejaré sola». <break time="2s" /> Siente cómo llega una lluvia suave, y todo se calma. <break time="1s" /> Estás aquí, en la vida. Gracias, gracias, gracias.'

// Chile no tiene «sh» en la ll: escribirla como y evita que el modelo la lea a la argentina
const aYeismo = (t: string) => t.replace(/ll/g, 'y').replace(/Ll/g, 'Y').replace(/LL/g, 'Y')
// v3 no lee etiquetas <break>: usa pausas con puntos suspensivos y una etiqueta de acento
const aV3 = (t: string) => '[Chilean Spanish accent, calm and warm] ' + t.replace(/<break time="[\d.]+s" \/>/g, '...')

async function grabar(texto: string, antes: string, despues: string, { voz: vozElegida, texto: modo, formato, ...ajustes }: AjustesVoz = VOZ): Promise<Uint8Array> {
  const voz = vozElegida ?? Deno.env.get('ELEVENLABS_VOICE_ID')
  if (modo === 'chileno') { texto = aYeismo(texto); antes = aYeismo(antes); despues = aYeismo(despues) }
  if (modo === 'v3') { texto = aV3(aYeismo(texto)); antes = ''; despues = '' }
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=${formato ?? 'mp3_44100_128'}`, {
    method: 'POST',
    headers: { 'xi-api-key': Deno.env.get('ELEVENLABS_API_KEY') ?? '', 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({
      text: texto,
      ...ajustes,
      previous_text: antes.slice(-600) || undefined,
      next_text: despues.slice(0, 600) || undefined,
    }),
  })
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 300)}`)
  return new Uint8Array(await r.arrayBuffer())
}

// ───────────────────────── El motor (un paso cada vez) ─────────────────────────

const carpeta = (f: Fila) => `${f.email}/${f.id}`

function empujar(id: string) {
  EdgeRuntime.waitUntil(
    fetch(URL_PROPIA, {
      method: 'POST',
      headers: { authorization: `Bearer ${SERVICIO}`, 'content-type': 'application/json' },
      body: JSON.stringify({ accion: 'paso', id }),
    }).catch(() => {}),
  )
}

async function paso(id: string) {
  const { data: f0 } = await sb.from('meditaciones').select('*').eq('id', id).maybeSingle()
  const f = f0 as Fila | null
  if (!f || f.estado === 'revision' || (f.estado === 'error' && f.intentos >= 3)) return
  // Reserva el paso: si otro proceso ya lo tomó, este se retira
  const ahora = new Date().toISOString()
  const { data: tomado } = await sb.from('meditaciones').update({ actualizado: ahora }).eq('id', id).eq('actualizado', f.actualizado).select('id')
  if (!tomado?.length) return

  try {
    if (!f.guion) {
      await sb.from('meditaciones').update({ estado: 'guion' }).eq('id', id)
      const { guion, revisar, musica } = await escribirGuion(f.respuestas)
      await sb.from('meditaciones').update({ guion, musica: f.musica ?? musica, estado: 'voz', partes: 0, error: /^s[ií]/i.test(revisar) ? `⚠️ Revisar: ${revisar}` : null, actualizado: new Date().toISOString() }).eq('id', id)
      return empujar(id)
    }
    const lista = trozos(f.guion)
    const nombreParte = (i: number) => `${carpeta(f)}/parte-${String(i).padStart(2, '0')}.mp3`
    // Avanza saltando los silencios (no necesitan voz)
    let i = f.partes
    while (i < lista.length && 'silencio' in lista[i]) i++
    if (i < lista.length) {
      const antes = lista.slice(0, i).map(textoDe).filter(Boolean).pop() ?? ''
      const despues = lista.slice(i + 1).map(textoDe).find(Boolean) ?? ''
      const audio = await grabar(textoDe(lista[i]), antes, despues)
      const { error } = await sb.storage.from('meditaciones').upload(nombreParte(i), audio, { contentType: 'audio/mpeg', upsert: true })
      if (error) throw error
      await sb.from('meditaciones').update({ estado: 'voz', partes: i + 1, actualizado: new Date().toISOString() }).eq('id', id)
      return empujar(id)
    }
    // Une voz y silencios en un solo audio
    const piezas: Uint8Array[] = []
    for (let k = 0; k < lista.length; k++) {
      const pieza = lista[k]
      if ('silencio' in pieza) {
        for (let s = 0; s < pieza.silencio; s++) piezas.push(SILENCIO)
        continue
      }
      const { data, error } = await sb.storage.from('meditaciones').download(nombreParte(k))
      if (error || !data) throw error ?? new Error('falta un trozo')
      piezas.push(tramasLimpias(new Uint8Array(await data.arrayBuffer())))
    }
    const total = new Uint8Array(piezas.reduce((s, p) => s + p.length, 0))
    let pos = 0
    for (const p of piezas) {
      total.set(p, pos)
      pos += p.length
    }
    const ruta = `${carpeta(f)}/meditacion.mp3`
    const { error } = await sb.storage.from('meditaciones').upload(ruta, total, { contentType: 'audio/mpeg', upsert: true })
    if (error) throw error
    await sb.storage.from('meditaciones').remove(lista.map((_, k) => nombreParte(k)))
    const publicar = new Date(Date.parse(f.creado) + H48).toISOString()
    await sb.from('meditaciones').update({ estado: 'revision', audio: ruta, publicar_en: publicar, actualizado: new Date().toISOString() }).eq('id', id)
    await avisarGHL({ evento: 'meditacion_para_revisar', email: f.email, nombre: f.respuestas.nombre, aviso: f.error ?? '', sale_sola: publicar })
    await avisarPush(ADMINS, { titulo: '🎙️ Meditación para revisar', texto: `${f.respuestas.nombre} ya tiene su meditación. ${f.error ? 'Ojo: ' + f.error : 'Escúchala y apruébala.'}`, url: '/admin' })
  } catch (e) {
    console.error('meditacion paso', id, e)
    const intentos = f.intentos + 1
    await sb.from('meditaciones').update({ estado: intentos >= 3 ? 'error' : f.estado, intentos, error: String((e as Error)?.message ?? e).slice(0, 500), actualizado: new Date().toISOString() }).eq('id', id)
    if (intentos < 3) {
      await new Promise((ok) => setTimeout(ok, 5000))
      empujar(id)
    }
  }
}

// El próximo directo: la fecha la ve cualquiera del Esencial; el enlace, solo el trimestral y desde 1 hora antes
async function proximoDirecto(trimestral: boolean) {
  const desde = new Date(Date.now() - 90 * 60e3).toISOString()
  const { data } = await sb.from('directos').select('empieza, enlace').gte('empieza', desde).order('empieza').limit(1).maybeSingle()
  if (!data) return null
  const abierto = trimestral && Date.now() >= Date.parse(data.empieza) - 60 * 60e3
  return { empieza: data.empieza, enlace: abierto ? data.enlace : null }
}

// Si un paso se quedó a medias (más de 3 minutos sin moverse), se reanuda
function reanudarAtascadas(filas: Fila[]) {
  for (const f of filas) {
    const parada = Date.now() - Date.parse(f.actualizado) > 3 * 6e4
    if (parada && ['pendiente', 'guion', 'voz'].includes(f.estado)) empujar(f.id)
  }
}

// ───────────────────────── Quién puede pedir una ─────────────────────────

// Esencial de la persona: si lo tiene, si es trimestral y su periodo pagado actual (una meditación por trimestre)
async function miEsencial(email: string): Promise<{ trimestral: boolean; periodo: string } | null> {
  const { data: a } = await sb.from('accesos').select('estado, hasta, stripe_sub').eq('email', email).eq('plan', 'esencial').maybeSingle()
  if (!a || a.estado === 'revocado' || Date.parse(a.hasta) <= Date.now()) return null
  if (!a.stripe_sub) return { trimestral: true, periodo: `manual:${String(a.hasta).slice(0, 10)}` }
  const sub = await stripe.subscriptions.retrieve(a.stripe_sub)
  const inicio = Math.max(...sub.items.data.map((i) => i.current_period_start ?? 0))
  const trimestral = sub.metadata?.periodo === 'trimestral' || sub.items.data.some((i) => i.price?.recurring?.interval_count === 3)
  return { trimestral, periodo: `${sub.id}:${inicio}` }
}

const visible = (f: Fila) => f.estado === 'revision' && !!f.audio && !!f.publicar_en && Date.parse(f.publicar_en) <= Date.now()
const musicaDe = async (f: Fila) => (await sb.storage.from('musica').createSignedUrl(`final/${f.musica ?? 'calma'}.mp3`, 60 * 60 * 6)).data?.signedUrl ?? null
const enlace = async (ruta: string) => (await sb.storage.from('meditaciones').createSignedUrl(ruta, 60 * 60 * 6)).data?.signedUrl ?? null

const TEXTO_MAX = 1500
const limpio = (v: unknown, max = TEXTO_MAX) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

Deno.serve(async (req) => {
  const origen = req.headers.get('origin')
  const h = cabeceras(origen)
  const responder = (datos: unknown, status = 200) => new Response(JSON.stringify(datos), { status, headers: h })
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h })
  if (req.method !== 'POST') return responder({ error: 'método' }, 405)

  let body: any = {}
  try {
    body = await req.json()
  } catch {
    /* sin cuerpo */
  }
  const accion = String(body.accion ?? '')
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')

  // Cada 10 minutos (pg_cron): avisa a quien ya tiene su meditación lista. Solo manda avisos pendientes.
  if (accion === 'tick') {
    const { data } = await sb.from('meditaciones').select('*').eq('estado', 'revision').is('avisada', null).lte('publicar_en', new Date().toISOString()).limit(50)
    let n = 0
    for (const f of (data ?? []) as Fila[]) {
      if (!visible(f)) continue
      await sb.from('meditaciones').update({ avisada: new Date().toISOString() }).eq('id', f.id)
      n += await avisarPush([f.email], { titulo: `Tu meditación está lista, ${f.respuestas?.nombre ?? ''} 🌙`, texto: 'Ábrela cuando tengas un momento tranquilo. Ponte auriculares.', url: '/esencial' })
      await avisarGHL({ evento: 'meditacion_lista', email: f.email, nombre: f.respuestas?.nombre })
    }
    return responder({ ok: true, avisos: n })
  }

  // Temporal (25-dic): ¿ya terminó de entrenar el clon profesional? Si sí, crea las muestras y avisa a Alejandro.
  if (accion === 'voz-pro') {
    const ya = await sb.storage.from('meditaciones').createSignedUrl('_muestras/voz-q1.mp3', 60)
    if (ya.data?.signedUrl) return responder({ listo: true })
    try {
      await grabar('Hola.', '', '', MUESTRAS.p3)
    } catch {
      return responder({ listo: false })
    }
    for (const [k, aj] of Object.entries(MUESTRAS)) {
      try {
        const audio = await grabar(TEXTO_MUESTRA, '', '', aj)
        await sb.storage.from('meditaciones').upload(`_muestras/voz-${k}.mp3`, tramasLimpias(audio), { contentType: 'audio/mpeg', upsert: true })
      } catch (e) {
        console.error('muestra', k, e)
      }
    }
    await avisarPush(ADMINS, { titulo: '🎙️ Nuevas muestras de tu voz', texto: 'Escucha las versiones de P3 en la pestaña Voz.', url: '/admin' })
    return responder({ listo: true, creadas: true })
  }

  // El motor solo lo llama el propio servidor
  if (accion === 'paso') {
    if (!SERVICIO || token !== SERVICIO) return responder({ error: 'no' }, 401)
    EdgeRuntime.waitUntil(paso(String(body.id ?? '')))
    return responder({ ok: true }, 202)
  }

  const { data: u } = token ? await sb.auth.getUser(token) : { data: { user: null } }
  const email = u.user?.email?.toLowerCase()
  if (!email) return responder({ error: 'Entra con tu correo para continuar.' }, 401)

  try {
    if (accion === 'suscribir') {
      const sub = body.sub ?? {}
      const endpoint = String(sub.endpoint ?? '')
      if (!/^https:\/\//.test(endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) return responder({ error: 'Suscripción no válida.' }, 400)
      await sb.from('avisos_push').upsert({ endpoint, email, p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) })
      return responder({ ok: true })
    }

    if (accion === 'estado') {
      const es = await miEsencial(email)
      const periodo = es?.trimestral ? es.periodo : null
      const { data } = await sb.from('meditaciones').select('*').eq('email', email).order('creado', { ascending: false })
      const filas = (data ?? []) as Fila[]
      reanudarAtascadas(filas)
      const meditaciones = await Promise.all(
        filas.map(async (f) => ({
          id: f.id,
          nombre: f.respuestas?.nombre ?? '',
          creado: f.creado,
          lista: visible(f),
          url: visible(f) && f.audio ? await enlace(f.audio) : null,
          musica: visible(f) ? await musicaDe(f) : null,
        })),
      )
      return responder({
        esencial: !!es,
        trimestral: !!es?.trimestral,
        puedePedir: !!periodo && !filas.some((f) => f.periodo === periodo),
        meditaciones,
        directo: await proximoDirecto(!!es?.trimestral),
        admin: ADMINS.includes(email),
      })
    }

    if (accion === 'enviar') {
      const es = await miEsencial(email)
      if (!es?.trimestral) return responder({ error: 'La meditación personalizada viene con el Plan Esencial trimestral.' }, 403)
      const periodo = es.periodo
      const r = body.respuestas ?? {}
      const respuestas = {
        nombre: limpio(r.nombre, 60),
        genero: limpio(r.genero, 30),
        vive: limpio(r.vive),
        sanar: limpio(r.sanar),
        sentir: limpio(r.sentir, 200),
        momento: limpio(r.momento, 60),
      }
      if (!respuestas.nombre || !respuestas.vive || !respuestas.sanar || !respuestas.sentir) return responder({ error: 'Faltan respuestas.' }, 400)
      const { data, error } = await sb.from('meditaciones').insert({ email, periodo, respuestas }).select('id').single()
      if (error) {
        if (error.code === '23505') return responder({ error: 'Ya pediste la meditación de este trimestre.' }, 409)
        throw error
      }
      empujar(data.id)
      await avisarGHL({ evento: 'meditacion_pedida', email, nombre: respuestas.nombre })
      await avisarPush([email], { titulo: `Recibimos tu formulario, ${respuestas.nombre} ✨`, texto: 'Tu meditación ya se está creando para ti. Te aviso aquí cuando esté lista.', url: '/esencial' })
      return responder({ ok: true })
    }

    // ── Panel de Alejandro ──
    if (!ADMINS.includes(email)) return responder({ error: 'acción' }, 400)

    if (accion === 'admin') {
      const ahora = new Date().toISOString()
      const [{ data: accesos }, { data: meds }, { data: directos }, { count: avisos }] = await Promise.all([
        sb.from('accesos').select('email, plan, estado, hasta, actualizado').gt('hasta', ahora).neq('estado', 'revocado'),
        sb.from('meditaciones').select('id, estado, aprobada, publicar_en, audio, creado'),
        sb.from('directos').select('empieza, enlace').gte('empieza', new Date(Date.now() - 90 * 6e4).toISOString()).order('empieza').limit(20),
        sb.from('avisos_push').select('endpoint', { count: 'exact', head: true }),
      ])
      const planes: Record<string, number> = {}
      for (const a of accesos ?? []) planes[a.plan] = (planes[a.plan] ?? 0) + 1
      const semana = Date.now() - 7 * 864e5
      const filas = (meds ?? []) as Fila[]
      const musica = await Promise.all(
        MUSICAS.map(async (k) => ({ clave: k, url: (await sb.storage.from('musica').createSignedUrl(`final/${k}.mp3`, 60 * 60 * 6)).data?.signedUrl ?? null })),
      )
      return responder({
        planes,
        nuevos7: (accesos ?? []).filter((a) => Date.parse(a.actualizado) > semana).length,
        meditaciones: {
          porRevisar: filas.filter((f) => f.estado === 'revision' && !f.aprobada && !visible(f)).length,
          creandose: filas.filter((f) => ['pendiente', 'guion', 'voz'].includes(f.estado)).length,
          errores: filas.filter((f) => f.estado === 'error').length,
          entregadas: filas.filter((f) => visible(f)).length,
        },
        directos: directos ?? [],
        avisos: avisos ?? 0,
        musica,
      })
    }

    if (accion === 'muestras-voz') {
      const salida: Record<string, string | null> = {}
      for (const [k, aj] of Object.entries(MUESTRAS)) {
        const ruta = `_muestras/voz-${k}.mp3`
        if (body.crear) {
          try {
            const audio = await grabar(TEXTO_MUESTRA, '', '', aj)
            await sb.storage.from('meditaciones').upload(ruta, tramasLimpias(audio), { contentType: 'audio/mpeg', upsert: true })
          } catch (e) {
            console.error('muestra', k, e) // el clon profesional aún se está entrenando
            await sb.storage.from('meditaciones').remove([ruta])
          }
        }
        salida[k] = (await sb.storage.from('meditaciones').createSignedUrl(ruta, 60 * 60 * 6)).data?.signedUrl ?? null
      }
      return responder({ muestras: salida })
    }

    if (accion === 'persona') {
      const quien = String(body.email ?? '').trim().toLowerCase()
      if (quien.length < 3) return responder({ personas: [] })
      const { data: accesos } = await sb.from('accesos').select('email, plan, estado, hasta').ilike('email', `%${quien}%`).order('email').limit(30)
      const correos = [...new Set((accesos ?? []).map((a) => a.email))]
      const { data: meds } = correos.length ? await sb.from('meditaciones').select('email, estado, creado, publicar_en, aprobada, audio').in('email', correos) : { data: [] }
      const { data: subs } = correos.length ? await sb.from('avisos_push').select('email').in('email', correos) : { data: [] }
      return responder({
        personas: correos.map((c) => ({
          email: c,
          planes: (accesos ?? []).filter((a) => a.email === c).map((a) => ({ plan: a.plan, estado: a.estado, hasta: a.hasta })),
          meditaciones: ((meds ?? []) as Fila[]).filter((m) => m.email === c).map((m) => ({ creado: m.creado, estado: visible(m) ? 'entregada' : m.estado })),
          avisos: (subs ?? []).some((x) => x.email === c),
        })),
      })
    }

    if (accion === 'revisar') {
      const { data } = await sb.from('meditaciones').select('*').order('creado', { ascending: false }).limit(60)
      const filas = (data ?? []) as Fila[]
      reanudarAtascadas(filas)
      return responder({
        meditaciones: await Promise.all(
          filas.map(async (f) => ({
            id: f.id,
            email: f.email,
            respuestas: f.respuestas,
            estado: f.estado,
            guion: f.guion,
            error: f.error,
            aprobada: f.aprobada,
            publicar_en: f.publicar_en,
            visible: visible(f),
            creado: f.creado,
            url: f.audio ? await enlace(f.audio) : null,
            musica: f.musica,
            musicaUrl: await musicaDe(f),
          })),
        ),
      })
    }

    const id = String(body.id ?? '')
    const { data: f0 } = await sb.from('meditaciones').select('*').eq('id', id).maybeSingle()
    const f = f0 as Fila | null
    if (!f) return responder({ error: 'No existe.' }, 404)

    if (accion === 'musica') {
      const clave = String(body.musica ?? '')
      if (!MUSICAS.includes(clave)) return responder({ error: 'Esa música no existe.' }, 400)
      await sb.from('meditaciones').update({ musica: clave }).eq('id', id)
      return responder({ ok: true })
    }

    if (accion === 'aprobar') {
      // Nunca antes de 24 horas desde que la pidió
      const publicar = new Date(Math.max(Date.now(), Date.parse(f.creado) + H24)).toISOString()
      await sb.from('meditaciones').update({ aprobada: new Date().toISOString(), publicar_en: publicar }).eq('id', id)
      await avisarGHL({ evento: 'meditacion_aprobada', email: f.email, nombre: f.respuestas.nombre, sale: publicar })
      return responder({ ok: true, publicar_en: publicar })
    }

    if (accion === 'rehacer' || accion === 'retocar') {
      // rehacer: guion nuevo y voz nueva. retocar: Alejandro corrige el texto y solo se vuelve a grabar la voz.
      const guion = accion === 'retocar' ? String(body.guion ?? '').trim() : null
      if (accion === 'retocar' && (!guion || guion.length < 500)) return responder({ error: 'El texto está vacío.' }, 400)
      const { data: archivos } = await sb.storage.from('meditaciones').list(carpeta(f))
      if (archivos?.length) await sb.storage.from('meditaciones').remove(archivos.map((a) => `${carpeta(f)}/${a.name}`))
      await sb
        .from('meditaciones')
        .update({ guion, estado: guion ? 'voz' : 'pendiente', partes: 0, audio: null, error: null, intentos: 0, aprobada: null, publicar_en: null, actualizado: new Date().toISOString() })
        .eq('id', id)
      empujar(id)
      return responder({ ok: true })
    }

    return responder({ error: 'acción' }, 400)
  } catch (e) {
    console.error('meditacion', accion, e)
    return responder({ error: 'Algo falló. Prueba otra vez en un momento.' }, 500)
  }
})
