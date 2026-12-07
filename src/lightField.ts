/**
 * Pointer light for glass panels in the guidebook (the intro page runs the same logic in intro.js).
 *   [data-lit]   sets --lx/--ly (pointer position in the panel) and --lit (0–1, fades within 160px)
 *   [data-tilt]  sets --rx/--ry; the attribute value is the strength in degrees
 *   [data-spot]  sets --sx/--sy for a section spotlight
 * Only panels on screen are measured, once per frame. Returns a cleanup function.
 */
export function attachLightField(root: ParentNode = document): () => void {
  const els = [...root.querySelectorAll<HTMLElement>('[data-lit], [data-tilt], [data-spot]')]
  const canHover = window.matchMedia('(hover: hover)').matches
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!els.length || !canHover || reduceMotion || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.style.setProperty('--lit', '0.6'))
    return () => {}
  }

  const onScreen = new Set<HTMLElement>()
  const watch = new IntersectionObserver((entries) => {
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
  els.forEach((el) => watch.observe(el))

  let px = 0
  let py = 0
  let frame = 0
  const paint = () => {
    frame = 0
    onScreen.forEach((el) => {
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
    watch.disconnect()
  }
}
