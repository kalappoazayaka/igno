import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTheme } from '@/theme'
import BackgroundLogo from './components/BackgroundLogo'
import DetailView from './components/DetailView'
import Dock from './components/Dock'
import Preloader from './components/Preloader'
import { SITE_FAMILIES, getFamilyDetails } from './data/families'
import { getFallbackDataUrl } from './webgl/fallbackTextures'
import { StageEngine, type StagePhase } from './webgl/StageEngine'
import WorkstationOverlay from './WorkstationOverlay'
import './site.css'
import './stage.css'

export default function Site() {
  const theme = useTheme()
  const isDark = theme === 'dark'

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<StageEngine | null>(null)

  const [activeIndex, setActiveIndex] = useState(0)
  const [detailIndex, setDetailIndex] = useState(0)
  const [phase, setPhase] = useState<StagePhase>('carousel')
  const [hasInteracted, setHasInteracted] = useState(false)
  const [webglUnsupported, setWebglUnsupported] = useState(false)

  // Mount WebGL stage engine cleanly (StrictMode-safe with full dispose)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const engine = new StageEngine(
      canvas,
      SITE_FAMILIES,
      {
        onActiveChange: (idx) => {
          setActiveIndex(idx)
        },
        onPhaseChange: (nextPhase, idx) => {
          setPhase(nextPhase)
          setDetailIndex(idx)
          if (nextPhase === 'carousel') {
            setActiveIndex(idx)
          }
        },
        onInteract: () => {
          setHasInteracted(true)
        },
        onWebGLUnsupported: () => {
          setWebglUnsupported(true)
        },
      },
      document.documentElement.getAttribute('data-theme') === 'dark',
    )

    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  // Sync theme changes to WebGL uniforms
  useEffect(() => {
    engineRef.current?.setTheme(isDark)
  }, [isDark])

  // Pause 3D rendering while WorkstationOverlay is open or page is backgrounded
  useEffect(() => {
    const intro = document.getElementById('intro-root')
    const syncPaused = () => {
      const overlayOpen =
        Boolean(intro?.hasAttribute('inert')) || window.location.hash.startsWith('#workstation')
      const hidden = document.visibilityState === 'hidden'
      engineRef.current?.setPaused(overlayOpen || hidden)
    }
    syncPaused()
    window.addEventListener('hashchange', syncPaused)
    document.addEventListener('visibilitychange', syncPaused)
    const observer =
      intro && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(syncPaused)
        : null
    if (intro && observer) {
      observer.observe(intro, { attributes: true, attributeFilter: ['inert'] })
    }
    return () => {
      window.removeEventListener('hashchange', syncPaused)
      document.removeEventListener('visibilitychange', syncPaused)
      observer?.disconnect()
    }
  }, [])

  const handleSelectFamily = useCallback((idx: number) => {
    setHasInteracted(true)
    if (engineRef.current && !webglUnsupported) {
      engineRef.current.focusIndex(idx)
    } else {
      setActiveIndex(idx)
    }
  }, [webglUnsupported])

  const handleOpenFamily = useCallback((idx: number) => {
    setHasInteracted(true)
    if (engineRef.current && !webglUnsupported) {
      engineRef.current.enterSection(idx)
    } else {
      setDetailIndex(idx)
      setPhase('detail')
    }
  }, [webglUnsupported])

  const handleBack = useCallback(() => {
    if (engineRef.current && !webglUnsupported) {
      engineRef.current.exitSection()
    } else {
      setPhase('carousel')
    }
  }, [webglUnsupported])

  const handleSwitchDetailFamily = useCallback((nextIndex: number) => {
    setDetailIndex(nextIndex)
    setActiveIndex(nextIndex)
    engineRef.current?.setDetailFamily(nextIndex)
  }, [])

  const handleStep = useCallback((delta: number) => {
    setHasInteracted(true)
    if (engineRef.current && !webglUnsupported) {
      engineRef.current.step(delta)
    } else {
      setActiveIndex((prev) => (prev + delta + SITE_FAMILIES.length) % SITE_FAMILIES.length)
    }
  }, [webglUnsupported])

  // Keyboard navigation when workstation overlay is closed
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        window.location.hash.startsWith('#workstation') ||
        document.getElementById('intro-root')?.hasAttribute('inert')
      ) {
        return
      }
      if (phase === 'carousel') {
        if (e.key === 'ArrowRight') {
          e.preventDefault()
          handleStep(1)
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault()
          handleStep(-1)
        } else if (e.key === 'Enter' && document.activeElement === document.body) {
          e.preventDefault()
          handleOpenFamily(activeIndex)
        }
      } else if (phase === 'detail' && e.key === 'Escape') {
        e.preventDefault()
        handleBack()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phase, activeIndex, handleStep, handleOpenFamily, handleBack])

  const activeFamily = SITE_FAMILIES[activeIndex] ?? SITE_FAMILIES[0]
  const activeCount = getFamilyDetails(activeFamily.id).subRoles.length
  const showDetail = phase === 'detail' || phase === 'entering' || phase === 'exiting'

  return (
    <>
      <div id="intro-root" className="igno-stage-root" data-phase={phase}>
        <Preloader />

        <BackgroundLogo phase={phase} />

        {!webglUnsupported ? (
          <canvas ref={canvasRef} className="igno-webgl-canvas" aria-hidden="true" />
        ) : (
          phase === 'carousel' && (
            <div className="stage-fallback-cards">
              <button
                type="button"
                className="stage-fallback-card"
                onClick={() => handleOpenFamily(activeIndex)}
                aria-label={`${activeFamily.shortTitle} 세부 직무 보기`}
              >
                <img
                  src={activeFamily.imageUrl}
                  alt={activeFamily.imageAlt}
                  crossOrigin="anonymous"
                  onError={(e) => {
                    e.currentTarget.src = getFallbackDataUrl(activeFamily.id)
                  }}
                />
              </button>
            </div>
          )
        )}

        {/* Active Section Carousel HUD (no top bar) */}
        <div
          className={`stage-hud${phase !== 'carousel' ? ' is-hidden' : ''}`}
          aria-hidden={phase !== 'carousel'}
        >
          <span className={`stage-micro-cue${hasInteracted ? ' is-interacted' : ''}`}>
            Scroll or Drag · Click to Explore
          </span>

          <button
            type="button"
            className="stage-arrow stage-arrow--prev"
            aria-label="이전 직군 섹션"
            onClick={() => handleStep(-1)}
          >
            <ChevronLeft size={20} strokeWidth={1.7} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="stage-arrow stage-arrow--next"
            aria-label="다음 직군 섹션"
            onClick={() => handleStep(1)}
          >
            <ChevronRight size={20} strokeWidth={1.7} aria-hidden="true" />
          </button>

          <button
            type="button"
            data-family={activeFamily.id}
            className="stage-caption-btn"
            onClick={() => handleOpenFamily(activeIndex)}
            aria-label={`${activeFamily.shortTitle} (${activeFamily.koreanTitle}) 세부 직무 들어가기`}
          >
            <span className="stage-caption-kicker">
              <span className="stage-caption-dot" aria-hidden="true" />
              <span className="tabular-nums">{activeFamily.indexLabel} / 04</span>
              <span aria-hidden="true">·</span>
              <span>{activeFamily.fullEnglish}</span>
            </span>
            <h1 className="stage-caption-title">{activeFamily.shortTitle}</h1>
            <span className="stage-caption-sub">
              <span>{activeFamily.koreanTitle} · 세부 직무 {activeCount}개</span>
              <span className="stage-caption-enter" aria-hidden="true">→</span>
            </span>
          </button>
        </div>

        {showDetail && (
          <DetailView
            familyIndex={detailIndex}
            phase={phase}
            onBack={handleBack}
            onSwitchFamily={handleSwitchDetailFamily}
          />
        )}

        <Dock
          families={SITE_FAMILIES}
          activeIndex={phase === 'carousel' ? activeIndex : detailIndex}
          phase={phase}
          onSelectFamily={handleSelectFamily}
          onOpenFamily={handleOpenFamily}
          onBack={handleBack}
        />
      </div>

      <WorkstationOverlay />
    </>
  )
}
