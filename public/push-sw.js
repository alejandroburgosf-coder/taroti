// Notificaciones de Taroti (lo importa el service worker que genera vite-plugin-pwa)
self.addEventListener('push', (e) => {
  let d = {}
  try {
    d = e.data ? e.data.json() : {}
  } catch {
    d = { texto: e.data ? e.data.text() : '' }
  }
  e.waitUntil(
    self.registration.showNotification(d.titulo || 'Taroti', {
      body: d.texto || '',
      icon: '/icons/taroti-192.png',
      badge: '/icons/taroti-192.png',
      data: { url: d.url || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
      for (const v of ventanas) {
        if ('focus' in v) {
          v.navigate(url)
          return v.focus()
        }
      }
      return self.clients.openWindow(url)
    }),
  )
})
