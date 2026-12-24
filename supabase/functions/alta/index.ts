// Alta en GHL desde el servidor: la app la llama justo después de guardar el perfil.
// Solo envía a quien marcó «Quiero recibir correos». La dirección de GHL (secreto GHL_WEBHOOK)
// nunca va dentro de la app pública.
import { createClient } from 'npm:@supabase/supabase-js@2'

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const cors = {
  'access-control-allow-origin': 'https://taroti.aleburgos.com',
  'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
}
const quitarAcentos = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer /i, '')
  const { data: u } = await sb.auth.getUser(token)
  if (!u?.user?.email) return new Response('no', { status: 401, headers: cors })

  const { data: p } = await sb.from('perfiles').select('nombre, intereses, acepta_correos').eq('id', u.user.id).maybeSingle()
  const ghl = Deno.env.get('GHL_WEBHOOK')
  if (!p?.acepta_correos || !ghl) return new Response('ok', { headers: cors })

  const intereses: string[] = (p.intereses ?? []).slice(0, 8).map((i: string) => String(i).slice(0, 40))
  const etiquetas = ['[app-taroti]', ...intereses.map((i) => `[interes-${quitarAcentos(i).toLowerCase().replace(/\s+/g, '-')}]`)]
  try {
    await fetch(ghl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        evento: 'alta',
        email: u.user.email,
        first_name: String(p.nombre ?? '').slice(0, 80),
        intereses: intereses.join(', '),
        etiquetas: etiquetas.join(', '),
        source: 'App Taroti',
      }),
    })
  } catch {
    /* si GHL no responde, la persona entra igual */
  }
  return new Response('ok', { headers: cors })
})
