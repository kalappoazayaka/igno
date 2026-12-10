import { Children, useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'

interface CardSliderProps {
  /** What the cards are, for screen readers ("디자인 세부 직무"). */
  label: string
  /** The card to bring into view when it changes (the picked track). */
  focusIndex?: number
  /** The row spans the whole page (job families): narrower cards on wide screens. */
  wide?: boolean
  children: ReactNode
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Cards in one row that slide sideways: swipe or scroll on touch and trackpads, arrow buttons and
 * dots everywhere, arrow keys between the cards. The row snaps to a card and lets the next one peek
 * in, so it reads as more to see.
 */
export function CardSlider({ label, focusIndex, wide, children }: CardSliderProps) {
  const items = Children.toArray(children)
  const count = items.length
  const trackRef = useRef<HTMLUListElement>(null)
  /** The scroll positions the row can rest at: each card's start, clamped to the end of the row. */
  const [stops, setStops] = useState<number[]>([0])
  const [activeStop, setActiveStop] = useState(0)
  /** The cards fully in view, as first and last index. */
  const [inView, setInView] = useState<[number, number]>([0, 0])

  const slides = useCallback(() => Array.from(trackRef.current?.children ?? []) as HTMLElement[], [])
  /** Where the row's scroll has to be for this card to sit at its start (the row has side padding). */
  const posOf = useCallback((slide: HTMLElement) => {
    const track = trackRef.current
    return track ? slide.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft || '0') : 0
  }, [])

  // Where the row can rest, where it is now and which cards are in view
  const measure = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const max = Math.max(0, track.scrollWidth - track.clientWidth)
    const at = track.scrollLeft
    const list = slides()
    const next: number[] = []
    for (const slide of list) {
      const left = Math.min(Math.max(0, posOf(slide)), max)
      if (!next.some((stop) => Math.abs(stop - left) < 4)) next.push(left)
    }
    setStops((prev) => (prev.length === next.length && prev.every((v, i) => Math.abs(v - next[i]) < 1) ? prev : next))
    setActiveStop(next.reduce((best, stop, i) => (Math.abs(stop - at) < Math.abs(next[best] - at) ? i : best), 0))
    const shown = list
      .map((slide, i) => ({ i, left: posOf(slide) - at, right: posOf(slide) - at + slide.offsetWidth }))
      .filter((s) => s.left >= -4 && s.right <= track.clientWidth + 4)
      .map((s) => s.i)
    if (shown.length) setInView([shown[0], shown[shown.length - 1]])
  }, [posOf, slides])

  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return
    measure()
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    track.addEventListener('scroll', onScroll, { passive: true })
    const resize = new ResizeObserver(measure)
    resize.observe(track)
    return () => {
      cancelAnimationFrame(frame)
      track.removeEventListener('scroll', onScroll)
      resize.disconnect()
    }
  }, [measure])

  const goTo = useCallback(
    (index: number, smooth = true) => {
      const track = trackRef.current
      const slide = slides()[Math.max(0, Math.min(count - 1, index))]
      if (!track || !slide) return
      track.scrollTo({ left: posOf(slide), behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' })
    },
    [count, posOf, slides],
  )

  const toStop = (index: number) => {
    const left = stops[Math.max(0, Math.min(stops.length - 1, index))]
    trackRef.current?.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  // Bring the picked card into view when it is off to one side
  const firstFocus = useRef(true)
  useEffect(() => {
    if (focusIndex === undefined || focusIndex < 0) return
    const track = trackRef.current
    const slide = slides()[focusIndex]
    if (!track || !slide) return
    const left = posOf(slide)
    const visible = left >= track.scrollLeft - 4 && left + slide.offsetWidth <= track.scrollLeft + track.clientWidth + 4
    if (!visible) goTo(focusIndex, !firstFocus.current)
    firstFocus.current = false
  }, [focusIndex, goTo, posOf, slides])

  // Arrow keys move between the cards' buttons; the row follows the focus
  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    const list = slides()
    const from = list.findIndex((slide) => slide.contains(document.activeElement))
    if (from < 0) return
    const to = from + (event.key === 'ArrowRight' ? 1 : -1)
    if (to < 0 || to >= count) return
    event.preventDefault()
    list[to].querySelector<HTMLElement>('button, a, [tabindex]')?.focus({ preventScroll: true })
    goTo(to)
  }

  const overflowing = stops.length > 1
  const canPrev = activeStop > 0
  const canNext = activeStop < stops.length - 1

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} className="ws-slider" data-wide={wide || undefined}>
      <ul ref={trackRef} className="ws-slider-track" data-count={count} onKeyDown={onKeyDown}>
        {items.map((item, i) => (
          <li key={i} className="ws-slider-item" aria-roledescription="slide" aria-label={`${i + 1} / ${count}`}>
            {item}
          </li>
        ))}
      </ul>

      {overflowing && (
        <div className="relative z-[1] mt-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="ws-slider-dots">
              {stops.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`${i + 1}번째 위치로 넘기기`}
                  aria-current={i === activeStop ? 'true' : undefined}
                  onClick={() => toStop(i)}
                />
              ))}
            </div>
            <span className="text-[12px] tabular-nums text-[var(--stone)]" aria-live="polite">
              {inView[0] === inView[1] ? inView[0] + 1 : `${inView[0] + 1}–${inView[1] + 1}`} / {count}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="ws-slider-arrow"
              onClick={() => toStop(activeStop - 1)}
              disabled={!canPrev}
              aria-label="이전 카드"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="ws-slider-arrow"
              onClick={() => toStop(activeStop + 1)}
              disabled={!canNext}
              aria-label="다음 카드"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
