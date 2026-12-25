import { StrictMode, useEffect, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import './index.css'
import { Nav, Toasts } from './components/Marco'
import { AccesoProvider } from './lib/acceso'
import { EstadoProvider, useEstado } from './lib/estado'
import Bienvenida from './pages/Bienvenida'
import Hoy from './pages/Hoy'
import Meditacion from './pages/Meditacion'
import Arcano from './pages/Arcano'
import Circulo from './pages/Circulo'
import Esencial, { Revisar } from './pages/Esencial'
import { Admin } from './pages/Admin'
import { Aprender, Familia, Meditaciones, Perfil, Planes, Respira } from './pages/Otras'
import { AvisoCookies, Cookies, Creditos, Devoluciones, Privacidad, Terminos } from './pages/Legal'

function ConCuenta({ children }: { children: ReactNode }) {
  const { perfil } = useEstado()
  if (!perfil) return <Navigate to="/bienvenida" replace />
  return <>{children}</>
}

function Rutas() {
  const { perfil } = useEstado()
  const loc = useLocation()
  // Cada pantalla nueva empieza arriba (antes Planes se abría a media página, en el Aquelarre)
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  const sinNav = loc.pathname.startsWith('/admin') || ['/bienvenida', '/respira', '/privacidad', '/terminos', '/devoluciones', '/cookies', '/creditos'].includes(loc.pathname)
  return (
    <>
      <Routes>
        <Route path="/bienvenida" element={perfil ? <Navigate to="/" replace /> : <Bienvenida />} />
        <Route path="/privacidad" element={<Privacidad />} />
        <Route path="/terminos" element={<Terminos />} />
        <Route path="/devoluciones" element={<Devoluciones />} />
        <Route path="/cookies" element={<Cookies />} />
        <Route path="/creditos" element={<Creditos />} />
        <Route path="/" element={<ConCuenta><Hoy /></ConCuenta>} />
        <Route path="/familia" element={<ConCuenta><Familia /></ConCuenta>} />
        <Route path="/aprender" element={<ConCuenta><Aprender /></ConCuenta>} />
        <Route path="/planes" element={<ConCuenta><Planes /></ConCuenta>} />
        <Route path="/perfil" element={<ConCuenta><Perfil /></ConCuenta>} />
        <Route path="/meditaciones" element={<ConCuenta><Meditaciones /></ConCuenta>} />
        <Route path="/meditacion/:id" element={<ConCuenta><Meditacion /></ConCuenta>} />
        <Route path="/circulo" element={<ConCuenta><Circulo /></ConCuenta>} />
        <Route path="/esencial" element={<ConCuenta><Esencial /></ConCuenta>} />
        <Route path="/revisar" element={<ConCuenta><Revisar /></ConCuenta>} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/arcano" element={<ConCuenta><Arcano /></ConCuenta>} />
        <Route path="/respira" element={<ConCuenta><Respira /></ConCuenta>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {perfil && !sinNav && <Nav />}
      <Toasts />
      <AvisoCookies />
    </>
  )
}

// App de administrador: en /admin la página se presenta como otra app («Taroti Admin»),
// con su propio icono, para instalarla aparte en la pantalla de inicio.
if (location.pathname.startsWith('/admin')) {
  const poner = (sel: string, attr: string, valor: string) => document.querySelector(sel)?.setAttribute(attr, valor)
  poner('link[rel="manifest"]', 'href', '/admin.webmanifest')
  poner('link[rel="apple-touch-icon"]', 'href', '/icons/admin-180.png')
  poner('meta[name="apple-mobile-web-app-title"]', 'content', 'Taroti Admin')
  poner('meta[name="theme-color"]', 'content', '#3b2a6b')
  document.title = 'Taroti Admin'
}

// Borra la caché vieja de cartas (antes eran escaneos censurados)
if ('caches' in window) caches.delete('cartas').catch(() => {})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AccesoProvider>
        <EstadoProvider>
          <Rutas />
        </EstadoProvider>
      </AccesoProvider>
    </BrowserRouter>
  </StrictMode>,
)
