/* ==========================================================================
   IGNO Editorial & Interactive Workstation Script
   ========================================================================== */

/** Wires up the intro page. Call once after its markup is in the DOM. */
export function initIntro() {
  'use strict'

  /* --------------------------------------------------------------------------
     1. Scroll Reveal
     -------------------------------------------------------------------------- */
  const revealEls = document.querySelectorAll('.reveal')
  if ('IntersectionObserver' in window && revealEls.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    revealEls.forEach((el) => observer.observe(el))
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'))
  }

  /* --------------------------------------------------------------------------
     3. Full-Screen Slide-Down Menu Overlay
     -------------------------------------------------------------------------- */
  const menuOverlay = document.getElementById('menuOverlay')
  const menuOpenBtn = document.getElementById('menuOpenBtn')
  const menuCloseBtn = document.getElementById('menuCloseBtn')

  function setMenuOpen(open) {
    if (!menuOverlay || !menuOpenBtn) return
    menuOverlay.classList.toggle('open', open)
    menuOverlay.setAttribute('aria-hidden', String(!open))
    menuOpenBtn.setAttribute('aria-expanded', String(open))
    document.body.style.overflow = open ? 'hidden' : ''
  }

  if (menuOpenBtn) menuOpenBtn.addEventListener('click', () => setMenuOpen(true))
  if (menuCloseBtn) menuCloseBtn.addEventListener('click', () => setMenuOpen(false))
  if (menuOverlay) {
    menuOverlay.querySelectorAll('.menu-link').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false))
    })
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (menuOverlay && menuOverlay.classList.contains('open')) setMenuOpen(false)
    }
  })

  /* --------------------------------------------------------------------------
     6. Working Principles Accordion (Section 04)
     -------------------------------------------------------------------------- */
  const accordionItems = document.querySelectorAll('#principlesAccordion .value-item')
  accordionItems.forEach((item) => {
    const btn = item.querySelector('.value-row')
    const icon = item.querySelector('.value-toggle')
    if (!btn) return
    btn.addEventListener('click', () => {
      const wasActive = item.classList.contains('active')
      accordionItems.forEach((other) => {
        other.classList.remove('active')
        const ob = other.querySelector('.value-row')
        const oi = other.querySelector('.value-toggle')
        if (ob) ob.setAttribute('aria-expanded', 'false')
        if (oi) oi.textContent = '+'
      })
      if (!wasActive) {
        item.classList.add('active')
        btn.setAttribute('aria-expanded', 'true')
        if (icon) icon.textContent = '−'
      }
    })
  })

  /* --------------------------------------------------------------------------
     Motion: hero load-in and logo story, split type, staggered groups, count-up numbers
     -------------------------------------------------------------------------- */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const hero = document.getElementById('top')

  if (hero) requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-ready')))

  // Pinned hero: scroll progress 0 to 1 while the pin holds (--hero-p), and the eased
  // climb into the logo's portal (--z) that the CSS scales the mark and the ink by.
  if (hero && !reduceMotion) {
    let heroQueued = false
    const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)))
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
    const updateHeroProgress = () => {
      heroQueued = false
      const r = hero.getBoundingClientRect()
      const travel = Math.max(1, r.height - window.innerHeight)
      const p = Math.min(1, Math.max(0, -r.top / travel))
      hero.style.setProperty('--hero-p', p.toFixed(4))
      const z = easeInOut(seg(p, 0.16, 0.6))
      hero.style.setProperty('--z', z.toFixed(4))
      // Plain switches as well as the formulas: the ink and the line stay hidden until
      // they are due, even in a browser that cannot work the CSS math out
      hero.classList.toggle('is-zooming', z > 0)
      hero.classList.toggle('is-inked', p > 0.42)
    }
    const queueHeroProgress = () => {
      if (heroQueued) return
      heroQueued = true
      requestAnimationFrame(updateHeroProgress)
    }
    window.addEventListener('scroll', queueHeroProgress, { passive: true })
    window.addEventListener('resize', queueHeroProgress)
    updateHeroProgress()
  }

  /* Typography: [data-split] text is broken into words (.w) and characters (.ch, with
     their index in --ci). Headings rise in character by character when they reach the
     screen; the hero line (data-split="scroll") is driven by --hero-p instead. */
  const splitEls = [...document.querySelectorAll('[data-split]')]
  splitEls.forEach((el) => {
    let ci = 0
    const walk = (node) => {
      ;[...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child)
          return
        }
        if (child.nodeType !== Node.TEXT_NODE || !child.textContent.trim()) return
        const frag = document.createDocumentFragment()
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return
          if (/^\s+$/.test(part)) {
            frag.append(document.createTextNode(' '))
            return
          }
          const word = document.createElement('span')
          word.className = 'w'
          ;[...part].forEach((c) => {
            const ch = document.createElement('span')
            ch.className = 'ch'
            ch.style.setProperty('--ci', String(ci++))
            ch.textContent = c
            word.append(ch)
          })
          frag.append(word)
        })
        child.replaceWith(frag)
      })
    }
    // Headings keep one readable name; the hero line stays plain text for screen readers
    const label = el.dataset.split === 'scroll' ? '' : el.textContent.replace(/\s+/g, ' ').trim()
    walk(el)
    if (label) {
      el.setAttribute('aria-label', label)
      ;[...el.children].forEach((c) => c.setAttribute('aria-hidden', 'true'))
    }
    el.classList.add('is-split')
  })
  const headingSplits = splitEls.filter((el) => el.dataset.split !== 'scroll')
  if ('IntersectionObserver' in window && !reduceMotion) {
    const splitObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-in')
          splitObserver.unobserve(entry.target)
        })
      },
      { threshold: 0.35, rootMargin: '0px 0px -40px 0px' },
    )
    headingSplits.forEach((el) => splitObserver.observe(el))
  } else {
    headingSplits.forEach((el) => el.classList.add('is-in'))
  }

  function countUp(el) {
    const target = Number(el.dataset.count)
    const decimals = Number(el.dataset.decimals || 0)
    if (reduceMotion || !Number.isFinite(target)) return
    const start = performance.now()
    const duration = 1100
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      el.textContent = (target * eased).toFixed(decimals)
      if (t < 1) requestAnimationFrame(step)
      else el.textContent = target.toFixed(decimals)
    }
    requestAnimationFrame(step)
  }

  const motionEls = document.querySelectorAll('[data-stagger], [data-animate]')
  const showMotion = (el) => {
    el.classList.add('is-visible')
    setTimeout(() => el.classList.add('is-settled'), 1400)
    el.querySelectorAll('[data-count]').forEach(countUp)
  }
  if ('IntersectionObserver' in window && !reduceMotion) {
    const motionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          showMotion(entry.target)
          motionObserver.unobserve(entry.target)
        })
      },
      { threshold: 0.2, rootMargin: '0px 0px -60px 0px' },
    )
    motionEls.forEach((el) => {
      motionObserver.observe(el)
    })
  } else {
    motionEls.forEach((el) => el.classList.add('is-visible'))
  }

  initFamilySlider()
  initTopbar(hero)
}

