/* ==========================================================================
   Intro scroll scenes. One requestAnimationFrame pass per scroll writes
   progress values and state classes; scenes.css draws them with transforms,
   clip-paths and colour mixes only. The logo hero's own story (draw, dive into
   the portal) stays in intro.js.

   - top bar             body.chrome-hidden: gone from the first scroll in the
                         hero so the dive into the logo fills the screen;
                         further down it hides while scrolling down and comes
                         back on the way up, on focus or with the menu open
   - tick rail           .tick-rail --progress, from the end of the hero
   - typing word         .type-cycle[data-words] types its words in turn
   - picture wall        [data-scene="wall"] --ink (ink to paper), --open
                         (the wall settles to one side), --copy
   - the jobs            [data-scene="roles"] .is-active on the job in focus
                         and its panel; hover or focus picks one too
   - sliding sentence    [data-scene="slide"] --x, words rise in (--in)
   - the day             [data-scene="day"] .is-active on a step and its screen
   - stair statement     [data-stair] words light up (.is-lit)
   - AI lead chat        [data-scene="lead"] messages arrive (.is-in)
   - difficulty demo     #difficulty buttons (not scroll driven)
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

/** Types each word of data-words in turn, deleting the one before it first */
function typeCycle(el, reduce) {
  const words = (el.dataset.words || '').split('|').filter(Boolean)
  if (words.length < 2 || reduce) return
  let w = 0
  let text = words[0]
  let deleting = true
  const tick = () => {
    if (deleting) {
      text = text.slice(0, -1)
      el.textContent = text
      if (text) return setTimeout(tick, 55)
      deleting = false
      w = (w + 1) % words.length
      return setTimeout(tick, 260)
    }
    const word = words[w]
    text = word.slice(0, text.length + 1)
    el.textContent = text
    if (text !== word) return setTimeout(tick, 95)
    deleting = true
    return setTimeout(tick, 2200)
  }
  el.classList.add('is-typing')
  setTimeout(tick, 2600)
}

export function initScenes() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const wide = window.matchMedia('(min-width: 901px)')
  const body = document.body
  const hero = document.getElementById('top')
  const menu = document.getElementById('menuOverlay')
  const rail = document.querySelector('.tick-rail')

  if (reduce) document.documentElement.classList.add('scenes-static')

  document.querySelectorAll('.type-cycle').forEach((el) => typeCycle(el, reduce))

  /* ---------- the jobs ---------- */
  const roles = document.querySelector('[data-scene="roles"]')
  const roleItems = roles ? [...roles.querySelectorAll('.role-item')] : []
  const rolePanels = roles ? [...roles.querySelectorAll('.role-panel')] : []
  let roleActive = -1
  let roleHeldAt = null // the scroll position where the reader pointed at a job
  const setRole = (i) => {
    if (i === roleActive) return
    roleActive = i
    roleItems.forEach((li, k) => li.classList.toggle('is-active', k === i))
    rolePanels.forEach((panel, k) => {
      const on = k === i
      panel.classList.toggle('is-active', on)
      panel.setAttribute('aria-hidden', String(!on))
    })
  }
  roleItems.forEach((li, i) => {
    const link = li.querySelector('.role-link')
    const pick = () => {
      if (!wide.matches) return
      setRole(i)
      roleHeldAt = window.scrollY
    }
    link?.addEventListener('pointerenter', pick)
    link?.addEventListener('focus', pick)
  })
  setRole(0)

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
  let dayActive = 0
  const setDay = (i) => {
    if (i === dayActive) return
    dayActive = i
    daySteps.forEach((s, k) => s.classList.toggle('is-active', k === i))
    dayScreens.forEach((s, k) => s.classList.toggle('is-active', k === i))
  }

  /* ---------- the picture wall, the stair, the chat ---------- */
  const wall = document.querySelector('[data-scene="wall"]')
  const stairScene = document.querySelector('[data-scene="stair"]')
  const stairText = document.querySelector('[data-stair]')
  const stairWords = stairText ? splitWords(stairText) : []
  const lead = document.querySelector('[data-scene="lead"]')
  const chat = lead ? [...lead.querySelectorAll('[data-chat]')] : []

  if (reduce) {
    stairWords.forEach((w) => w.classList.add('is-lit'))
    chat.forEach((m) => m.classList.add('is-in'))
  }

  /** The element whose middle is nearest the middle of the screen */
  const nearestMiddle = (els) => {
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

  let lastY = window.scrollY
  let queued = false

  const update = () => {
    queued = false
    const y = window.scrollY
    const vh = window.innerHeight
    const dy = y - lastY
    lastY = y
    const pinned = wide.matches && !reduce

    // Top bar
    const heroEnd = hero ? hero.offsetTop + hero.offsetHeight - vh : 0
    const menuOpen = menu?.classList.contains('open')
    let hidden = body.classList.contains('chrome-hidden')
    if (menuOpen || y < 8) hidden = false
    else if (y < heroEnd + vh * 0.9) hidden = true // the hero and the ink after it fill the screen
    else if (dy > 4) hidden = true
    else if (dy < -4) hidden = false
    body.classList.toggle('chrome-hidden', hidden)

    // Tick rail, from the end of the hero to the bottom of the page
    if (rail) {
      const max = Math.max(1, document.documentElement.scrollHeight - vh - heroEnd)
      rail.style.setProperty('--progress', clamp01((y - heroEnd) / max).toFixed(4))
      rail.classList.toggle('is-on', y > heroEnd)
    }

    // The jobs: the scroll picks one, unless the reader pointed at one and has not scrolled since
    if (roleItems.length) {
      if (roleHeldAt !== null && Math.abs(y - roleHeldAt) > 24) roleHeldAt = null
      if (roleHeldAt === null) {
        if (pinned) setRole(Math.min(roleItems.length - 1, Math.floor(pinProgress(roles) * roleItems.length)))
        else setRole(nearestMiddle(roleItems))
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
      const p = pinProgress(slide)
      const x = -slideMax * easeInOut(seg(p, 0.04, 0.96))
      slideTrack.style.setProperty('--x', `${x.toFixed(1)}px`)
      const vw = window.innerWidth
      slideWords.forEach((w, i) => {
        const left = (slideOffsets[i] || 0) + x
        w.style.setProperty('--in', easeOut(clamp01((vw - left) / (vw * 0.22))).toFixed(3))
      })
    }

    // The stair statement lights up word by word
    if (stairScene && stairWords.length) {
      const lit = Math.round(seg(pinProgress(stairScene), 0.05, 0.8) * stairWords.length)
      stairWords.forEach((w, i) => w.classList.toggle('is-lit', i < lit))
    }

    // The chat plays as you scroll
    if (chat.length) {
      const shown = Math.round(seg(pinProgress(lead), 0.06, 0.8) * chat.length)
      chat.forEach((m, i) => m.classList.toggle('is-in', i < shown))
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
  menu && new MutationObserver(queue).observe(menu, { attributes: true, attributeFilter: ['class'] })
  document.getElementById('topbar')?.addEventListener('focusin', () => body.classList.remove('chrome-hidden'))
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
