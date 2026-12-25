import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'taroti.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Taroti · Tarot Consciente',
        short_name: 'Taroti',
        description: 'Tu carta del día, un consejo y una familia que te acompaña.',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fffaf6',
        theme_color: '#fffaf6',
        icons: [
          { src: '/icons/taroti-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/taroti-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/taroti-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        importScripts: ['/push-sw.js'],
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/cartas/'),
            handler: 'CacheFirst',
            options: { cacheName: 'cartas-1909', expiration: { maxEntries: 90, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: { cacheName: 'fuentes', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
})
