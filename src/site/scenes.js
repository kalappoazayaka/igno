/* ==========================================================================
   Intro scroll scenes & tactile micro-interactions. One requestAnimationFrame
   pass per scroll writes progress values and state classes; scenes.css draws
   them with transforms, clip-paths and colour mixes only. The logo hero's own
   story (draw, dive into the portal) stays in intro.js.

   - floating buttons    body.chrome-hidden: away from the first scroll in the
                         hero until the ink after it has faded, so the dive
                         into the logo fills the screen; back on focus
   - tick rail           .tick-rail --progress + live chapter label
   - picture wall        [data-scene="wall"] --ink, --open, --copy, --drift
                         plus interactive kit items synced to wall tiles
   - job families        [data-scene="fam"] .is-active on the family in focus;
                         hover or focus picks one too; pressing a family or
                         sub-role pill opens its sheet (dialog.fam-sheet) with
                         cross-family tabs
   - sliding sentence    [data-scene="slide"] --x, words rise in (--in)
   - the day             [data-scene="day"] .is-active on step & screen,
                         clickable steps + active progress rail
   - stair statement     [data-stair] words & log rows light up (.is-lit)
                         with live record counter
   - difficulty demo     #difficulty sliding segmented thumb, clickable options
                         with instant coaching feedback, and twist toggle
   - AI lead chat        [data-scene="lead"] scroll-driven messages synced with
                         lead-points + interactive quick replies
   - certificate         #certificate inline verification micro-interaction
   - footer              one-click email copy + subtle tactile magnetic pills
   ========================================================================== */

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const seg = (p, a, b) => clamp01((p - a) / (b - a))
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = (t) => 1 - Math.pow(1 - t, 3)

const FAMILY_META = [
  { id: 'design', label: '디자인' },
  { id: 'sales', label: '영업관리' },
  { id: 'admin', label: '경영·사무' },
  { id: 'marketing', label: '마케팅·광고' },
]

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

/** Marks one of a list as active; returns the setter.
 *  Items that are buttons (the day steps) carry the same state in aria-pressed. */
function activeSetter(items) {
  let active = -1
  return (i) => {
    if (i === active) return
    active = i
    items.forEach((el, k) => {
      el.classList.toggle('is-active', k === i)
      if (el.hasAttribute('aria-pressed')) el.setAttribute('aria-pressed', k === i ? 'true' : 'false')
    })
  }
}

