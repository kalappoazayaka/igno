import { memo, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import introMarkup from './intro.html?raw'
import { initIntro } from './intro.js'
import WorkstationOverlay from '../WorkstationOverlay'
import ThemeToggle from '@/components/ThemeToggle'
import './intro.css'
import './site.css'
import './responsive.css'
import './glass.css'
import './extra.css'
import './dark.css'

const initializedRoots = new WeakSet<Element>()

/**
 * The intro page on phones: the original layout (top bar, numbered sections, the family rows
 * that open a card slider) with the current copy. `src/main.tsx` loads it instead of `../Site`
 * when the screen is 900px wide or less, so its styles never meet the desktop page's.
 */
const IntroPage = memo(function IntroPage({ onReady }: { onReady: (themeSlot: HTMLElement | null) => void }) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    // StrictMode replays effects on the same DOM; wiring listeners twice would double every action.
    if (!root || initializedRoots.has(root)) return
    initializedRoots.add(root)
    initIntro()
    onReady(root.querySelector<HTMLElement>('#themeSlot'))
  }, [onReady])

  return <div id="intro-root" ref={rootRef} dangerouslySetInnerHTML={{ __html: introMarkup }} />
})

export default function MobileSite() {
  const [themeSlot, setThemeSlot] = useState<HTMLElement | null>(null)

  return (
    <>
      <IntroPage onReady={setThemeSlot} />
      {themeSlot && createPortal(<ThemeToggle label="다크" compact />, themeSlot)}
      <WorkstationOverlay />
    </>
  )
}
