# Taroti · app web de Tarot Consciente

App instalable (PWA): React + Vite. Solo contenido: sin chat, sin IA y sin que las personas publiquen nada.

- Dirección: https://taroti.aleburgos.com
- Alojamiento: GitHub Pages (gratis). Cada cambio que se sube a la rama `main` se publica solo (GitHub Actions).
- Dominio: en domain.com hay un registro CNAME `taroti` → `alejandroburgosf-coder.github.io`.

## Altas en GHL
Al registrarse, la app envía nombre, correo e intereses al flujo de GHL «App Taroti · Alta»
(disparador Inbound Webhook). Su URL va en `src/config.ts` → `ENLACES.altaWebhook`.
El flujo pone las etiquetas, siempre entre corchetes: `[app-taroti]`, `[interes-amor]`, etc.

## Accesos
La app no mira el plan de nadie: el portal de GHL decide a qué cursos entra cada persona.

## Enlaces
Todos en `src/config.ts` (comunidad, regalo, directo, páginas de pago).

## Comandos
- `npm run dev` — probar en el ordenador
- `npm run build` — preparar
- `git push` — publicar
