// Meditaciones personalizadas del Plan Esencial.
// Flujo: la persona manda el formulario → Claude escribe el guion → ElevenLabs lo graba con la voz de Alejandro
// → Alejandro la revisa en la app (puede aprobarla, retocar el texto o rehacerla) → la persona la escucha.
// Si Alejandro no la toca, se abre sola a las 48 horas. Nunca antes de 24 horas.
//
// Secretos: ANTHROPIC_API_KEY, ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, ADMIN_EMAILS (correos separados por comas).
// Opcional: ESENCIAL_ZOOM (enlace del directo de los lunes), GHL_WEBHOOK (avisos).
import Anthropic from 'npm:@anthropic-ai/sdk@1.25.0'
import { avisarGHL, sb, stripe } from '../_shared/stripe.ts'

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

const SISTEMA = `Eres Alejandro Burgos, de Tarot Consciente. Escribes el guion de una meditación guiada personalizada que tú mismo vas a leer en voz alta.

Tu estilo: cercano, cálido y sereno. Hablas de tú a la persona, como si la conocieras. Frases cortas, fáciles de decir en voz alta. El Tarot Consciente es evolutivo: las cartas muestran un camino de crecimiento, nunca un destino ni un castigo.

Cómo es la meditación:
- Dura unos 12 minutos leída despacio: entre 1.300 y 1.500 palabras.
- Partes: llegada y respiración; relajación del cuerpo; un viaje interior con un Arcano Mayor del Tarot (el que la persona sienta cercano, o el que mejor acompañe lo que vive); el trabajo con lo que quiere sanar o transformar; una intención clara; regreso suave al presente.
- Di su nombre (tal como pidió que la llames) 4 o 5 veces repartidas, en momentos importantes.
- Respeta cómo pidió que le hables: en femenino, en masculino o sin marcar género. Si pidió sin género, evita los adjetivos con género.
- Usa lo que te contó con delicadeza y en positivo. Sin diagnósticos, sin promesas de curación, sin consejos médicos.
- Marca las pausas con etiquetas exactas como <break time="2.5s" /> (como máximo 3s cada una). Pon pausas después de cada indicación de respiración y entre bloques. Para un silencio más largo, encadena dos etiquetas.
- Escribe solo lo que se va a decir: sin títulos, sin acotaciones, sin emojis, sin listas, sin comillas.
- Evita la fórmula «no es X, sino Y» y no empieces frases con «No». Escribe en afirmativo.

Formato de tu respuesta, exactamente así:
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
    `Carta del Tarot que siente cercana: ${r.carta || 'no lo sabe; elige tú la que mejor la acompañe'}`,
    `Cuándo la escuchará: ${r.momento || 'en cualquier momento'}`,
  ].join('\n')
}

async function escribirGuion(r: Record<string, string>): Promise<{ guion: string; revisar: string }> {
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
  return { guion, revisar: cabeza.replace(/^REVISAR:\s*/i, '').trim() }
}

// ───────────────────────── La voz (ElevenLabs) ─────────────────────────

// Trozos de unos 2.000 caracteres, cortando siempre entre párrafos
function trozos(guion: string): string[] {
  const parrafos = guion.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  const salida: string[] = []
  let actual = ''
  for (const p of parrafos) {
    if (actual && actual.length + p.length > 2000) {
      salida.push(actual)
      actual = p
    } else actual = actual ? `${actual}\n\n${p}` : p
  }
  if (actual) salida.push(actual)
  return salida
}

async function grabar(texto: string, antes: string, despues: string): Promise<Uint8Array> {
  const voz = Deno.env.get('ELEVENLABS_VOICE_ID')
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': Deno.env.get('ELEVENLABS_API_KEY') ?? '', 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({
      text: texto,
      model_id: 'eleven_multilingual_v2',
      previous_text: antes.slice(-600) || undefined,
      next_text: despues.slice(0, 600) || undefined,
      voice_settings: { stability: 0.6, similarity_boost: 0.8, style: 0.1, use_speaker_boost: true, speed: 0.9 },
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
      const { guion, revisar } = await escribirGuion(f.respuestas)
      await sb.from('meditaciones').update({ guion, estado: 'voz', partes: 0, error: /^s[ií]/i.test(revisar) ? `⚠️ Revisar: ${revisar}` : null, actualizado: new Date().toISOString() }).eq('id', id)
      return empujar(id)
    }
    const lista = trozos(f.guion)
    if (f.partes < lista.length) {
      const i = f.partes
      const audio = await grabar(lista[i], lista[i - 1] ?? '', lista[i + 1] ?? '')
      const { error } = await sb.storage.from('meditaciones').upload(`${carpeta(f)}/parte-${String(i).padStart(2, '0')}.mp3`, audio, { contentType: 'audio/mpeg', upsert: true })
      if (error) throw error
      await sb.from('meditaciones').update({ estado: 'voz', partes: i + 1, actualizado: new Date().toISOString() }).eq('id', id)
      return empujar(id)
    }
    // Une los trozos en un solo audio
    const piezas: Uint8Array[] = []
    for (let i = 0; i < lista.length; i++) {
      const { data, error } = await sb.storage.from('meditaciones').download(`${carpeta(f)}/parte-${String(i).padStart(2, '0')}.mp3`)
      if (error || !data) throw error ?? new Error('falta un trozo')
      piezas.push(new Uint8Array(await data.arrayBuffer()))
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
    await sb.storage.from('meditaciones').remove(lista.map((_, i) => `${carpeta(f)}/parte-${String(i).padStart(2, '0')}.mp3`))
    const publicar = new Date(Date.parse(f.creado) + H48).toISOString()
    await sb.from('meditaciones').update({ estado: 'revision', audio: ruta, publicar_en: publicar, actualizado: new Date().toISOString() }).eq('id', id)
    await avisarGHL({ evento: 'meditacion_para_revisar', email: f.email, nombre: f.respuestas.nombre, aviso: f.error ?? '', sale_sola: publicar })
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
        })),
      )
      return responder({
        esencial: !!es,
        trimestral: !!es?.trimestral,
        puedePedir: !!periodo && !filas.some((f) => f.periodo === periodo),
        meditaciones,
        zoom: es?.trimestral ? Deno.env.get('ESENCIAL_ZOOM') ?? null : null,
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
        carta: limpio(r.carta, 60),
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
      return responder({ ok: true })
    }

    // ── Panel de Alejandro ──
    if (!ADMINS.includes(email)) return responder({ error: 'acción' }, 400)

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
          })),
        ),
      })
    }

    const id = String(body.id ?? '')
    const { data: f0 } = await sb.from('meditaciones').select('*').eq('id', id).maybeSingle()
    const f = f0 as Fila | null
    if (!f) return responder({ error: 'No existe.' }, 404)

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
