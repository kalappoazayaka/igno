import { useEffect, useLayoutEffect, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { GlassLayer, type GlassOptics } from '@/components/liquid-glass'
import { useTheme } from '@/theme'

/**
 * IGNO's card glass: the Liquid Glass kit's layer tuned to the brand's paper. Cards hold content,
 * so the glass stays still (`swell={false}`): it never swells under the pointer and never melts
 * into neighbouring glass, which only the kit's buttons do. Buttons stay plain CSS on purpose.
 *
 * - `paper` (default): ivory glass on a light page, warm black on a dark one (src/theme.ts).
 * - `ink`: always warm black, for cards on the dark islands that stay dark in either theme.
 *
 * `GlassSkin` turns an element that is already in the page (the static intro markup) into glass;
 * `GlassPanel` is the same glass as a React element. Without WebGL2 the card keeps its CSS look.
 */
export type GlassTone = 'paper' | 'ink'

// The rim pulls the backdrop in, a light frost over it, no colour split and no rim light: the
// same recipe as the kit's GlassCard, with the tint and lines set from the IGNO palette.
const BASE: GlassOptics = {
  bendMode: 'radial',
  borderWidth: 0.95,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.35,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
}
const PAPER = { tintColor: '#fdfbf7', tint: 0.64, borderColor: '#ffffff', borderAlpha: 0, outlineColor: '#141414', outlineAlpha: 0.06 }
const NIGHT = { tintColor: '#1e1c1a', tint: 0.6, borderColor: '#ffffff', borderAlpha: 0.14, outlineColor: '#000000', outlineAlpha: 0.3 }
const BLUR = 3

// A dark card on a light page (the featured plan) needs a heavier tint than glass on dark paper,
// or the ivory behind it turns it grey and its light text loses contrast.
const INK = { ...NIGHT, tintColor: '#1a1917', tint: 0.88 }

// The kit puts an explicit tint colour ahead of its own dark-page colour, so the glass picks
// its look from the IGNO theme itself: paper glass is ivory by day and warm black at night.
type Look = 'paper' | 'night' | 'ink'
const OPTICS: Record<Look, GlassOptics> = {
  paper: { ...BASE, ...PAPER },
  night: { ...BASE, ...NIGHT },
  ink: { ...BASE, ...INK },
}
const TINT: Record<Look, number> = { paper: PAPER.tint, night: NIGHT.tint, ink: INK.tint }
const SHADOW: Record<GlassTone, string> = {
  paper: '0 18px 40px -24px rgba(72, 52, 28, 0.32), 0 2px 6px -3px rgba(20, 20, 20, 0.08)',
  ink: '0 24px 48px -24px rgba(0, 0, 0, 0.7)',
}

/**
 * Each glass shows a picture of the page behind it, taken when the glass moves or the page
 * scrolls. While the page itself sits still, the kit keeps that picture. A window that opens over
 * the page and closes again (a modal, the menu, the guidebook or workstation overlay), a tab
 * coming back from the background or a resized window can leave it showing what was there a
 * moment ago. Every one of those windows locks the body's scroll when it opens and unlocks it
 * when it closes, so a change to `body.style` (or the others) has every glass take a new
 * picture: once the change has settled, and again after the fade of the window that closed.
 * The kit retakes the picture when a box that holds the glass scrolls, so a `scroll` event on
 * the root element is how to ask.
 */
const RETAKE_AFTER = [120, 700]
let watchers = 0
let unwatch: (() => void) | null = null

function retakeAll() {
  document.documentElement.dispatchEvent(new Event('scroll'))
}

function watchPage() {
  let timers: number[] = []
  const soon = () => {
    timers.forEach(clearTimeout)
    timers = RETAKE_AFTER.map((ms) => window.setTimeout(retakeAll, ms))
  }
  const onVisible = () => document.visibilityState === 'visible' && soon()
  const mo = new MutationObserver(soon)
  mo.observe(document.body, { attributes: true, attributeFilter: ['style'] })
  addEventListener('hashchange', soon)
  addEventListener('pageshow', soon)
  addEventListener('resize', soon)
  document.addEventListener('visibilitychange', onVisible)
  return () => {
    timers.forEach(clearTimeout)
    mo.disconnect()
    removeEventListener('hashchange', soon)
    removeEventListener('pageshow', soon)
    removeEventListener('resize', soon)
    document.removeEventListener('visibilitychange', onVisible)
  }
}

/** One watcher for the whole page, however many cards there are. */
function useRetakeOnWindowChange() {
  useEffect(() => {
    if (watchers++ === 0) unwatch = watchPage()
    return () => {
      if (--watchers === 0) {
        unwatch?.()
        unwatch = null
      }
    }
  }, [])
}

/**
 * The glass and its drop shadow (an outer box-shadow cannot paint inside the host's own box).
 * Put it first inside an element marked `data-glass-host` (GlassPanel does both).
 */
export function CardGlass({ tone = 'paper', live }: { tone?: GlassTone; live?: boolean }) {
  const night = useTheme() === 'dark'
  useRetakeOnWindowChange()
  const look: Look = tone === 'ink' ? 'ink' : night ? 'night' : 'paper'
  return (
    <>
      <GlassLayer material="clear" tint={TINT[look]} blur={BLUR} live={live} swell={false} optics={OPTICS[look]} />
      <span
        aria-hidden
        className="glass-surface-shadow"
        style={{ position: 'absolute', inset: 0, margin: 0, zIndex: -2, borderRadius: 'inherit', pointerEvents: 'none', boxShadow: SHADOW[tone] }}
      />
    </>
  )
}

/**
 * Glass on an element React did not render. Mark the host first (`data-glass-host`, as
 * `markGlassHost` does) so it is positioned before the glass measures it.
 */
export function GlassSkin({ host, tone = 'paper', live }: { host: HTMLElement; tone?: GlassTone; live?: boolean }) {
  useLayoutEffect(() => {
    // The kit wants its canvas as the host's first child; a portal appends, so move it up.
    const canvas = host.querySelector(':scope > canvas[aria-hidden]')
    if (canvas && host.firstChild !== canvas) host.prepend(canvas)
  }, [host])
  return createPortal(<CardGlass tone={tone} live={live} />, host)
}

export function markGlassHost(el: HTMLElement) {
  el.setAttribute('data-glass-host', '')
}

/**
 * Whether a `.glass` element is a card the glass suits. Each glass blits its own picture of the
 * page every frame it draws, so the cost grows with its area: wide panels, tables and lists keep
 * their CSS frost, and so does anything matching `panels`.
 */
export function isGlassCard(el: HTMLElement, panels?: string) {
  if (panels && el.matches(panels)) return false
  return el.offsetWidth <= 720 && el.offsetHeight <= 560
}

type PanelTag = 'div' | 'article' | 'section' | 'aside' | 'li' | 'figure'

export function GlassPanel({
  as: Tag = 'div',
  tone = 'paper',
  live,
  className,
  style,
  children,
  ...rest
}: {
  as?: PanelTag
  tone?: GlassTone
  live?: boolean
  className?: string
  style?: CSSProperties
  children?: ReactNode
} & Omit<HTMLAttributes<HTMLElement>, 'children' | 'className' | 'style'>) {
  return (
    <Tag data-glass-host="" className={className} style={style} {...rest}>
      <CardGlass tone={tone} live={live} />
      {children}
    </Tag>
  )
}
