import { useCallback, useEffect, useRef, useState } from 'react'
import type { SyntheticEvent } from 'react'

const WORKSTATION_HASH = '#workstation'
const GUIDE_HASH = '#design-system'
const VALID_TRACKS = new Set(['uiux', 'brand', 'content', 'sales-b2b', 'sales-retail'])

const extractTrackFromHash = (hash: string = window.location.hash): string | null => {
  if (!hash.startsWith(WORKSTATION_HASH)) return null
  const qIdx = hash.indexOf('?')
  if (qIdx === -1) return null
  const track = new URLSearchParams(hash.slice(qIdx + 1)).get('track')
  return track && VALID_TRACKS.has(track) ? track : null
}

const isWorkstationHash = () => {
  const hash = window.location.hash
  return hash === WORKSTATION_HASH || hash.startsWith(`${WORKSTATION_HASH}?`)
}

/**
 * Full-screen layer that slides the IGNO Designer Mock Workday Simulation over the intro page.
 * Runs inside a same-origin `?workstation` iframe so its Tailwind/workstation styles stay
 * isolated from the intro site's CSS, while preserving localStorage session continuity.
 */
export default function WorkstationOverlay() {
  const [open, setOpen] = useState(isWorkstationHash)
  const [mounted, setMounted] = useState(isWorkstationHash)
  const [selectedTrack, setSelectedTrack] = useState<string | null>(() => extractTrackFromHash())
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const close = useCallback(() => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    setOpen(false)
  }, [])

  useEffect(() => {
    const syncWithHash = () => {
      const next = isWorkstationHash()
      if (next) {
        returnFocusRef.current = document.activeElement as HTMLElement | null
        const nextTrack = extractTrackFromHash()
        if (nextTrack) {
          setSelectedTrack(nextTrack)
          iframeRef.current?.contentWindow?.postMessage(
            { type: 'igno:select-track', trackId: nextTrack },
            window.location.origin,
          )
        }
        setMounted(true)
      }
      setOpen(next)
    }
    window.addEventListener('hashchange', syncWithHash)
    return () => window.removeEventListener('hashchange', syncWithHash)
  }, [])

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      if (event.data?.type === 'igno:close-workstation') {
        close()
      } else if (event.data?.type === 'igno:expand-workstation') {
        // The inline preview asked for the full-screen view; reload the overlay frame
        // so it picks up whatever session the preview saved to localStorage.
        iframeRef.current?.contentWindow?.location.reload()
        window.location.hash = WORKSTATION_HASH
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [close])

  useEffect(() => {
    const intro = document.getElementById('intro-root')
    const anyOverlayOpen = open || window.location.hash === GUIDE_HASH
    intro?.toggleAttribute('inert', anyOverlayOpen)
    document.body.style.overflow = anyOverlayOpen ? 'hidden' : ''

    if (open) {
      closeButtonRef.current?.focus({ preventScroll: true })
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') close()
      }
      document.addEventListener('keydown', onKeyDown)
      return () => document.removeEventListener('keydown', onKeyDown)
    }

    let target = returnFocusRef.current
    if (target?.closest('[aria-hidden="true"]')) target = document.getElementById('menuOpenBtn')
    if (target?.isConnected && target.offsetParent !== null) {
      target.focus({ preventScroll: true })
    } else if (document.activeElement === closeButtonRef.current) {
      closeButtonRef.current?.blur()
    }
    returnFocusRef.current = null
  }, [open, close])

  const handleFrameLoad = (event: SyntheticEvent<HTMLIFrameElement>) => {
    event.currentTarget.contentWindow?.addEventListener('keydown', (keyEvent) => {
      if (keyEvent.key === 'Escape') close()
    })
  }

  return (
    <div
      className={open ? 'gb-overlay is-open' : 'gb-overlay'}
      role="dialog"
      aria-modal="true"
      aria-label="IGNO 디자이너 모의근무 워크스페이스"
      aria-hidden={!open}
    >
      <div className="gb-overlay-bar">
        <span className="gb-overlay-meta">IGNO Workplace / Live Simulation</span>
        <span className="gb-overlay-title">Workstation</span>
        <div className="gb-overlay-actions">
          <a
            href={`${window.location.pathname}?workstation${selectedTrack ? `&track=${encodeURIComponent(selectedTrack)}` : ''}`}
            target="_blank"
            rel="noopener noreferrer"
            className="menu-close gb-overlay-newtab"
          >
            새 탭 ↗
          </a>
          <button ref={closeButtonRef} type="button" className="menu-close gb-overlay-close" onClick={close}>
            CLOSE ×
          </button>
        </div>
      </div>
      <div className="gb-overlay-frame">
        {mounted && (
          <iframe
            ref={iframeRef}
            title="IGNO 모의근무 워크스테이션"
            src={`${window.location.pathname}?workstation${selectedTrack ? `&track=${encodeURIComponent(selectedTrack)}` : ''}`}
            onLoad={handleFrameLoad}
          />
        )}
      </div>
    </div>
  )
}
