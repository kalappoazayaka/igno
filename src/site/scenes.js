/* ==========================================================================
   Intro scroll scenes. One requestAnimationFrame pass per scroll writes
   progress values and state classes; scenes.css draws them with transforms,
   clip-paths and colour mixes only. The logo hero's own story (draw, dive into
   the portal) stays in intro.js.

   - floating buttons    body.chrome-hidden: away from the first scroll in the
                         hero until the ink after it has faded, so the dive
                         into the logo fills the screen; back on focus
   - tick rail           .tick-rail --progress, from the end of the hero
   - picture wall        [data-scene="wall"] --ink (ink to paper), --open
                         (the wall settles to one side), --copy
   - job families        [data-scene="fam"] .is-active on the family in focus;
                         hover or focus picks one too; pressing one opens its
                         sheet of sub-roles (dialog.fam-sheet)
   - sliding sentence    [data-scene="slide"] --x, words rise in (--in)
   - the day             [data-scene="day"] .is-active on a step and its screen
   - stair statement     [data-stair] words and the log rows light up (.is-lit)
   - AI lead chat        [data-scene="lead"] messages arrive (.is-in)
   - difficulty demo     #difficulty buttons (not scroll driven)

   Below 901px the sentence, the stair and the chat are not pinned: they run
   on how far their element has crossed the screen instead.
   ========================================================================== */

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const seg = (p, a, b) => clamp01((p - a) / (b - a))
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = (t) => 1 - Math.pow(1 - t, 3)

/** 0 when a pinned section's top meets the top of the screen, 1 when its pin lets go */
function pinProgress(el) {
  const r = el.getBoundingClientRect()
  return clamp01(-r.top / Math.max(1, r.height - window.innerHeight))
}

/** 0 when an element's top enters at the bottom of the screen, 1 when its bottom leaves at the top */
function passProgress(el) {
  const r = el.getBoundingClientRect()
  const vh = window.innerHeight
  return clamp01((vh - r.top) / (vh + r.height))
}

/** Wraps each word of an element's text in a .w span. A decorative (aria-hidden) child counts as one word. */
function splitWords(root) {
  const words = []
  const walk = (node) => {
    ;[...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        if (child.getAttribute('aria-hidden') === 'true') {
          child.classList.add('w')
          words.push(child)
        } else walk(child)
        return
      }
      if (child.nodeType !== Node.TEXT_NODE || !child.textContent.trim()) return
      const frag = document.createDocumentFragment()
      child.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return
        if (/^\s+$/.test(part)) {
          frag.append(' ')
          return
        }
        const w = document.createElement('span')
        w.className = 'w'
        w.textContent = part
        words.push(w)
        frag.append(w)
      })
      child.replaceWith(frag)
    })
  }
  walk(root)
  return words
}

/** The element whose middle is nearest the middle of the screen */
function nearestMiddle(els) {
  const mid = window.innerHeight / 2
  let best = 0
  let bestD = Infinity
  els.forEach((el, i) => {
    const r = el.getBoundingClientRect()
    const d = Math.abs(r.top + r.height / 2 - mid)
    if (d < bestD) {
      bestD = d
      best = i
    }
  })
  return best
}

/** Marks one of a list as active; returns the setter */
function activeSetter(items) {
  let active = -1
  return (i) => {
    if (i === active) return
    active = i
    items.forEach((el, k) => el.classList.toggle('is-active', k === i))
  }
}

/* The sheets: one dialog per job family, listing its sub-roles */
function initSheets(wide) {
  document.querySelectorAll('.fam-sheet').forEach((sheet) => {
    const subs = [...sheet.querySelectorAll('.sub-item')]
    const setSub = activeSetter(subs)
    setSub(0)
    subs.forEach((li, i) => {
      const link = li.querySelector('.sub-link')
      const pick = () => wide.matches && setSub(i)
      link?.addEventListener('pointerenter', pick)
      link?.addEventListener('focus', pick)
    })
    sheet.querySelector('[data-sheet-close]')?.addEventListener('click', () => sheet.close())
    // Clocking in from the sheet: close it and let the link open the workstation
    sheet.querySelectorAll('a[href^="#workstation"]').forEach((a) => a.addEventListener('click', () => sheet.close()))
    sheet.addEventListener('close', () => {
      setSub(0)
      sheet.querySelector('.sheet-body')?.scrollTo(0, 0)
      sheet.scrollTo(0, 0)
    })
  })
  document.querySelectorAll('[data-open-family]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sheet = document.getElementById(`sheet-${btn.dataset.openFamily}`)
      if (!sheet || sheet.open) return
      sheet.showModal()
      sheet.querySelector('[data-sheet-close]')?.focus()
    })
  })
}

