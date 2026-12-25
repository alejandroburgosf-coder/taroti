import { supabase } from './acceso'

// Clave pública de las notificaciones (la privada vive solo en Supabase)
const VAPID_PUBLIC = 'BM8Uy2qERcJzpyPOz4LawtZGi_emd0eOFyh0PmY7RjPXICT-KVWndEPGpqcmwLIXNiEWKfSZsVvOkY2uQ5YF1ZQ'

const bytes = (b64: string) => {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(s, (c) => c.charCodeAt(0))
}

export const avisosPosibles = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
// En el iPhone solo hay avisos si la app está instalada en la pantalla de inicio
export const esIphoneSinInstalar = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone)

// Pide permiso (solo tras un toque de la persona) y guarda este móvil para recibir avisos.
export async function activarAvisos(): Promise<'si' | 'no' | 'imposible'> {
  if (!avisosPosibles() || !supabase) return 'imposible'
  try {
    const permiso = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
    if (permiso !== 'granted') return 'no'
    const reg = await navigator.serviceWorker.ready
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(VAPID_PUBLIC) }))
    const { error } = await supabase.functions.invoke('meditacion', { body: { accion: 'suscribir', sub: sub.toJSON() } })
    return error ? 'no' : 'si'
  } catch {
    return 'no'
  }
}