/* The sheets: one dialog per job family, listing its sub-roles, with cross-family switcher tabs */
function initSheets(wide) {
  const sheets = new Map()

  const openFamilySheet = (familyId, subIndex = 0) => {
    const entry = sheets.get(familyId)
    if (!entry) return
    // Close any other currently open sheet cleanly before opening this one
    sheets.forEach(({ el }, id) => {
      if (id !== familyId && el.open) el.close()
    })
    entry.setSub(Math.min(entry.subs.length - 1, Math.max(0, subIndex)))
    if (!entry.el.open) {
      entry.el.showModal()
      entry.el.querySelector('[data-sheet-close]')?.focus()
    }
  }

  document.querySelectorAll('.fam-sheet').forEach((sheet) => {
    const familyId = sheet.dataset.family
    const subs = [...sheet.querySelectorAll('.sub-item')]
    const setSub = activeSetter(subs)
    let activeIdx = 0
    const selectSub = (i) => {
      activeIdx = i
      setSub(i)
    }
    selectSub(0)

    // Inject sleek family switcher tabs into .sheet-top so users can jump between job families effortlessly
    const top = sheet.querySelector('.sheet-top')
    if (top && !top.querySelector('.sheet-tabs')) {
      const tabs = document.createElement('div')
      tabs.className = 'sheet-tabs'
      tabs.setAttribute('role', 'tablist')
      tabs.setAttribute('aria-label', '직군 전환')
      FAMILY_META.forEach(({ id, label }) => {
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'sheet-tab'
        btn.dataset.family = id
        btn.setAttribute('role', 'tab')
        btn.setAttribute('aria-selected', String(id === familyId))
        btn.innerHTML = `<i aria-hidden="true"></i>${label}`
        btn.addEventListener('click', () => {
          if (id !== familyId) openFamilySheet(id, 0)
        })
        tabs.append(btn)
      })
      const closeBtn = top.querySelector('[data-sheet-close]')
      const controls = document.createElement('div')
      controls.className = 'sheet-controls'
      controls.append(tabs)
      if (closeBtn) controls.append(closeBtn)
      top.append(controls)
    }

    subs.forEach((li, i) => {
      const link = li.querySelector('.sub-link')
      // A sub-role's name only brings it into focus; clocking in is the 이 직무로 출근하기 button
      const pick = () => wide.matches && selectSub(i)
      link?.addEventListener('pointerenter', pick)
      link?.addEventListener('focus', pick)
      link?.addEventListener('click', pick)
    })

    // Keyboard up/down navigation across sub-roles while the sheet is open
    sheet.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      if (!wide.matches || !subs.length) return
      const dir = e.key === 'ArrowDown' ? 1 : -1
      const next = (activeIdx + dir + subs.length) % subs.length
      e.preventDefault()
      selectSub(next)
      subs[next].querySelector('.sub-link')?.focus()
    })

    sheet.querySelector('[data-sheet-close]')?.addEventListener('click', () => sheet.close())
    // Clocking in from the sheet: close it and let the link open the workstation
    sheet.querySelectorAll('a[href^="#workstation"]').forEach((a) => a.addEventListener('click', () => sheet.close()))
    sheet.addEventListener('close', () => {
      selectSub(0)
      sheet.querySelector('.sheet-body')?.scrollTo(0, 0)
      sheet.scrollTo(0, 0)
    })

    if (familyId) sheets.set(familyId, { el: sheet, subs, setSub: selectSub })
  })

  document.querySelectorAll('[data-open-family]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const subIdx = btn.dataset.openSub !== undefined ? Number(btn.dataset.openSub) : 0
      openFamilySheet(btn.dataset.openFamily, Number.isFinite(subIdx) ? subIdx : 0)
    })
  })
}

/* Interactive kit list in #start: clicking or hovering a kit row highlights matching photography in the wall */
function initKit() {
  const list = document.querySelector('[data-kit-list]')
  const wallGrid = document.querySelector('.wall-grid')
  if (!list) return
  const items = [...list.querySelectorAll('[data-kit-item]')]
  const pick = (item, highlightWall = true) => {
    items.forEach((el) => el.classList.toggle('is-picked', el === item))
    if (wallGrid && highlightWall) {
      wallGrid.dataset.highlight = item.dataset.kitItem || ''
    }
  }
  items.forEach((item) => {
    item.addEventListener('pointerenter', () => pick(item, true))
    item.addEventListener('click', () => pick(item, true))
    item.addEventListener('focus', () => pick(item, true))
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        pick(item, true)
      }
    })
  })
  list.addEventListener('pointerleave', () => {
    if (wallGrid) delete wallGrid.dataset.highlight
  })
}

