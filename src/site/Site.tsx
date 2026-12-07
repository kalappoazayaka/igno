import { memo, useEffect, useRef } from 'react'
import introMarkup from './intro.html?raw'
import { initIntro } from './intro.js'
import GuidebookOverlay from './GuidebookOverlay'
import WorkstationOverlay from './WorkstationOverlay'
import './intro.css'
import './site.css'
import './responsive.css'
import './glass.css'

const initializedRoots = new WeakSet<Element>()

/**
 * The IGNO intro page is the original static markup and script. React only mounts it once
 * and never re-renders it, so the script can own its DOM.
 */
const IntroPage = memo(function IntroPage() {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    // StrictMode replays effects on the same DOM; wiring listeners twice would double every action.
    if (!root || initializedRoots.has(root)) return
    initializedRoots.add(root)
    initIntro()
  }, [])

  return <div id="intro-root" ref={rootRef} dangerouslySetInnerHTML={{ __html: introMarkup }} />
})

export default function Site() {
  return (
    <>
      <IntroPage />
      <GuidebookOverlay />
      <WorkstationOverlay />
    </>
  )
}
