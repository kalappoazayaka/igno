/* ==========================================================================
   Intro scroll scenes. One requestAnimationFrame pass per scroll writes
   progress values; scenes.css draws them with transforms, clip-paths and
   colour mixes only. The hero's own logo story stays in intro.js.

   - top bar + dock      body.chrome-hidden: gone from the first scroll in the
                         hero, so the dive into the logo fills the screen;
                         further down they hide while scrolling down and come
                         back on the way up
   - reading progress    .read-progress (shown once the hero is past)
   - ink to paper        [data-scene="manifesto"] --m: the hero's ink fades back
                         to paper while the sentence lights up word by word
   - stacking cards      [data-stack] .stack-card --cover
   - image scale-up      [data-scene="grow"] --g
   ========================================================================== */

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** 0 when a pinned section's top meets the top of the screen, 1 when its pin lets go */
function pinProgress(el) {
  const r = el.getBoundingClientRect()
  return clamp01(-r.top / Math.max(1, r.height - window.innerHeight))
}

/** Splits a paragraph into word spans; screen readers still read the words in order */
function splitWords(el) {
  const text = el.textContent.replace(/\s+/g, ' ').trim()
  el.textContent = ''
  const words = text.split(' ')
  return words.map((word, i) => {
    const w = document.createElement('span')
    w.className = 'w'
    w.textContent = word
    el.append(w)
    if (i < words.length - 1) el.append(' ')
    return w
  })
}

export function initScenes() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const body = document.body
  const hero = document.getElementById('top')
  const menu = document.getElementById('menuOverlay')
  const progress = document.querySelector('.read-progress')
  const manifesto = document.querySelector('[data-scene="manifesto"]')
  const fillEl = manifesto?.querySelector('[data-fill]')
  const words = fillEl ? splitWords(fillEl) : []
  const grow = document.querySelector('[data-scene="grow"]')
  const cards = [...document.querySelectorAll('[data-stack] .stack-card')]

  if (reduce) {
    document.documentElement.classList.add('scenes-static')
    words.forEach((w) => w.classList.add('is-lit'))
  }

  let lastY = window.scrollY
  let queued = false

  const update = () => {
    queued = false
    const y = window.scrollY
    const vh = window.innerHeight
    const dy = y - lastY
    lastY = y

    // Top bar and dock
    const heroEnd = hero ? hero.offsetTop + hero.offsetHeight - vh : 0
    const menuOpen = menu?.classList.contains('open')
    let hidden = body.classList.contains('chrome-hidden')
    if (menuOpen || y < 8) hidden = false
    else if (y < heroEnd + vh * 0.6) hidden = true // the hero and the ink that follows it: full screen
    else if (dy > 4) hidden = true
    else if (dy < -4) hidden = false
    body.classList.toggle('chrome-hidden', hidden)

    // Reading progress, from the end of the hero to the bottom of the page
    if (progress) {
      const max = Math.max(1, document.documentElement.scrollHeight - vh - heroEnd)
      progress.style.setProperty('--progress', clamp01((y - heroEnd) / max).toFixed(4))
      progress.classList.toggle('is-on', y > heroEnd)
    }

    if (reduce) return

    // Ink to paper, then the sentence lights up
    if (manifesto) {
      const p = pinProgress(manifesto)
      manifesto.style.setProperty('--m', easeInOut(clamp01((p - 0.04) / 0.36)).toFixed(4))
      const lit = Math.round(clamp01((p - 0.1) / 0.78) * words.length)
      words.forEach((w, i) => w.classList.toggle('is-lit', i < lit))
    }

    // Stacking cards: the card underneath sinks back as the next one slides over it
    cards.forEach((card, i) => {
      const next = cards[i + 1]
      if (!next) return
      const stickTop = parseFloat(getComputedStyle(next).top) || 0
      const cover = clamp01(1 - (next.getBoundingClientRect().top - stickTop) / Math.max(1, card.offsetHeight))
      card.style.setProperty('--cover', cover.toFixed(4))
    })

    // The picture grows to fill the screen
    if (grow) grow.style.setProperty('--g', easeInOut(clamp01(pinProgress(grow) / 0.8)).toFixed(4))
  }

  const queue = () => {
    if (queued) return
    queued = true
    requestAnimationFrame(update)
  }
  window.addEventListener('scroll', queue, { passive: true })
  window.addEventListener('resize', queue)
  // The menu button lives in the top bar: keep the bar while the menu is open or focused
  menu && new MutationObserver(queue).observe(menu, { attributes: true, attributeFilter: ['class'] })
  document.getElementById('topbar')?.addEventListener('focusin', () => body.classList.remove('chrome-hidden'))
  document.querySelector('.floating-dock')?.addEventListener('focusin', () => body.classList.remove('chrome-hidden'))
  update()
}
