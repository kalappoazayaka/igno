import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { BookOpen } from 'lucide-react'
import { type GlossaryEntry, splitGlossary } from '@/workstation/data/glossary'

/*
 * Workplace terms, underlined where they appear. Pointing at a term (mouse) or tapping it
 * (touch, or Enter on the keyboard) shows what it means; a tap keeps it open until the next
 * tap, Escape or a tap elsewhere. Terms may sit inside option buttons, so a term never passes
 * its click on to what it sits in.
 */

/** Only one explanation is open at a time. */
let closeOpenTerm: (() => void) | null = null

const POP_WIDTH = 300
const GAP = 8

/**
 * `plain` draws the terms but leaves them inert. Use it wherever the text sits inside a
 * button: a focusable control inside a button is invalid (axe `nested-interactive`), the
 * screen reader flattens the option's name, and the term is unreachable by keyboard
 * anyway. The same terms stay interactive in the brief above and in the task's term list.
 */
export function GlossaryText({ text, plain = false }: { text: string; plain?: boolean }) {
  const pieces = useMemo(() => splitGlossary(text), [text])
  return (
    <>
      {pieces.map((p, i) =>
        typeof p === 'string' ? (
          p
        ) : plain ? (
          <span key={i} className="ws-term ws-term--plain">
            {p.text}
          </span>
        ) : (
          <Term key={i} entry={p.entry}>
            {p.text}
          </Term>
        ),
      )}
    </>
  )
}

export function Term({ entry, children }: { entry: GlossaryEntry; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number; above: boolean } | null>(null)
  const anchorRef = useRef<HTMLSpanElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const leaveTimer = useRef<number | null>(null)
  const popId = useId()

  const close = useCallback(() => {
    setOpen(false)
    setPinned(false)
  }, [])

  const show = useCallback(
    (pin: boolean) => {
      if (closeOpenTerm && closeOpenTerm !== close) closeOpenTerm()
      closeOpenTerm = close
      if (leaveTimer.current) window.clearTimeout(leaveTimer.current)
      setOpen(true)
      if (pin) setPinned(true)
    },
    [close],
  )

  const hideSoon = () => {
    if (pinned) return
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current)
    // A moment to move the pointer onto the explanation itself
    leaveTimer.current = window.setTimeout(() => setOpen(false), 140)
  }

  useEffect(
    () => () => {
      if (leaveTimer.current) window.clearTimeout(leaveTimer.current)
      if (closeOpenTerm === close) closeOpenTerm = null
    },
    [close],
  )

  // Place it under the term (above when there is no room), inside the window
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const a = anchorRef.current?.getBoundingClientRect()
      if (!a) return
      const popH = popRef.current?.offsetHeight ?? 140
      const width = Math.min(POP_WIDTH, window.innerWidth - 16)
      const left = Math.max(8, Math.min(a.left + a.width / 2 - width / 2, window.innerWidth - width - 8))
      const above = a.bottom + GAP + popH > window.innerHeight && a.top - GAP - popH > 0
      setPos({ top: above ? a.top - GAP - popH : a.bottom + GAP, left, above })
    }
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open])

  // A pinned explanation closes on a tap elsewhere or Escape
  useEffect(() => {
    if (!open) return
    const onDown = (e: Event) => {
      const t = e.target as Node
      if (anchorRef.current?.contains(t) || popRef.current?.contains(t)) return
      close()
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        close()
        anchorRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])

  const toggle = (e: MouseEvent | KeyboardEvent) => {
    // Never let the click reach an option button or label the term sits in
    e.preventDefault()
    e.stopPropagation()
    if (open && pinned) close()
    else show(true)
  }

  return (
    <>
      <span
        ref={anchorRef}
        role="button"
        tabIndex={0}
        className="ws-term"
        data-open={open || undefined}
        aria-expanded={open}
        aria-describedby={open ? popId : undefined}
        aria-label={`${entry.term} 용어 설명`}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') toggle(e)
        }}
        onPointerEnter={(e: PointerEvent) => e.pointerType === 'mouse' && show(false)}
        onPointerLeave={(e: PointerEvent) => e.pointerType === 'mouse' && hideSoon()}
        onFocus={() => show(false)}
        onBlur={() => !pinned && setOpen(false)}
      >
        {children}
      </span>
      {open &&
        createPortal(
          <div
            ref={popRef}
            id={popId}
            role="tooltip"
            className="ws-term-pop"
            data-above={pos?.above || undefined}
            style={{
              top: pos?.top ?? -9999,
              left: pos?.left ?? -9999,
              width: Math.min(POP_WIDTH, window.innerWidth - 16),
            }}
            // The portal still bubbles through React to the term's parents
            onClick={(e) => e.stopPropagation()}
            onPointerEnter={() => leaveTimer.current && window.clearTimeout(leaveTimer.current)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && hideSoon()}
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[14px] font-semibold text-[var(--charcoal)]">{entry.term}</span>
              <span className="ws-term-group">{entry.group}</span>
            </div>
            {entry.full && <div className="mt-0.5 text-[12px] text-[var(--muted)]">{entry.full}</div>}
            <p className="mt-2 text-[13px] leading-relaxed text-[var(--graphite)]">{entry.meaning}</p>
            {entry.example && (
              <p className="mt-2 border-l-2 border-[var(--border)] pl-2.5 text-[12px] leading-relaxed text-[var(--muted)]">
                {entry.example}
              </p>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}

/** The terms a task uses, listed with their meanings (folded until asked for). */
export function GlossaryList({ entries }: { entries: GlossaryEntry[] }) {
  const [open, setOpen] = useState(false)
  if (entries.length === 0) return null
  return (
    <div className="mt-6 rounded-[12px] border border-[var(--border)] px-4 py-3.5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 text-[13px] font-medium text-[var(--charcoal)]"
      >
        <span className="inline-flex items-center gap-2">
          <BookOpen className="h-3.5 w-3.5 text-[var(--muted)]" />
          <span>이 과제의 실무 용어 {entries.length}개</span>
        </span>
        <span className="text-[12px] font-normal text-[var(--muted)]">{open ? '접기' : '펼치기'}</span>
      </button>
      {!open && (
        <p className="mt-1.5 text-[12px] text-[var(--muted)]">점선 밑줄이 그어진 말을 누르면 뜻을 볼 수 있어요.</p>
      )}
      {open && (
        <dl className="mt-3 space-y-3 border-t border-[var(--border)] pt-3">
          {entries.map((e) => (
            <div key={e.id}>
              <dt className="text-[13px] font-medium text-[var(--charcoal)]">
                {e.term}
                {e.full && <span className="ml-1.5 text-[12px] font-normal text-[var(--muted)]">{e.full}</span>}
              </dt>
              <dd className="mt-0.5 text-[13px] leading-relaxed text-[var(--graphite)]">{e.meaning}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}