/* The difficulty demo: sliding segmented thumb, clickable options with instant coaching, and twist toggle */
function initDifficulty() {
  const root = document.getElementById('difficulty')
  if (!root) return
  const card = root.querySelector('.level-card')
  const caption = root.querySelector('[data-caption]')
  const meter = root.querySelector('[data-level-meter]')
  const segWrap = root.querySelector('[data-seg]')
  const segThumb = segWrap?.querySelector('.seg-thumb')
  const picks = [...root.querySelectorAll('[data-level-pick]')]
  const twistBtn = root.querySelector('[data-twist-toggle]')
  const twist = root.querySelector('[data-twist]')
  const optBtns = [...root.querySelectorAll('.level-opt')]
  const feedback = root.querySelector('[data-opt-feedback]')

  const CAPTIONS = {
    easy: '쉬움: 세 단계로 나눠 안내하고, 헷갈리는 보기 하나를 빼요.',
    normal: '보통: 과제 그대로예요. 팀장 팁과 계산기를 쓸 수 있어요.',
    hard: '어려움: 조건이 하나 늘고, 팁과 계산기 없이 풀어요.',
  }
  const METERS = {
    easy: '쉬움 · 3단계 가이드 + 보기 축소',
    normal: '보통 · 팀장 팁 + 계산 도구',
    hard: '어려움 · 추가 조건 + 도구 없음',
  }

  const positionThumb = (activeBtn) => {
    if (!segThumb || !activeBtn) return
    segThumb.style.width = `${activeBtn.offsetWidth}px`
    segThumb.style.transform = `translateX(${activeBtn.offsetLeft - 4}px)`
  }

  const clearFeedback = () => {
    optBtns.forEach((btn) => btn.classList.remove('is-selected', 'is-pass', 'is-revise'))
    if (feedback) {
      feedback.hidden = true
      feedback.textContent = ''
      delete feedback.dataset.verdict
    }
  }

  const setLevel = (level) => {
    card.dataset.level = level
    let activeBtn = picks[1]
    picks.forEach((b) => {
      const on = b.dataset.levelPick === level
      b.setAttribute('aria-checked', String(on))
      b.tabIndex = on ? 0 : -1
      if (on) activeBtn = b
    })
    if (caption) caption.textContent = CAPTIONS[level]
    if (meter) meter.textContent = METERS[level]
    positionThumb(activeBtn)
    // Clear selection if the previously chosen option is now hidden in easy mode
    const selected = optBtns.find((btn) => btn.classList.contains('is-selected'))
    if (selected && selected.closest('[data-hide="easy"]') && level === 'easy') {
      clearFeedback()
    }
  }

  picks.forEach((b, i) => {
    b.addEventListener('click', () => setLevel(b.dataset.levelPick))
    b.addEventListener('keydown', (e) => {
      const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
      if (!dir) return
      e.preventDefault()
      const next = picks[(i + dir + picks.length) % picks.length]
      setLevel(next.dataset.levelPick)
      next.focus()
    })
  })

  optBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const verdict = btn.dataset.optVerdict || 'revise'
      const msg = btn.dataset.optMsg || ''
      optBtns.forEach((other) => other.classList.remove('is-selected', 'is-pass', 'is-revise'))
      btn.classList.add('is-selected', verdict === 'pass' ? 'is-pass' : 'is-revise')
      if (feedback && msg) {
        feedback.dataset.verdict = verdict
        feedback.textContent = msg
        feedback.hidden = false
      }
    })
  })

  setLevel(card.dataset.level || 'normal')
  window.addEventListener('resize', () => {
    const current = picks.find((b) => b.getAttribute('aria-checked') === 'true')
    positionThumb(current)
  })
  document.fonts?.ready.then(() => {
    const current = picks.find((b) => b.getAttribute('aria-checked') === 'true')
    positionThumb(current)
  })

  twistBtn?.addEventListener('click', () => {
    const on = twistBtn.getAttribute('aria-pressed') !== 'true'
    twistBtn.setAttribute('aria-pressed', String(on))
    if (twist) twist.hidden = !on
  })
}

/* Interactive quick replies inside the AI Lead chat (#lead) */
function initLeadChat(leadPoints) {
  const log = document.querySelector('[data-chat-log]')
  const typing = document.querySelector('[data-chat-typing]')
  const quick = document.querySelector('[data-chat-quick]')
  if (!log || !quick) return

  let busy = false
  quick.querySelectorAll('[data-quick-reply]').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (busy || chip.disabled) return
      busy = true
      chip.disabled = true
      chip.classList.add('is-used')

      // Make sure all scripted messages are visible before appending the live reply
      log.querySelectorAll('[data-chat]').forEach((m) => m.classList.add('is-in'))

      const userMsg = document.createElement('li')
      userMsg.className = 'chat-msg is-me is-in is-live'
      userMsg.innerHTML = `<b>나</b>${chip.dataset.quickReply}`
      log.insertBefore(userMsg, typing || null)
      log.scrollTop = log.scrollHeight

      if (typing) {
        typing.hidden = false
        log.scrollTop = log.scrollHeight
      }

      window.setTimeout(() => {
        if (typing) typing.hidden = true
        const replyMsg = document.createElement('li')
        replyMsg.className = 'chat-msg is-in is-live'
        replyMsg.innerHTML = `<b>AI 팀장</b>${chip.dataset.quickAnswer}`
        log.insertBefore(replyMsg, typing || null)
        log.scrollTop = log.scrollHeight
        if (leadPoints.length >= 3) {
          leadPoints.forEach((p, idx) => p.classList.toggle('is-active', idx === 2))
        }
        busy = false
      }, 620)
    })
  })
}

