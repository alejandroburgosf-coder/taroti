// Portada ilustrada para cada meditación: cielo suave, sol, colinas y estrellas.
const TONOS: Record<string, [string, string, string]> = {
  Calma: ['#d9f5ea', '#9fe0c8', '#5fbf9f'],
  Intuición: ['#ece8ff', '#c7bdfb', '#8d7ff0'],
  Pareja: ['#ffe6e1', '#ffc2b8', '#f08f80'],
}

export function Portada({ serie, emoji, grande = false }: { serie: string; emoji: string; grande?: boolean }) {
  const [cielo, medio, fondo] = TONOS[serie] ?? TONOS.Intuición
  const id = 'p' + serie.replace(/\W/g, '')
  return (
    <svg viewBox="0 0 320 320" width="100%" role="img" aria-hidden="true" style={{ display: 'block', borderRadius: grande ? 28 : 18 }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor={cielo} />
        </linearGradient>
      </defs>
      <rect width="320" height="320" fill={`url(#${id})`} />
      <circle cx="160" cy="150" r="70" fill="#fff6d6" />
      <circle cx="160" cy="150" r="52" fill="#ffe9a8" />
      {[[50, 60], [262, 48], [282, 120], [36, 130], [210, 30]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 2 ? 3 : 4} fill="#fff" opacity=".9" />
      ))}
      <path d="M0 230 C70 190 130 215 180 225 C230 235 280 205 320 215 L320 320 L0 320 Z" fill={medio} />
      <path d="M0 265 C60 245 120 270 170 262 C230 252 270 240 320 255 L320 320 L0 320 Z" fill={fondo} opacity=".85" />
      <text x="160" y="168" textAnchor="middle" fontSize="54">{emoji}</text>
    </svg>
  )
}
