import { useEffect, useRef, useState } from 'react'

// Tu voz y la música binaural suenan a la vez, en dos pistas.
// El iPhone no deja cambiar el volumen de una pista desde la web, así que la música
// viene en dos archivos: normal y suave (…-suave.mp3). «Sin música» la apaga.
type Nivel = 'normal' | 'suave' | 'sin'
const ADELANTO = 3 // la música empieza 3 segundos antes que la voz

const suave = (url: string) => url.replace(/\.mp3(\?|$)/, '-suave.mp3$1')
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function ReproductorMeditacion({ voz, musica }: { voz: string; musica: string | null }) {
  const vozRef = useRef<HTMLAudioElement>(null)
  const musRef = useRef<HTMLAudioElement>(null)
  const espera = useRef<number | undefined>(undefined)
  const [sonando, setSonando] = useState(false)
  const [pos, setPos] = useState(0)
  const [dura, setDura] = useState(0)
  const [nivel, setNivel] = useState<Nivel>(() => (localStorage.getItem('taroti.musica') as Nivel) || 'normal')

  const srcMusica = !musica || nivel === 'sin' ? null : nivel === 'suave' ? suave(musica) : musica

  useEffect(() => {
    localStorage.setItem('taroti.musica', nivel)
    const m = musRef.current
    const v = vozRef.current
    if (m) m.volume = 1
    if (!m || !v || !sonando) return
    if (!srcMusica) return m.pause()
    m.currentTime = Math.min(v.currentTime + ADELANTO, 1190)
    m.play().catch(() => {})
  }, [srcMusica]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => window.clearTimeout(espera.current), [])

  const play = () => {
    const v = vozRef.current!
    const m = musRef.current
    setSonando(true)
    if (m && srcMusica) {
      m.currentTime = Math.min(v.currentTime + (v.currentTime === 0 ? 0 : ADELANTO), 1190)
      m.play().catch(() => {})
    }
    if (v.currentTime === 0 && m && srcMusica) espera.current = window.setTimeout(() => v.play().catch(() => {}), ADELANTO * 1000)
    else v.play().catch(() => {})
  }
  const pausa = () => {
    window.clearTimeout(espera.current)
    vozRef.current?.pause()
    musRef.current?.pause()
    setSonando(false)
  }
  const mover = (s: number) => {
    const v = vozRef.current!
    v.currentTime = s
    if (musRef.current && srcMusica) musRef.current.currentTime = Math.min(s + ADELANTO, 1190)
    setPos(s)
  }
  const fin = () => {
    // la música se apaga despacio al terminar tu voz
    const m = musRef.current
    setSonando(false)
    if (!m || m.paused) return
    let paso = 0
    const t = window.setInterval(() => {
      paso++
      m.volume = Math.max(0, 1 - paso / 8) // en el iPhone no cambia, y se corta al final
      if (paso >= 8) {
        window.clearInterval(t)
        m.pause()
      }
    }, 1000)
  }

  return (
    <div className="reproductor stack" style={{ gap: 10 }}>
      <audio ref={vozRef} src={voz} preload="metadata" onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDura(e.currentTarget.duration)} onEnded={fin} onPause={(e) => { if (!e.currentTarget.ended && sonando && e.currentTarget.currentTime > 0) pausa() }} />
      {srcMusica && <audio ref={musRef} src={srcMusica} preload="auto" />}
      <div className="row" style={{ gap: 12, alignItems: 'center' }}>
        <button className="btn" style={{ width: 56, height: 56, borderRadius: 28, padding: 0, fontSize: 22 }} onClick={sonando ? pausa : play} aria-label={sonando ? 'Pausar' : 'Escuchar'}>
          {sonando ? '❚❚' : '▶'}
        </button>
        <div className="stack" style={{ flex: 1, gap: 2 }}>
          <input type="range" min={0} max={dura || 1} step={1} value={pos} onChange={(e) => mover(Number(e.target.value))} style={{ width: '100%' }} aria-label="Avanzar o retroceder" />
          <span className="small muted">{mmss(pos)} / {dura ? mmss(dura) : '—'}</span>
        </div>
      </div>
      {musica && (
        <div className="row" style={{ gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="small">Música:</span>
          {(['normal', 'suave', 'sin'] as Nivel[]).map((n) => (
            <button key={n} type="button" className={'chip' + (nivel === n ? ' on' : '')} onClick={() => setNivel(n)}>
              {n === 'normal' ? 'Normal' : n === 'suave' ? 'Suave' : 'Sin música'}
            </button>
          ))}
        </div>
      )}
      {musica && nivel !== 'sin' && <p className="small muted" style={{ margin: 0 }}>🎧 Ponte auriculares: la música lleva frecuencias binaurales que te ayudan a entrar en profundidad.</p>}
    </div>
  )
}
