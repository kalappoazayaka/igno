import { useCallback, useEffect, useRef, useState } from 'react'
import type { SyntheticEvent } from 'react'

/** Links to this hash anywhere on the intro page open the guidebook. */
const GUIDE_HASH = '#design-system'

const isGuideHash = () => window.location.hash === GUIDE_HASH

/**
 * Full-screen layer that slides the design system guidebook over the intro page.
 * The guidebook runs in an iframe (same app, `?guide`) because both pages ship global
 * styles with the same class names (.btn, .chip, .lockup, ...).
 */
export default function GuidebookOverlay() {
  const [open, setOpen] = useState(isGuideHash)
  // Load the guidebook on first open, then keep it mounted so its scroll position survives.
  const [mounted, setMounted] = useState(isGuideHash)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const close = useCallback(() => {
    // Drop the hash without adding a history entry so the same link can open it again.
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    setOpen(false)
  }, [])

  useEffect(() => {
    const syncWithHash = () => {
      const next = isGuideHash()
      if (next) {
        returnFocusRef.current = document.activeElement as HTMLElement | null
        setMounted(true)
      }
      setOpen(next)
    }
    window.addEventListener('hashchange', syncWithHash)
    return () => window.removeEventListener('hashchange', syncWithHash)
  }, [])

  useEffect(() => {
    const intro = document.getElementById('intro-root')
    const anyOverlayOpen = open || window.location.hash === '#workstation'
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
    // Links in the index menu sit in a panel that has slid away; return to its MENU button instead.
    if (target?.closest('[aria-hidden="true"]')) target = document.getElementById('menuOpenBtn')
    if (target?.isConnected && target.offsetParent !== null) {
      target.focus({ preventScroll: true })
    } else if (document.activeElement === closeButtonRef.current) {
      // Nothing to return to: don't leave focus on a control that is sliding out of view.
      closeButtonRef.current?.blur()
    }
    returnFocusRef.current = null
  }, [open, close])

  // Key presses inside the iframe do not reach this document, so listen there too.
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
      aria-label="IGNO 디자인 시스템 가이드북"
      aria-hidden={!open}
    >
      <div className="gb-overlay-bar">
        <span className="gb-overlay-meta">IGNO Design System / Vol. 01</span>
        <span className="gb-overlay-title">Guidebook</span>
        <button ref={closeButtonRef} type="button" className="menu-close gb-overlay-close" onClick={close}>
          CLOSE ×
        </button>
      </div>
      <div className="gb-overlay-frame">
        {mounted && (
          <iframe
            title="IGNO 디자인 시스템 가이드북"
            src={`${window.location.pathname}?guide`}
            onLoad={handleFrameLoad}
          />
        )}
      </div>
    </div>
  )
}
