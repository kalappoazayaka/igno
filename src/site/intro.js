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
     5. Interactive Evidence Bars (Section 02)
     -------------------------------------------------------------------------- */
  const validityNotes = [
    '<strong>작업 샘플 평가 (r = 0.54)</strong>: 실제 데이터와 제약 조건으로 일해 보게 하여 직무 성과를 가장 정확히 예측합니다.',
    '<strong>구조화 면접 (r = 0.51)</strong>: 정해진 루브릭으로 예측력을 높이지만 실제 데이터 처리 능력까지 검증하긴 어렵습니다.',
    '<strong>비구조화 면접 (r = 0.38)</strong>: 면접관 주관이 개입하기 쉬워 언변과 실제 업무 역량을 구분하기 어렵습니다.',
    '<strong>교육 연수 · 학력 (r = 0.10)</strong>: 성실함을 가늠할 순 있지만 실무 성과 예측력은 작업 샘플의 5분의 1 수준입니다.',
  ]

  const vRows = document.querySelectorAll('#validityBars .v-row')
  const evidenceCallout = document.getElementById('evidenceCallout')

  vRows.forEach((row) => {
    row.addEventListener('click', () => {
      const idx = Number(row.getAttribute('data-v-idx'))
      vRows.forEach((r) => r.classList.toggle('is-selected', r === row))
      if (evidenceCallout && validityNotes[idx]) {
        evidenceCallout.innerHTML = validityNotes[idx]
      }
    })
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
     Motion: hero load-in, 3D orb stage, staggered groups, count-up numbers
     -------------------------------------------------------------------------- */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const hero = document.getElementById('top')

  if (hero) requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-ready')))

  const heroStage = document.getElementById('heroStage')
  if (hero && heroStage) {
    requestAnimationFrame(() => {
      import('./scene/heroScene')
        .then(({ mountHeroScene }) => {
          const layout = { anchor: '.hero-orb-slot', anchorAt: [0.5, 0.5], fitAnchor: true }
          if (mountHeroScene(heroStage, hero, layout)) hero.classList.add('has-stage')
        })
        .catch(() => {})
    })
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
      el.querySelectorAll('[data-count]').forEach((n) => {
        n.textContent = (0).toFixed(Number(n.dataset.decimals || 0))
      })
      motionObserver.observe(el)
    })
  } else {
    motionEls.forEach((el) => el.classList.add('is-visible'))
  }

  /* --------------------------------------------------------------------------
     Light and tilt: glass panels catch a highlight where the pointer is and
     turn a few degrees toward it. Only visible panels are measured.
     -------------------------------------------------------------------------- */
  const litEls = [...document.querySelectorAll('[data-lit], [data-tilt], [data-spot]')]
  const canHover = window.matchMedia('(hover: hover)').matches
  if (litEls.length && canHover && !reduceMotion && 'IntersectionObserver' in window) {
    const onScreen = new Set()
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) onScreen.add(entry.target)
        else {
          onScreen.delete(entry.target)
          entry.target.style.setProperty('--lit', '0')
          entry.target.style.setProperty('--rx', '0deg')
          entry.target.style.setProperty('--ry', '0deg')
        }
      })
    })
    litEls.forEach((el) => watch.observe(el))

    let px = 0
    let py = 0
    let queued = false
    const paint = () => {
      queued = false
      onScreen.forEach((el) => {
        const r = el.getBoundingClientRect()
        const x = px - r.left
        const y = py - r.top
        const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height
        const dx = Math.max(-x, 0, x - r.width)
        const dy = Math.max(-y, 0, y - r.height)
        const near = Math.max(0, 1 - Math.hypot(dx, dy) / 160)
        if (el.hasAttribute('data-lit')) {
          el.style.setProperty('--lx', `${x.toFixed(0)}px`)
          el.style.setProperty('--ly', `${y.toFixed(0)}px`)
          el.style.setProperty('--lit', near.toFixed(2))
        }
        if (el.hasAttribute('data-spot')) {
          el.style.setProperty('--sx', `${x.toFixed(0)}px`)
          el.style.setProperty('--sy', `${y.toFixed(0)}px`)
        }
        if (el.hasAttribute('data-tilt')) {
          const strength = Number(el.dataset.tilt || 6)
          el.style.setProperty('--ry', inside ? `${((x / r.width - 0.5) * strength).toFixed(2)}deg` : '0deg')
          el.style.setProperty('--rx', inside ? `${((0.5 - y / r.height) * strength * 0.7).toFixed(2)}deg` : '0deg')
        }
      })
    }
    window.addEventListener(
      'pointermove',
      (e) => {
        px = e.clientX
        py = e.clientY
        if (!queued) {
          queued = true
          requestAnimationFrame(paint)
        }
      },
      { passive: true },
    )
  } else {
    litEls.forEach((el) => el.style.setProperty('--lit', '0.6'))
  }
}
