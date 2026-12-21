import { useCallback, useEffect, useRef, useState } from 'react'
import type { SyntheticEvent } from 'react'
import { X } from 'lucide-react'

const WORKSTATION_HASH = '#workstation'
const VALID_TRACKS = new Set([
  'uiux',
  'brand',
  'content',
  'sales-b2b',
  'sales-retail',
  'admin-finance',
  'admin-fpa',
  'admin-hr',
  'admin-ga',
  'mkt-performance',
  'mkt-brand',
  'mkt-crm',
  'mkt-agency',
])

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
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)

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

  // On phones the intro pins the layout viewport to 1280 (index.html) so the
  // desktop layout renders scaled down. The workstation is form work, so while
  // the overlay is open the viewport returns to device width (its own
  // responsive styles take over) and is pinned again on close.
  useEffect(() => {
    if (!document.documentElement.classList.contains('is-pinned-viewport')) return
    document
      .querySelector('meta[name="viewport"]')
      ?.setAttribute(
        'content',
        open ? 'width=device-width, initial-scale=1.0, viewport-fit=cover' : 'width=1280, viewport-fit=cover',
      )
  }, [open])

  // The frame keeps its document once opened, so a half-finished workday survives a close.
  // The cost was that the closed overlay went on painting the workstation — its scene, its
  // React tree — at 60fps for the rest of the visit, which on a phone is the battery.
  // content-visibility skips that rendering without discarding the document, so reopening
  // still lands on the same workday. It waits out the 0.8s slide-out, the way the
  // overlay's own `visibility` transition does.
  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    if (open) {
      frame.style.contentVisibility = ''
      return
    }
    const timer = window.setTimeout(() => {
      frame.style.contentVisibility = 'hidden'
    }, 850)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    const intro = document.getElementById('intro-root')
    intro?.toggleAttribute('inert', open)
    document.body.style.overflow = open ? 'hidden' : ''

    if (open) {
      iframeRef.current?.focus({ preventScroll: true })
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
    } else if (iframeRef.current && document.activeElement === iframeRef.current) {
      iframeRef.current.blur()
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
      aria-label="IGNO 모의근무 워크스테이션"
      aria-hidden={!open}
    >
      <div className="ws-overlay-bar is-dark">
        <span className="ws-overlay-brand">
          <span className="ws-overlay-badge">IGNO</span>
          <span className="ws-overlay-title">모의근무 워크스테이션</span>
        </span>
        <button
          type="button"
          className="ws-overlay-close"
          onClick={close}
          aria-label="워크스테이션 닫고 랜딩 페이지로 돌아가기"
        >
          <span>닫기</span>
          <X size={16} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
      <div className="gb-overlay-frame" ref={frameRef}>
        {mounted && (
          <iframe
            ref={iframeRef}
            /* No tabIndex={-1} here: it took the frame out of the tab order, and with it the
               ten controls inside the workstation — a keyboard visitor could only ever reach
               the close button. The closed overlay is visibility:hidden and the frame is
               content-visibility:hidden, so neither is reachable when it is shut. */
            title="IGNO 모의근무 워크스테이션"
            src={`${window.location.pathname}?workstation${selectedTrack ? `&track=${encodeURIComponent(selectedTrack)}` : ''}`}
            onLoad={handleFrameLoad}
          />
        )}
      </div>
    </div>
  )
}