/* Inline certificate verification micro-interaction (#certificate) */
function initCertificate() {
  const btn = document.querySelector('[data-cert-verify]')
  const card = btn?.closest('.cert-card')
  if (!btn || !card) return
  btn.addEventListener('click', () => {
    if (card.classList.contains('is-verified')) return
    btn.disabled = true
    btn.textContent = '확인 중…'
    window.setTimeout(() => {
      card.classList.add('is-verified')
      btn.textContent = '진위 확인 완료 ✓'
      btn.setAttribute('aria-pressed', 'true')
    }, 360)
  })
}

/* Footer one-click email copy (#contact) */
function initFooterCopy() {
  const btn = document.querySelector('[data-copy-email]')
  if (!btn) return
  let timer = null
  btn.addEventListener('click', async () => {
    const email = btn.dataset.copyEmail || 'igno.qualify@gmail.com'
    try {
      await navigator.clipboard.writeText(email)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = email
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.append(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    btn.classList.add('is-copied')
    btn.textContent = '복사됨 ✓'
    if (timer) window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      btn.classList.remove('is-copied')
      btn.textContent = '복사'
    }, 2000)
  })
}

/* Ultra-subtle tactile magnetic shift on primary dark pills (fine pointer + motion allowed) */
function initMagneticPills(reduce) {
  if (reduce || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
  document.querySelectorAll('.pill--dark').forEach((pill) => {
    pill.addEventListener('pointermove', (e) => {
      const r = pill.getBoundingClientRect()
      const dx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 3.5
      const dy = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 2.5
      pill.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`
    })
    pill.addEventListener('pointerleave', () => {
      pill.style.transform = ''
    })
  })
}

export function initScenes() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const wide = window.matchMedia('(min-width: 901px)')
  const body = document.body
  const hero = document.getElementById('top')
  const rail = document.querySelector('.tick-rail')
  const railLabel = rail?.querySelector('[data-rail-label]')
  const chapters = [...document.querySelectorAll('[data-chapter]')]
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
  const dayList = day?.querySelector('.day-steps')
  const daySteps = dayTrack ? [...day.querySelectorAll('.day-step')] : []
  const dayScreens = day ? [...day.querySelectorAll('[data-day-screen]')] : []
  const setDayStep = activeSetter(daySteps)
  const setDayScreen = activeSetter(dayScreens)
  let dayHeldAt = null
  const setDay = (i) => {
    setDayStep(i)
    setDayScreen(i)
    if (dayList) dayList.style.setProperty('--day-i', String(i))
  }
  daySteps.forEach((step, i) => {
    const pick = () => {
      setDay(i)
      dayHeldAt = window.scrollY
    }
    step.addEventListener('click', pick)
    step.addEventListener('pointerenter', () => {
      if (wide.matches) pick()
    })
    step.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        pick()
      }
    })
  })

  /* ---------- the picture wall, the stair and its log, the chat ---------- */
  const wall = document.querySelector('[data-scene="wall"]')
  const stairScene = document.querySelector('[data-scene="stair"]')
  const stairText = document.querySelector('[data-stair]')
  const stairWords = stairText ? splitWords(stairText) : []
  const logRows = stairScene ? [...stairScene.querySelectorAll('[data-log]')] : []
  const logBox = stairScene?.querySelector('.log')
  const logCount = stairScene?.querySelector('[data-log-count]')
  const lead = document.querySelector('[data-scene="lead"]')
  const leadPoints = lead ? [...lead.querySelectorAll('[data-lead-phase]')] : []
  const chat = lead ? [...lead.querySelectorAll('[data-chat]')] : []
  const chatBox = lead?.querySelector('.chat')

  if (reduce) {
    stairWords.forEach((w) => w.classList.add('is-lit'))
    logRows.forEach((r) => r.classList.add('is-lit'))
    if (logCount) logCount.textContent = `${logRows.length} / ${logRows.length} 기록`
    chat.forEach((m) => m.classList.add('is-in'))
  }

  const lightUp = (els, share, cls) => {
    const n = Math.round(share * els.length)
    els.forEach((el, i) => el.classList.toggle(cls, i < n))
    return n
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

    // Tick rail + current editorial chapter label (fades out cleanly before the dark footer)
    if (rail) {
      const footer = document.getElementById('contact')
      const overFooter = footer ? footer.getBoundingClientRect().top < vh * 0.78 : false
      const max = Math.max(1, document.documentElement.scrollHeight - vh - heroEnd)
      rail.style.setProperty('--progress', clamp01((y - heroEnd) / max).toFixed(4))
      rail.classList.toggle('is-on', y > heroEnd && !overFooter)
      if (railLabel && chapters.length) {
        let currentName = chapters[0].dataset.chapter || ''
        for (const sec of chapters) {
          if (sec.getBoundingClientRect().top <= vh * 0.45) {
            currentName = sec.dataset.chapter || currentName
          }
        }
        if (railLabel.textContent !== currentName) {
          railLabel.textContent = currentName
        }
      }
    }

    // The families: the scroll picks one, unless the reader pointed at one and has not scrolled since
    if (famItems.length) {
      if (famHeldAt !== null && Math.abs(y - famHeldAt) > 24) famHeldAt = null
      if (famHeldAt === null) {
        if (pinned) setFam(Math.min(famItems.length - 1, Math.floor(pinProgress(fam) * famItems.length)))
        else setFam(nearestMiddle(famItems))
      }
    }

    // The day: scroll drives it unless the reader clicked/pointed at a step
    if (daySteps.length) {
      if (dayHeldAt !== null && Math.abs(y - dayHeldAt) > 24) dayHeldAt = null
      if (dayHeldAt === null) {
        if (pinned) setDay(Math.min(daySteps.length - 1, Math.floor(pinProgress(dayTrack) * daySteps.length)))
        else setDay(nearestMiddle(daySteps))
      }
    }

    if (reduce) return

    // The picture wall: ink fades to paper, wall settles to left half, columns drift gently in parallax
    if (wall) {
      const p = pinProgress(wall)
      wall.style.setProperty('--ink', (1 - easeInOut(seg(p, 0, 0.28))).toFixed(4))
      wall.style.setProperty('--open', easeInOut(seg(p, 0.2, 0.6)).toFixed(4))
      wall.style.setProperty('--copy', easeOut(seg(p, 0.48, 0.72)).toFixed(4))
      wall.style.setProperty('--drift', p.toFixed(4))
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

    // The stair statement lights up word by word, the log row by row with live count
    if (stairScene) {
      let litLogs = 0
      if (pinned) {
        const p = pinProgress(stairScene)
        lightUp(stairWords, seg(p, 0.05, 0.7), 'is-lit')
        litLogs = lightUp(logRows, seg(p, 0.12, 0.85), 'is-lit')
      } else {
        lightUp(stairWords, seg(passProgress(stairText), 0.2, 0.55), 'is-lit')
        if (logBox) litLogs = lightUp(logRows, seg(passProgress(logBox), 0.15, 0.55), 'is-lit')
      }
      logRows.forEach((r, idx) => r.classList.toggle('is-current', litLogs > 0 && idx === litLogs - 1))
      if (logCount) logCount.textContent = `${litLogs} / ${logRows.length} 기록`
    }

    // The chat plays as you scroll, synced with left-side lead points
    if (chat.length) {
      const share = pinned ? seg(pinProgress(lead), 0.06, 0.8) : chatBox ? seg(passProgress(chatBox), 0.15, 0.55) : 1
      const shown = Math.round(share * chat.length)
      // Once user has sent a live reply, keep all scripted messages visible
      const hasLive = Boolean(lead?.querySelector('.is-live'))
      chat.forEach((m, i) => m.classList.toggle('is-in', hasLive || i < shown))
      if (leadPoints.length && !hasLive) {
        const phase = shown >= 6 ? 2 : shown >= 4 ? 1 : 0
        leadPoints.forEach((pt, idx) => pt.classList.toggle('is-active', idx === phase))
      }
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

  initKit()
  initDifficulty()
  initLeadChat(leadPoints)
  initCertificate()
  initFooterCopy()
  initMagneticPills(reduce)
}
