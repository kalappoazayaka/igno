import { memo, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import introMarkup from './intro.html?raw'
import { initIntro } from './intro.js'
import GuidebookOverlay from './GuidebookOverlay'
import WorkstationOverlay from './WorkstationOverlay'
import ThemeToggle from '@/components/ThemeToggle'
import './intro.css'
import './site.css'
import './responsive.css'
import './glass.css'
import './dark.css'

const initializedRoots = new WeakSet<Element>()

/**
 * The IGNO intro page is the original static markup and script. React only mounts it once
 * and never re-renders it, so the script can own its DOM. The theme switch is portalled into
 * the `#themeSlot` span inside the bottom-right floating dock.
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

  return <div id="intro-root" ref={rootRef} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(introMarkup) }} />
})

export default function Site() {
  const [themeSlot, setThemeSlot] = useState<HTMLElement | null>(null)

  return (
    <>
      <IntroPage onReady={setThemeSlot} />
      {themeSlot && createPortal(<ThemeToggle label="다크" compact />, themeSlot)}
      <GuidebookOverlay />
      <WorkstationOverlay />
    </>
  )
}
