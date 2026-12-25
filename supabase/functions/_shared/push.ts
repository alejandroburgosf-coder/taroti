// Notificaciones de la app (Web Push). Secretos: VAPID_PUBLIC, VAPID_PRIVATE.
// Las suscripciones de cada móvil están en la tabla «avisos_push».
import webpush from 'npm:web-push@3.6.7'
import { sb } from './stripe.ts'

const PUB = Deno.env.get('VAPID_PUBLIC') ?? ''
const PRIV = Deno.env.get('VAPID_PRIVATE') ?? ''
if (PUB && PRIV) webpush.setVapidDetails('mailto:hola@aleburgos.com', PUB, PRIV)

export type Aviso = { titulo: string; texto: string; url?: string }

// Manda el aviso a todos los móviles de esas personas. Devuelve a cuántos llegó.
export async function avisarPush(emails: string[], aviso: Aviso): Promise<number> {
  if (!PUB || !PRIV || !emails.length) return 0
  const { data } = await sb.from('avisos_push').select('endpoint, p256dh, auth').in('email', emails.map((e) => e.toLowerCase()))
  let llegaron = 0
  for (const s of data ?? []) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ titulo: aviso.titulo, texto: aviso.texto, url: aviso.url ?? '/' }),
        { TTL: 60 * 60 * 24 },
      )
      llegaron++
    } catch (e) {
      const codigo = (e as { statusCode?: number }).statusCode
      // El móvil ya no acepta avisos (desinstaló la app o quitó el permiso): se borra
      if (codigo === 404 || codigo === 410) await sb.from('avisos_push').delete().eq('endpoint', s.endpoint)
      else console.error('push', codigo, (e as Error).message)
    }
  }
  return llegaron
}
