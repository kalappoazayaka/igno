import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import ThemeToggle from '@/components/ThemeToggle'
import { GlassSkin, isGlassCard, markGlassHost, type GlassTone } from '@/components/GlassSurface'

/**
 * Liquid Glass on the static intro page, on its cards only (buttons stay plain CSS).
 * - The theme switch goes into the `[data-glass="theme"]` slot in the top bar.
 * - Every card-sized `.glass` element in intro.html gets a glass layer in place (wide panels
 *   keep the CSS frost): ivory on the light page,
 *   warm black on the dark islands (`.glass--dark`, `.is-dark`).
 * - The hero's floating notes become glass cards too.
 * All of it is rendered through portals into the intro's own DOM before `initIntro` wires its
 * listeners, so the nodes the script looks up (heroFeatureLine) already exist.
 */
export interface IntroGlassTargets {
  slots: Map<string, HTMLElement>
  cards: { host: HTMLElement; tone: GlassTone }[]
}

const DARK_ISLAND = '.is-dark, .is-dark-specimen, .video-modal'
/** Wide panels and charts, not cards: they keep the CSS frost. */
const PANELS = '.roadmap-targets, .manifesto-note, .validity-bars'

/** Reads the slots and marks the glass hosts (once, before React portals into them). */
export function collectIntroGlass(root: HTMLElement): IntroGlassTargets {
  const slots = new Map<string, HTMLElement>()
  root.querySelectorAll<HTMLElement>('[data-glass]').forEach((el) => slots.set(el.dataset.glass!, el))

  const cards: IntroGlassTargets['cards'] = []
  root.querySelectorAll<HTMLElement>('.glass').forEach((host) => {
    if (!isGlassCard(host, PANELS)) return
    const tone: GlassTone = host.classList.contains('glass--dark') || host.closest(DARK_ISLAND) ? 'ink' : 'paper'
    markGlassHost(host)
    cards.push({ host, tone })
  })
  root.querySelectorAll<HTMLElement>('.hf-note .hf-chip').forEach((chip) => {
    chip.classList.add('hf-glass')
    markGlassHost(chip)
    cards.push({ host: chip, tone: 'paper' })
  })
  return { slots, cards }
}

export default function IntroGlass({ targets, onMounted }: { targets: IntroGlassTargets; onMounted: () => void }) {
  // Children's effects run after their portals are in the DOM: the intro script can wire up now.
  useEffect(onMounted, [onMounted])
  const theme = targets.slots.get('theme')

  return (
    <>
      {theme && createPortal(<ThemeToggle label="다크" compact />, theme, 'theme')}
      {targets.cards.map(({ host, tone }, i) => (
        <GlassSkin key={i} host={host} tone={tone} />
      ))}
    </>
  )
}
