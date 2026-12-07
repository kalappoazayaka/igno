/**
 * Pointer light for glass panels (the intro page runs the same logic in intro.js).
 *   [data-lit]   sets --lx/--ly (pointer position in the panel) and --lit (0–1, fades within 160px)
 *   [data-tilt]  sets --rx/--ry; the attribute value is the strength in degrees
 *   [data-spot]  sets --sx/--sy for a section spotlight
 * Only panels on screen are measured, once per frame. Returns a cleanup function.
 *
 * `live` keeps watching the DOM for panels a framework adds later. `lit` and `tilt` are
 * extra selectors whose matches get data-lit / data-tilt (strength `tiltStrength`) set on them,
 * so an app can opt whole component classes in without touching every element.
 */
interface LightFieldOptions {
  live?: boolean
  lit?: string
  tilt?: string
  tiltStrength?: number
}

const BASE = '[data-lit], [data-tilt], [data-spot]'

export function attachLightField(root: ParentNode = document, options: LightFieldOptions = {}): () => void {
  const { live = false, lit, tilt, tiltStrength = 4 } = options
  const canHover = window.matchMedia('(hover: hover)').matches
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const active = canHover && !reduceMotion && 'IntersectionObserver' in window

  const watched = new WeakSet<HTMLElement>()
  const onScreen = new Set<HTMLElement>()
  const watch = active
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const el = entry.target as HTMLElement
          if (entry.isIntersecting) onScreen.add(el)
          else {
            onScreen.delete(el)
            el.style.setProperty('--lit', '0')
            el.style.setProperty('--rx', '0deg')
            el.style.setProperty('--ry', '0deg')
          }
        })
      })
    : null

  const scan = () => {
    if (lit) root.querySelectorAll<HTMLElement>(lit).forEach((el) => el.setAttribute('data-lit', ''))
    if (tilt && active) {
      root.querySelectorAll<HTMLElement>(tilt).forEach((el) => {
        if (!el.hasAttribute('data-tilt')) el.setAttribute('data-tilt', String(tiltStrength))
      })
    }
    root.querySelectorAll<HTMLElement>(BASE).forEach((el) => {
      if (watched.has(el)) return
      watched.add(el)
      if (watch) watch.observe(el)
      else el.style.setProperty('--lit', '0.6')
    })
  }
  scan()

  let mutations: MutationObserver | null = null
  let rescan = 0
  if (live) {
    mutations = new MutationObserver(() => {
      if (!rescan)
        rescan = requestAnimationFrame(() => {
          rescan = 0
          scan()
        })
    })
    mutations.observe(root instanceof Document ? root.body : (root as Node), { childList: true, subtree: true })
  }

  if (!watch) {
    return () => mutations?.disconnect()
  }

  let px = 0
  let py = 0
  let frame = 0
  const paint = () => {
    frame = 0
    onScreen.forEach((el) => {
      if (!el.isConnected) {
        onScreen.delete(el)
        watch.unobserve(el)
        return
      }
      const r = el.getBoundingClientRect()
      const x = px - r.left
      const y = py - r.top
      const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height
      const dx = Math.max(-x, 0, x - r.width)
      const dy = Math.max(-y, 0, y - r.height)
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / 160)
      if (el.hasAttribute('data-lit')) {
        el.style.setProperty('--lx', `${x.toFixed(0)}px`)
        el.style.setProperty('--ly', `${y.toFixed(0)}px`)
        el.style.setProperty('--lit', near.toFixed(2))
      }
      if (el.hasAttribute('data-spot')) {
        el.style.setProperty('--sx', `${x.toFixed(0)}px`)
        el.style.setProperty('--sy', `${y.toFixed(0)}px`)
      }
      if (el.hasAttribute('data-tilt')) {
        const strength = Number(el.dataset.tilt || 6)
        el.style.setProperty('--ry', inside ? `${((x / r.width - 0.5) * strength).toFixed(2)}deg` : '0deg')
        el.style.setProperty('--rx', inside ? `${((0.5 - y / r.height) * strength * 0.7).toFixed(2)}deg` : '0deg')
      }
    })
  }
  const onMove = (e: PointerEvent) => {
    px = e.clientX
    py = e.clientY
    if (!frame) frame = requestAnimationFrame(paint)
  }
  window.addEventListener('pointermove', onMove, { passive: true })

  return () => {
    window.removeEventListener('pointermove', onMove)
    if (frame) cancelAnimationFrame(frame)
    if (rescan) cancelAnimationFrame(rescan)
    mutations?.disconnect()
    watch.disconnect()
  }
}
