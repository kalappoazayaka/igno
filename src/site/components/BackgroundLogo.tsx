import { useEffect, useRef } from 'react'
import { LogoMark } from '@/components/brand'
import type { StagePhase } from '../webgl/StageEngine'

interface BackgroundLogoProps {
  phase: StagePhase
}

/**
 * Monumental IGNO logo + serif wordmark sitting behind the 3D WebGL stage,
 * replacing the reference page's large background typography statement.
 */
export default function BackgroundLogo({ phase }: BackgroundLogoProps) {
  const layerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let raf = 0
    let targetX = 0
    let targetY = 0
    let currX = 0
    let currY = 0

    const onMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5
      targetX = nx * -26
      targetY = ny * -18
    }

    const animate = () => {
      currX += (targetX - currX) * 0.08
      currY += (targetY - currY) * 0.08
      if (layerRef.current) {
        layerRef.current.style.setProperty('--bg-px', `${currX.toFixed(2)}px`)
        layerRef.current.style.setProperty('--bg-py', `${currY.toFixed(2)}px`)
      }
      raf = window.requestAnimationFrame(animate)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    raf = window.requestAnimationFrame(animate)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.cancelAnimationFrame(raf)
    }
  }, [])

  const recessed = phase === 'entering' || phase === 'detail'

  return (
    <div
      ref={layerRef}
      className={`stage-bg-logo${recessed ? ' is-recessed' : ''}`}
      aria-hidden="true"
    >
      <div className="stage-bg-lockup">
        <LogoMark className="stage-bg-mark" />
        <span className="stage-bg-word">IGNO</span>
      </div>
    </div>
  )
}
