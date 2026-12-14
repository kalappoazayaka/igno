import { useEffect, useState } from 'react'
import { LogoMark } from '@/components/brand'

const SESSION_KEY = 'igno_stage_preloaded'

export default function Preloader() {
  const [done, setDone] = useState(() => {
    if (typeof window === 'undefined') return true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true
    try {
      return window.sessionStorage.getItem(SESSION_KEY) === '1'
    } catch {
      return false
    }
  })
  const [fading, setFading] = useState(false)
  const [percent, setPercent] = useState(0)

  useEffect(() => {
    if (done) return

    const duration = 560
    const start = performance.now()
    let raf = 0
    let hideTimer = 0

    const step = (now: number) => {
      const elapsed = now - start
      const progress = Math.min(1, elapsed / duration)
      const eased = 1 - Math.pow(1 - progress, 2.2)
      setPercent(Math.round(eased * 100))

      if (progress < 1) {
        raf = window.requestAnimationFrame(step)
      } else {
        setFading(true)
        try {
          window.sessionStorage.setItem(SESSION_KEY, '1')
        } catch {
          // ignore storage restrictions
        }
        hideTimer = window.setTimeout(() => setDone(true), 420)
      }
    }

    raf = window.requestAnimationFrame(step)
    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(hideTimer)
    }
  }, [done])

  if (done) return null

  return (
    <div className={`stage-preloader${fading ? ' is-fading' : ''}`} aria-hidden="true">
      <div className="stage-preloader-inner">
        <LogoMark className="stage-preloader-mark" />
        <span className="stage-preloader-word">IGNO</span>
        <span className="stage-preloader-pct tabular-nums">{String(percent).padStart(2, '0')}%</span>
      </div>
    </div>
  )
}