export function initScenes() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const wide = window.matchMedia('(min-width: 901px)')
  const body = document.body
  const hero = document.getElementById('top')
  const rail = document.querySelector('.tick-rail')
  const dock = document.getElementById('dock')

  if (reduce) document.documentElement.classList.add('scenes-static')

  /* ---------- the job families ---------- */
  const fam = document.querySelector('[data-scene="fam"]')
  const famItems = fam ? [...fam.querySelectorAll('.fam-item')] : []
  const setFam = activeSetter(famItems)
  let famHeldAt = null // the scroll position where the reader pointed at a family
  famItems.forEach((li, i) => {
    const link = li.querySelector('.fam-link')
    const pick = () => {
      if (!wide.matches) return
      setFam(i)
      famHeldAt = window.scrollY
    }
    link?.addEventListener('pointerenter', pick)
    link?.addEventListener('focus', pick)
  })
  setFam(0)
  initSheets(wide)

  /* ---------- the sliding sentence ---------- */
  const slide = document.querySelector('[data-scene="slide"]')
  const slideTrack = slide?.querySelector('.slide-track')
  const slideLine = slide?.querySelector('.slide-line')
  const slideWords = slideLine && !reduce ? splitWords(slideLine) : []
  let slideMax = 0
  let slideOffsets = []
  const measureSlide = () => {
    if (!slideTrack) return
    const x = slideTrack.style.getPropertyValue('--x')
    slideTrack.style.setProperty('--x', '0px')
    slideMax = Math.max(0, slideTrack.scrollWidth - window.innerWidth)
    const base = slideTrack.getBoundingClientRect().left
    slideOffsets = slideWords.map((w) => w.getBoundingClientRect().left - base)
    slideTrack.style.setProperty('--x', x || '0px')
  }

  /* ---------- the day ---------- */
  const day = document.querySelector('[data-scene="day"]')
  const dayTrack = day?.querySelector('.day-track')
  const daySteps = dayTrack ? [...day.querySelectorAll('.day-step')] : []
  const dayScreens = day ? [...day.querySelectorAll('[data-day-screen]')] : []
  const setDayStep = activeSetter(daySteps)
  const setDayScreen = activeSetter(dayScreens)
  const setDay = (i) => {
    setDayStep(i)
    setDayScreen(i)
  }

  /* ---------- the picture wall, the stair and its log, the chat ---------- */
  const wall = document.querySelector('[data-scene="wall"]')
  const stairScene = document.querySelector('[data-scene="stair"]')
  const stairText = document.querySelector('[data-stair]')
  const stairWords = stairText ? splitWords(stairText) : []
  const logRows = stairScene ? [...stairScene.querySelectorAll('[data-log]')] : []
  const logBox = stairScene?.querySelector('.log')
  const lead = document.querySelector('[data-scene="lead"]')
  const chat = lead ? [...lead.querySelectorAll('[data-chat]')] : []
  const chatBox = lead?.querySelector('.chat')

  if (reduce) {
    stairWords.forEach((w) => w.classList.add('is-lit'))
    logRows.forEach((r) => r.classList.add('is-lit'))
    chat.forEach((m) => m.classList.add('is-in'))
  }

  const lightUp = (els, share, cls) => {
    const n = Math.round(share * els.length)
    els.forEach((el, i) => el.classList.toggle(cls, i < n))
  }

  let queued = false

  const update = () => {
    queued = false
    const y = window.scrollY
    const vh = window.innerHeight
    const pinned = wide.matches && !reduce

    // Floating buttons: away while the hero dives in and its ink fades
    const heroEnd = hero ? hero.offsetTop + hero.offsetHeight - vh : 0
    body.classList.toggle('chrome-hidden', y > 8 && y < heroEnd + vh * 0.9 && !dock?.matches(':focus-within'))

    // Tick rail, from the end of the hero to the bottom of the page
    if (rail) {
      const max = Math.max(1, document.documentElement.scrollHeight - vh - heroEnd)
      rail.style.setProperty('--progress', clamp01((y - heroEnd) / max).toFixed(4))
      rail.classList.toggle('is-on', y > heroEnd)
    }

    // The families: the scroll picks one, unless the reader pointed at one and has not scrolled since
    if (famItems.length) {
      if (famHeldAt !== null && Math.abs(y - famHeldAt) > 24) famHeldAt = null
      if (famHeldAt === null) {
        if (pinned) setFam(Math.min(famItems.length - 1, Math.floor(pinProgress(fam) * famItems.length)))
        else setFam(nearestMiddle(famItems))
      }
    }

    // The day
    if (daySteps.length) {
      if (pinned) setDay(Math.min(daySteps.length - 1, Math.floor(pinProgress(dayTrack) * daySteps.length)))
      else setDay(nearestMiddle(daySteps))
    }

    if (reduce) return

    // The picture wall: the ink fades to paper, then the wall settles to one side
    if (wall) {
      const p = pinProgress(wall)
      wall.style.setProperty('--ink', (1 - easeInOut(seg(p, 0, 0.28))).toFixed(4))
      wall.style.setProperty('--open', easeInOut(seg(p, 0.2, 0.6)).toFixed(4))
      wall.style.setProperty('--copy', easeOut(seg(p, 0.48, 0.72)).toFixed(4))
    }

    // The sentence slides by; each word rises in as it reaches the screen
    if (slideTrack) {
      const t = pinned ? seg(pinProgress(slide), 0.04, 0.96) : seg(passProgress(slideLine), 0.12, 0.62)
      const x = -slideMax * easeInOut(t)
      slideTrack.style.setProperty('--x', `${x.toFixed(1)}px`)
      const vw = window.innerWidth
      slideWords.forEach((w, i) => {
        const left = (slideOffsets[i] || 0) + x
        w.style.setProperty('--in', easeOut(clamp01((vw - left) / (vw * 0.22))).toFixed(3))
      })
    }

    // The stair statement lights up word by word, the log row by row
    if (stairScene) {
      if (pinned) {
        const p = pinProgress(stairScene)
        lightUp(stairWords, seg(p, 0.05, 0.7), 'is-lit')
        lightUp(logRows, seg(p, 0.12, 0.85), 'is-lit')
      } else {
        lightUp(stairWords, seg(passProgress(stairText), 0.2, 0.55), 'is-lit')
        if (logBox) lightUp(logRows, seg(passProgress(logBox), 0.15, 0.55), 'is-lit')
      }
    }

    // The chat plays as you scroll
    if (chat.length) {
      const share = pinned ? seg(pinProgress(lead), 0.06, 0.8) : chatBox ? seg(passProgress(chatBox), 0.15, 0.55) : 1
      chat.forEach((m, i) => m.classList.toggle('is-in', i < Math.round(share * chat.length)))
    }
  }

  const queue = () => {
    if (queued) return
    queued = true
    requestAnimationFrame(update)
  }
  window.addEventListener('scroll', queue, { passive: true })
  window.addEventListener('resize', () => {
    measureSlide()
    queue()
  })
  dock?.addEventListener('focusin', () => body.classList.remove('chrome-hidden'))
  dock?.addEventListener('focusout', queue)
  measureSlide()
  // The sentence's width changes once the fonts arrive
  document.fonts?.ready.then(() => {
    measureSlide()
    queue()
  })
  update()

  initDifficulty()
}

