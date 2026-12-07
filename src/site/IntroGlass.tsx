import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import ThemeToggle from '@/components/ThemeToggle'
import { GlassButton, GlassButtonGroup, GlassButtonGroupItem, GlassCard } from '@/components/liquid-glass'

/**
 * Liquid Glass on the static intro page. The markup (intro.html) leaves `[data-glass]` slots
 * where a control goes, and the hero's floating notes become glass cards. Everything is
 * rendered through portals into the intro's own DOM before `initIntro` wires its listeners,
 * so ids the script looks up (filmPrevBtn, filmNextBtn) already exist.
 */
export interface IntroGlassTargets {
  slots: Map<string, HTMLElement>
  notes: { host: HTMLElement; html: string; className: string; lead: boolean }[]
}

/** Reads the slots and lifts the notes' markup out of the page (once, before React portals into it). */
export function collectIntroGlass(root: HTMLElement): IntroGlassTargets {
  const slots = new Map<string, HTMLElement>()
  root.querySelectorAll<HTMLElement>('[data-glass]').forEach((el) => slots.set(el.dataset.glass!, el))
  const notes: IntroGlassTargets['notes'] = []
  root.querySelectorAll<HTMLElement>('.hf-note').forEach((host) => {
    const chip = host.querySelector<HTMLElement>('.hf-chip')
    if (!chip) return
    notes.push({
      host,
      html: chip.innerHTML,
      className: chip.className,
      lead: host.classList.contains('hf-note--lead'),
    })
    chip.remove()
  })
  return { slots, notes }
}

const toWorkstation = '#workstation'

export default function IntroGlass({ targets, onMounted }: { targets: IntroGlassTargets; onMounted: () => void }) {
  // Children's effects run after their portals are in the DOM: the intro script can wire up now.
  useEffect(onMounted, [onMounted])
  const { slots, notes } = targets
  const at = (name: string, node: React.ReactNode) => {
    const el = slots.get(name)
    return el ? createPortal(node, el, name) : null
  }

  return (
    <>
      {at('theme', <ThemeToggle label="다크" compact />)}

      {at(
        'topbar-cta',
        <GlassButton material="tinted" size="sm" className="glass-ink bg-[var(--charcoal)]" asChild>
          <a href={toWorkstation}>출근해 보기</a>
        </GlassButton>,
      )}

      {at(
        'hero-cta',
        <GlassButton
          material="tinted"
          size="lg"
          className="glass-ink bg-[var(--charcoal)]"
          icon={<ArrowRight aria-hidden="true" />}
          asChild
        >
          <a href={toWorkstation} id="enterHeroBtn">
            가입 없이 출근해 보기
          </a>
        </GlassButton>,
      )}

      {at(
        'demo-cta',
        <GlassButton material="tinted" size="md" className="glass-paper bg-[#fdfbf7]" asChild>
          <a href={toWorkstation}>출근해 보기</a>
        </GlassButton>,
      )}

      {at(
        'footer-cta',
        <GlassButton
          material="tinted"
          size="lg"
          className="glass-paper bg-[#fdfbf7]"
          icon={<ArrowRight aria-hidden="true" />}
          asChild
        >
          <a href={toWorkstation}>가입 없이 출근해 보기</a>
        </GlassButton>,
      )}

      {at(
        'film-nav',
        <GlassButtonGroup aria-label="장면 이동" size="md" className="film-nav">
          <GlassButtonGroupItem id="filmPrevBtn" reveal="이전 장면" className="[--glass-open:1]">
            <ChevronLeft aria-hidden="true" />
          </GlassButtonGroupItem>
          <GlassButtonGroupItem id="filmNextBtn" reveal="다음 장면" className="[--glass-open:1]">
            <ChevronRight aria-hidden="true" />
          </GlassButtonGroupItem>
        </GlassButtonGroup>,
      )}

      {notes.map((note, i) =>
        createPortal(
          <GlassCard
            live={note.lead}
            className={`${note.className} hf-glass ${note.lead ? 'rounded-2xl' : 'rounded-full'}`}
          >
            <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: note.html }} />
          </GlassCard>,
          note.host,
          `note-${i}`,
        ),
      )}
    </>
  )
}
