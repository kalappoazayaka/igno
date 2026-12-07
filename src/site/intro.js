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
     2. Touch Swipe Helper
     -------------------------------------------------------------------------- */
  /** Horizontal swipe helper that preserves normal vertical scrolling. */
  function attachSwipe(el, onSwipeLeft, onSwipeRight) {
    if (!el) return
    let startX = 0
    let startY = 0
    let tracking = false

    el.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return
        const target = e.target
        if (target && target.closest('input, textarea, select')) return
        startX = e.touches[0].clientX
        startY = e.touches[0].clientY
        tracking = true
      },
      { passive: true },
    )

    el.addEventListener(
      'touchend',
      (e) => {
        if (!tracking || !e.changedTouches.length) return
        tracking = false
        const dx = e.changedTouches[0].clientX - startX
        const dy = e.changedTouches[0].clientY - startY
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.4) return
        if (dx < 0) onSwipeLeft()
        else onSwipeRight()
      },
      { passive: true },
    )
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

  /* --------------------------------------------------------------------------
     4. Manifesto Story Reel Modal
     -------------------------------------------------------------------------- */
  const storyScenes = [
    {
      meta: '장면 01 / 04',
      quote: '새벽 두 시, <em>빈 자소서 커서</em> 앞에서 멈춰 본 적이 있나요.',
      caption:
        "신입 채용 공고마다 '실무 경험자 우대'가 붙는 현실에서 첫 경력은 어디서 쌓아야 할까요. IGNO는 이 질문에서 시작했습니다.",
    },
    {
      meta: '장면 02 / 04',
      quote: '첫 과제는 <em>오전 9시 2분의 메일</em>로 옵니다.',
      caption:
        '정제된 교과서 예제가 아니라 핵심 조건이 빠진 업무 요청서나 오류가 섞인 원본 데이터를 받고, 60분 안에 정리해 제출해야 합니다.',
    },
    {
      meta: '장면 03 / 04',
      quote: '결과물보다 <em>손끝의 판단 순서</em>를 기록합니다.',
      caption: '일하는 중간에 AI 팀장이 기준을 바꾸거나 돌발 요청을 던졌을 때, 근거를 바탕으로 조율하고 수정한 과정이 IGNIUM 인증서에 남습니다.',
    },
    {
      meta: '장면 04 / 04',
      quote: '학생은 무료로 경험하고, <em>대학이 출발선을</em> 열어줍니다.',
      caption: '대학이 연간 계약 1건을 맺으면 학생 수백 명이 첫 출근을 미리 해 볼 수 있습니다.',
    },
  ]

  let filmIdx = 0
  const storyModal = document.getElementById('storyModal')
  const openStoryModalBtn = document.getElementById('openStoryModalBtn')
  const storyCloseBtn = document.getElementById('storyCloseBtn')
  const filmStepMeta = document.getElementById('filmStepMeta')
  const filmQuoteTitle = document.getElementById('filmQuoteTitle')
  const filmCaptionText = document.getElementById('filmCaptionText')
  const filmBars = document.querySelectorAll('#filmBars .film-bar')
  const filmPrevBtn = document.getElementById('filmPrevBtn')
  const filmNextBtn = document.getElementById('filmNextBtn')

  function renderFilmScene(index) {
    filmIdx = (index + storyScenes.length) % storyScenes.length
    const s = storyScenes[filmIdx]
    if (filmStepMeta) filmStepMeta.textContent = s.meta
    if (filmQuoteTitle) filmQuoteTitle.innerHTML = s.quote
    if (filmCaptionText) filmCaptionText.textContent = s.caption
    filmBars.forEach((b, i) => b.classList.toggle('is-active', i === filmIdx))
  }

  function setStoryModalOpen(open, sceneIndex = 0) {
    if (!storyModal) return
    storyModal.classList.toggle('open', open)
    storyModal.setAttribute('aria-hidden', String(!open))
    document.body.style.overflow = open ? 'hidden' : ''
    if (open) renderFilmScene(sceneIndex)
  }

  if (openStoryModalBtn) openStoryModalBtn.addEventListener('click', () => setStoryModalOpen(true))
  document.querySelectorAll('[data-scene]').forEach((btn) => {
    btn.addEventListener('click', () => setStoryModalOpen(true, Number(btn.dataset.scene)))
  })
  if (storyCloseBtn) storyCloseBtn.addEventListener('click', () => setStoryModalOpen(false))
  if (storyModal) {
    storyModal.addEventListener('click', (e) => {
      if (e.target === storyModal) setStoryModalOpen(false)
    })
    attachSwipe(
      storyModal.querySelector('.film-frame'),
      () => {
        renderFilmScene(filmIdx + 1)
      },
      () => {
        renderFilmScene(filmIdx - 1)
      },
    )
  }
  if (filmPrevBtn)
    filmPrevBtn.addEventListener('click', () => {
      renderFilmScene(filmIdx - 1)
    })
  if (filmNextBtn)
    filmNextBtn.addEventListener('click', () => {
      renderFilmScene(filmIdx + 1)
    })

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (menuOverlay && menuOverlay.classList.contains('open')) setMenuOpen(false)
      if (storyModal && storyModal.classList.contains('open')) setStoryModalOpen(false)
    }
  })

  /* --------------------------------------------------------------------------
     5. Interactive Evidence Bars (Section 02)
     -------------------------------------------------------------------------- */
  const validityNotes = [
    '<strong>작업 샘플 평가 (r = 0.54)</strong>: 실제 업무와 같은 데이터와 제약 조건을 주고 처리 과정을 보는 방식으로, 입사 후 직무 성과를 가장 잘 예측합니다. IGNO 모의근무도 이 방식을 따릅니다.',
    '<strong>구조화 면접 (r = 0.51)</strong>: 미리 만든 평가 루브릭으로 질문하면 예측력이 올라갑니다. 다만 면접장에서 실제 데이터 처리 능력까지 확인하기는 어렵습니다.',
    '<strong>비구조화 면접 (r = 0.38)</strong>: 자유 질의응답은 면접관 주관이 들어가기 쉽고, 말을 잘하는 지원자와 일을 잘하는 지원자를 구분하기 어렵습니다.',
    '<strong>교육 연수 · 학력 (r = 0.10)</strong>: 전공과 학점으로 성실함은 어느 정도 알 수 있지만, 입사 후 실무 성과와의 상관은 작업 샘플 평가의 5분의 1 정도입니다.',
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