/* The difficulty demo: three levels and the day's twist, on a sample task */
function initDifficulty() {
  const root = document.getElementById('difficulty')
  if (!root) return
  const card = root.querySelector('.level-card')
  const caption = root.querySelector('[data-caption]')
  const picks = [...root.querySelectorAll('[data-level-pick]')]
  const twistBtn = root.querySelector('[data-twist-toggle]')
  const twist = root.querySelector('[data-twist]')
  const CAPTIONS = {
    easy: '쉬움: 세 단계로 나눠 안내하고, 헷갈리는 보기 하나를 빼요.',
    normal: '보통: 과제 그대로예요. 팀장 팁과 계산기를 쓸 수 있어요.',
    hard: '어려움: 조건이 하나 늘고, 팁과 계산기 없이 풀어요.',
  }
  const setLevel = (level) => {
    card.dataset.level = level
    picks.forEach((b) => {
      const on = b.dataset.levelPick === level
      b.setAttribute('aria-checked', String(on))
      b.tabIndex = on ? 0 : -1
    })
    if (caption) caption.textContent = CAPTIONS[level]
  }
  picks.forEach((b, i) => {
    b.addEventListener('click', () => setLevel(b.dataset.levelPick))
    // Arrow keys move between the three, as in any radio group
    b.addEventListener('keydown', (e) => {
      const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
      if (!dir) return
      e.preventDefault()
      const next = picks[(i + dir + picks.length) % picks.length]
      setLevel(next.dataset.levelPick)
      next.focus()
    })
  })
  setLevel(card.dataset.level || 'normal')

  twistBtn?.addEventListener('click', () => {
    const on = twistBtn.getAttribute('aria-pressed') !== 'true'
    twistBtn.setAttribute('aria-pressed', String(on))
    if (twist) twist.hidden = !on
  })
}
