import { memo, useCallback, useEffect, useRef, useState } from 'react'
import introMarkup from './intro.html?raw'
import { initIntro } from './intro.js'
import GuidebookOverlay from './GuidebookOverlay'
import WorkstationOverlay from './WorkstationOverlay'
import IntroGlass, { collectIntroGlass, type IntroGlassTargets } from './IntroGlass'
import './kit.css'
import './intro.css'
import './site.css'
import './responsive.css'
import './glass.css'
import './dark.css'

const initializedRoots = new WeakSet<Element>()
let introWired = false

/**
 * The IGNO intro page is the original static markup and script. React only mounts it once
 * and never re-renders it, so the script can own its DOM. The Liquid Glass controls are
 * portalled into slots in that markup (IntroGlass) before the script wires its listeners.
 */
const IntroPage = memo(function IntroPage({ onReady }: { onReady: (targets: IntroGlassTargets) => void }) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    // StrictMode replays effects on the same DOM; collecting twice would find the notes gone.
    if (!root || initializedRoots.has(root)) return
    initializedRoots.add(root)
    onReady(collectIntroGlass(root))
  }, [onReady])

  return <div id="intro-root" ref={rootRef} dangerouslySetInnerHTML={{ __html: introMarkup }} />
})

export default function Site() {
  const [targets, setTargets] = useState<IntroGlassTargets | null>(null)
  const wire = useCallback(() => {
    // Wiring listeners twice would double every action.
    if (introWired) return
    introWired = true
    initIntro()
  }, [])

  return (
    <>
      <IntroPage onReady={setTargets} />
      {targets && <IntroGlass targets={targets} onMounted={wire} />}
      <GuidebookOverlay />
      <WorkstationOverlay />
    </>
  )
}
