import { useEffect, useState } from 'react'
import { GlassSkin, isGlassCard, markGlassHost, type GlassTone } from '@/components/GlassSurface'

type Target = { host: HTMLElement; tone: GlassTone }

/** Data panels, not cards: they keep the CSS frost. */
const PANELS = '.spec-list, .contrast-table, .type-scale, .grid-demo, .voice-row, .component-cell--stack'

/**
 * Liquid Glass on the guidebook's cards: every card-sized `.glass` element in the book gets a
 * glass layer in place, ivory in the light chapters and warm black in the dark ones. Lists,
 * tables and wide panels keep the CSS frost. The cards are static, so they are collected once
 * after the first render. Buttons stay plain CSS.
 */
export default function GuideGlass() {
  const [targets, setTargets] = useState<Target[]>([])

  useEffect(() => {
    const found: Target[] = []
    document.querySelectorAll<HTMLElement>('.book-main .glass').forEach((host) => {
      if (!isGlassCard(host, PANELS)) return
      const tone: GlassTone = host.classList.contains('glass--dark') || host.closest('.chapter--dark') ? 'ink' : 'paper'
      markGlassHost(host)
      found.push({ host, tone })
    })
    setTargets(found)
  }, [])

  return (
    <>
      {targets.map(({ host, tone }, i) => (
        <GlassSkin key={i} host={host} tone={tone} />
      ))}
    </>
  )
}