/* Top bar: Seoul's time beside the wordmark, light ink while it sits over the hero's ink
   or the closing footer, and a frosted band once the page scrolls under it. */
function initTopbar(hero) {
  const topbar = document.getElementById('topbar')
  const clock = document.querySelector('[data-seoul-clock]')
  if (clock) {
    const fmt = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false })
    const tick = () => {
      clock.textContent = fmt.format(new Date())
    }
    tick()
    setInterval(tick, 20000)
  }
  if (!topbar) return
  const footer = document.getElementById('contact')
  let queued = false
  const update = () => {
    queued = false
    const y = topbar.offsetHeight / 2
    const overHero = hero && hero.classList.contains('is-inked') && hero.getBoundingClientRect().bottom > y
    const overFooter = footer && footer.getBoundingClientRect().top < y
    const pastHero = !hero || hero.getBoundingClientRect().bottom <= y
    topbar.classList.toggle('is-on-ink', Boolean(overHero || overFooter))
    topbar.classList.toggle('is-over-page', Boolean(pastHero && !overFooter))
  }
  const queue = () => {
    if (queued) return
    queued = true
    requestAnimationFrame(update)
  }
  window.addEventListener('scroll', queue, { passive: true })
  window.addEventListener('resize', queue)
  update()
}

/* Job families in a sideways card slider: arrows, dots for the positions it can rest at,
   the visible range ("1–3 / 4") and arrow keys between cards. */
function initFamilySlider() {
  const slider = document.querySelector('[data-family-slider]')
  if (!slider) return
  const cards = [...slider.children]
  const prev = document.querySelector('[data-family-prev]')
  const next = document.querySelector('[data-family-next]')
  const pos = document.querySelector('[data-family-pos]')
  const dotsBox = document.querySelector('.family-slider-dots')
  const step = () => cards[1].offsetLeft - cards[0].offsetLeft
  const visible = () => Math.max(1, Math.round((slider.clientWidth + 16) / step()))
  const stops = () => cards.length - visible() + 1
  const index = () => Math.round(slider.scrollLeft / step())
  const go = (i) => slider.scrollTo({ left: Math.max(0, Math.min(i, stops() - 1)) * step() })

  const update = () => {
    const i = Math.min(index(), stops() - 1)
    const v = visible()
    if (pos) pos.textContent = v > 1 ? `${i + 1}–${Math.min(i + v, cards.length)}` : String(i + 1)
    if (prev) prev.disabled = i <= 0
    if (next) next.disabled = i >= stops() - 1
    if (dotsBox) {
      if (dotsBox.children.length !== stops()) dotsBox.innerHTML = '<span></span>'.repeat(stops())
      ;[...dotsBox.children].forEach((d, k) => d.classList.toggle('is-active', k === i))
    }
  }

  prev?.addEventListener('click', () => go(index() - 1))
  next?.addEventListener('click', () => go(index() + 1))
  slider.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    go(index() + (e.key === 'ArrowRight' ? 1 : -1))
  })
  let frame = 0
  slider.addEventListener('scroll', () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(update)
  }, { passive: true })
  window.addEventListener('resize', update)
  update()
}
