import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { createSky } from './sky'

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')

export default function Starfield() {
  const sky = useRef<HTMLCanvasElement>(null)
  const stars = useRef<HTMLCanvasElement>(null)
  const { pathname } = useLocation()
  const workspace = pathname.endsWith('/dashboard') || pathname.endsWith('/alerts')
  const [paused, setPaused] = useState(() => motionPreference.matches || localStorage.getItem('skyPaused') === 'yes')
  const elapsed = useRef(0)

  useEffect(() => {
    const followSystem = () => setPaused(motionPreference.matches || localStorage.getItem('skyPaused') === 'yes')
    motionPreference.addEventListener('change', followSystem)
    return () => motionPreference.removeEventListener('change', followSystem)
  }, [])

  useEffect(() => {
    const base = sky.current!
    const foreground = stars.current!
    let frame = 0
    let previous = 0
    let paint: ReturnType<typeof createSky>

    function resize() {
      paint = createSky(base, foreground, workspace)
      paint(elapsed.current)
    }
    function animate(now: number) {
      if (now - previous >= 32) {
        elapsed.current += Math.min(60, now - previous) / 1000
        previous = now
        paint(elapsed.current)
      }
      frame = requestAnimationFrame(animate)
    }
    function schedule() {
      cancelAnimationFrame(frame)
      if (!paused && !document.hidden) frame = requestAnimationFrame(animate)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(base)
    resize()
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [paused, workspace])

  function toggle() {
    localStorage.setItem('skyPaused', paused ? 'no' : 'yes')
    setPaused(!paused)
  }

  const label = paused ? 'Play background animation' : 'Pause background animation'
  return <>
    <div className={workspace ? 'sky quiet' : 'sky'} aria-hidden="true">
      <canvas ref={sky} />
      <canvas ref={stars} />
    </div>
    <button type="button" className="motion-button" aria-label={label} title={label} onClick={toggle}>
      <span className={paused ? 'play-glyph' : 'pause-glyph'} />
    </button>
  </>
}
