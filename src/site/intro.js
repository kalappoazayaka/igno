/* ==========================================================================
   IGNO Editorial & Interactive Workstation Script
   ========================================================================== */

/** Wires up the intro page. Call once after its markup is in the DOM. */
export function initIntro() {
  "use strict";

  /* --------------------------------------------------------------------------
     0. Subtle Web Audio API Feedback (Opt-in via Sound Toggle)
     -------------------------------------------------------------------------- */
  let audioCtx = null;
  let ambientGain = null;
  let soundEnabled = false;

  function playSoftTick(freq = 520, duration = 0.035) {
    if (!soundEnabled || !audioCtx) return;
    try {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.03, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {
      // Ignore audio errors when browser policy blocks playback
    }
  }

  function toggleAmbientSound(btn) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      soundEnabled = !soundEnabled;
      btn.classList.toggle("on", soundEnabled);
      btn.setAttribute("aria-pressed", String(soundEnabled));
      return;
    }

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
      // Subtle warm brown-like filtered low ambient room tone
      const bufferSize = audioCtx.sampleRate * 2;
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 0.8;
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 260;

      ambientGain = audioCtx.createGain();
      ambientGain.gain.value = 0.0001;

      noise.connect(filter);
      filter.connect(ambientGain);
      ambientGain.connect(audioCtx.destination);
      noise.start();
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    soundEnabled = !soundEnabled;
    btn.classList.toggle("on", soundEnabled);
    btn.setAttribute("aria-pressed", String(soundEnabled));

    const targetGain = soundEnabled ? 0.022 : 0.0001;
    ambientGain.gain.setTargetAtTime(targetGain, audioCtx.currentTime, 0.25);

    if (soundEnabled) {
      playSoftTick(600, 0.04);
      showToast("사운드 켜짐", "조용한 오피스 룸톤과 부드러운 클릭 피드백이 활성화되었습니다.");
    } else {
      showToast("사운드 꺼짐", "배경 사운드를 껐습니다.");
    }
  }

  const soundToggleBtn = document.getElementById("soundToggleBtn");
  if (soundToggleBtn) {
    soundToggleBtn.addEventListener("click", () => toggleAmbientSound(soundToggleBtn));
  }

  /* --------------------------------------------------------------------------
     1. Toast Notification Helper
     -------------------------------------------------------------------------- */
  const toastStack = document.getElementById("toastStack");
  let toastSeq = 0;

  function showToast(title, text) {
    if (!toastStack) return;
    toastSeq += 1;
    const stairId = `igno-stair-toast-${toastSeq}`;
    const portalId = `igno-portal-toast-${toastSeq}`;
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `
      <svg class="toast-symbol" viewBox="8 22 244 216" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g transform="translate(0 12)">
          <defs>
            <clipPath id="${stairId}"><path d="M12.5 196L45.5 186V158.5L78.5 148.5V121L111.5 111V83.5L191.5 59.3V185.4L105.5 211.5L72.5 221.5Z" /></clipPath>
            <mask id="${portalId}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="300" height="300">
              <rect x="-20" y="-20" width="300" height="300" fill="#fff" />
              <path d="M12.5 196L45.5 186V158.5L78.5 148.5V121L111.5 111V83.5L191.5 59.3V185.4L105.5 211.5L72.5 221.5Z" fill="#000" stroke="#fff" stroke-width="1.2" stroke-miterlimit="10" />
            </mask>
          </defs>
          <g mask="url(#${portalId})">
            <circle cx="178" cy="84.3" r="70.5" fill="none" stroke="currentColor" stroke-width="2.4" />
            <circle cx="178" cy="84.3" r="57.8" fill="currentColor" />
          </g>
          <g clip-path="url(#${stairId})">
            <polygon points="45.5,186 45.5,158.5 105.5,184 105.5,211.5" fill="currentColor" />
            <polygon points="78.5,148.5 78.5,121 138.5,146.5 138.5,174" fill="currentColor" />
            <polygon points="111.5,111 111.5,83.5 171.5,109 171.5,136.5" fill="currentColor" />
            <path d="M45.5 186L105.5 211.5M45.5 158.5L105.5 184M78.5 148.5L138.5 174M78.5 121L138.5 146.5M111.5 111L171.5 136.5M111.5 83.5L171.5 109M105.5 211.5V184L138.5 174V146.5L171.5 136.5V109L191.5 102.9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="miter" stroke-miterlimit="10" />
            <path d="M12.5 196L45.5 186V158.5L78.5 148.5V121L111.5 111V83.5L191.5 59.3V185.4L105.5 211.5L72.5 221.5Z" fill="none" stroke="currentColor" stroke-width="4.8" stroke-linejoin="miter" stroke-miterlimit="10" />
          </g>
        </g>
      </svg>
      <div class="toast-body">
        <span class="toast-title">${title}</span>
        <span class="toast-text">${text}</span>
      </div>
    `;
    toastStack.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("is-visible"));

    setTimeout(() => {
      toast.classList.remove("is-visible");
      setTimeout(() => toast.remove(), 260);
    }, 3600);
  }

  /* --------------------------------------------------------------------------
     2. Scroll Reveal & Right-Rail Scroll Meter
     -------------------------------------------------------------------------- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  const scrollMeterFill = document.getElementById("scrollMeterFill");
  const symbolPill = document.querySelector(".symbol-pill");
  const isTouchDevice = window.matchMedia && window.matchMedia("(hover: none)").matches;
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const heroSection = document.getElementById("top");
  const heroCloud = document.getElementById("heroCloud");

  function updateScrollMeter() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)) : 0;
    if (scrollMeterFill) {
      scrollMeterFill.style.height = `${pct}%`;
    }
    if (symbolPill) {
      symbolPill.classList.toggle("is-shown", window.scrollY > window.innerHeight * 0.45);
    }
    // Gentle scroll-linked drift on touch devices where pointer parallax is unavailable
    if (isTouchDevice && !prefersReducedMotion && heroSection && heroCloud) {
      const heroH = heroSection.offsetHeight || window.innerHeight;
      if (window.scrollY <= heroH) {
        const progress = Math.min(1, Math.max(0, window.scrollY / heroH));
        heroCloud.style.setProperty("--my", (progress * 1.1).toFixed(3));
        heroCloud.style.setProperty("--mx", (Math.sin(progress * Math.PI) * 0.35).toFixed(3));
      }
    }
  }
  window.addEventListener("scroll", updateScrollMeter, { passive: true });
  updateScrollMeter();

  /* --------------------------------------------------------------------------
     3. Hero 3D Parallax Cloud (Pointer on desktop) & Touch Swipe Helper
     -------------------------------------------------------------------------- */
  if (heroSection && heroCloud && !isTouchDevice && !prefersReducedMotion) {
    heroSection.addEventListener("mousemove", (e) => {
      const rect = heroSection.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      heroCloud.style.setProperty("--mx", nx.toFixed(3));
      heroCloud.style.setProperty("--my", ny.toFixed(3));
    });

    heroSection.addEventListener("mouseleave", () => {
      heroCloud.style.setProperty("--mx", "0");
      heroCloud.style.setProperty("--my", "0");
    });
  }

  /** Horizontal swipe helper that preserves normal vertical scrolling. */
  function attachSwipe(el, onSwipeLeft, onSwipeRight) {
    if (!el) return;
    let startX = 0;
    let startY = 0;
    let tracking = false;

    el.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length !== 1) return;
        const target = e.target;
        if (target && target.closest("input, textarea, select")) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        tracking = true;
      },
      { passive: true }
    );

    el.addEventListener(
      "touchend",
      (e) => {
        if (!tracking || !e.changedTouches.length) return;
        tracking = false;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        if (dx < 0) onSwipeLeft();
        else onSwipeRight();
      },
      { passive: true }
    );
  }

  /* --------------------------------------------------------------------------
     4. Full-Screen Slide-Down Menu Overlay
     -------------------------------------------------------------------------- */
  const menuOverlay = document.getElementById("menuOverlay");
  const menuOpenBtn = document.getElementById("menuOpenBtn");
  const menuCloseBtn = document.getElementById("menuCloseBtn");

  function setMenuOpen(open) {
    if (!menuOverlay || !menuOpenBtn) return;
    menuOverlay.classList.toggle("open", open);
    menuOverlay.setAttribute("aria-hidden", String(!open));
    menuOpenBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
    playSoftTick(open ? 560 : 420);
  }

  if (menuOpenBtn) menuOpenBtn.addEventListener("click", () => setMenuOpen(true));
  if (menuCloseBtn) menuCloseBtn.addEventListener("click", () => setMenuOpen(false));
  if (menuOverlay) {
    menuOverlay.querySelectorAll(".menu-link").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });
  }

  /* --------------------------------------------------------------------------
     5. Manifesto Story Reel Modal & Cycling Role Window
     -------------------------------------------------------------------------- */
  const storyScenes = [
    {
      meta: "STORY REEL · 01 / 04",
      quote: "새벽 두 시, <em>빈 자소서 커서</em> 앞에서 멈춰 본 적이 있나요.",
      caption: "신입 채용 공고마다 '실무 경험자 우대'가 붙는 현실에서 첫 경력은 어디서 쌓아야 할까요. IGNO는 그 막막한 질문 앞에서 출발했습니다."
    },
    {
      meta: "STORY REEL · 02 / 04",
      quote: "가르치는 강의 대신, <em>오전 9시 2분의 메일</em>을 건넵니다.",
      caption: "깔끔하게 정제된 교과서 예제 대신 결측치와 전압 스파이크가 섞인 원본 데이터와 60분의 제한 시간을 그대로 열어놓습니다."
    },
    {
      meta: "STORY REEL · 03 / 04",
      quote: "결과물보다 <em>손끝의 판단 순서</em>를 기록합니다.",
      caption: "AI 팀장이 기준을 95%에서 97%로 끌어올리는 돌발 순간에도 흔들리지 않고 원인을 다시 짚어내는 과정이 IGNIUM 인증서에 남습니다."
    },
    {
      meta: "STORY REEL · 04 / 04",
      quote: "학생은 무료로 경험하고, <em>대학이 출발선을</em> 열어줍니다.",
      caption: "연간 계약 1건으로 수백 명의 학생이 첫 출근을 미리 겪습니다. 경력 없는 신입이 더 이상 문턱 앞에서 돌아서지 않도록."
    }
  ];

  let filmIdx = 0;
  const storyModal = document.getElementById("storyModal");
  const openStoryModalBtn = document.getElementById("openStoryModalBtn");
  const storyCloseBtn = document.getElementById("storyCloseBtn");
  const filmStepMeta = document.getElementById("filmStepMeta");
  const filmQuoteTitle = document.getElementById("filmQuoteTitle");
  const filmCaptionText = document.getElementById("filmCaptionText");
  const filmBars = document.querySelectorAll("#filmBars .film-bar");
  const filmPrevBtn = document.getElementById("filmPrevBtn");
  const filmNextBtn = document.getElementById("filmNextBtn");

  function renderFilmScene(index) {
    filmIdx = (index + storyScenes.length) % storyScenes.length;
    const s = storyScenes[filmIdx];
    if (filmStepMeta) filmStepMeta.textContent = s.meta;
    if (filmQuoteTitle) filmQuoteTitle.innerHTML = s.quote;
    if (filmCaptionText) filmCaptionText.textContent = s.caption;
    filmBars.forEach((b, i) => b.classList.toggle("is-active", i === filmIdx));
  }

  function setStoryModalOpen(open) {
    if (!storyModal) return;
    storyModal.classList.toggle("open", open);
    storyModal.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) renderFilmScene(0);
    playSoftTick(open ? 580 : 420);
  }

  if (openStoryModalBtn) openStoryModalBtn.addEventListener("click", () => setStoryModalOpen(true));
  if (storyCloseBtn) storyCloseBtn.addEventListener("click", () => setStoryModalOpen(false));
  if (storyModal) {
    storyModal.addEventListener("click", (e) => {
      if (e.target === storyModal) setStoryModalOpen(false);
    });
    attachSwipe(
      storyModal.querySelector(".film-frame"),
      () => { playSoftTick(540); renderFilmScene(filmIdx + 1); },
      () => { playSoftTick(480); renderFilmScene(filmIdx - 1); }
    );
  }
  if (filmPrevBtn) filmPrevBtn.addEventListener("click", () => { playSoftTick(480); renderFilmScene(filmIdx - 1); });
  if (filmNextBtn) filmNextBtn.addEventListener("click", () => { playSoftTick(540); renderFilmScene(filmIdx + 1); });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (menuOverlay && menuOverlay.classList.contains("open")) setMenuOpen(false);
      if (storyModal && storyModal.classList.contains("open")) setStoryModalOpen(false);
    }
  });

  // Cycling Role Window
  const roleTrack = document.getElementById("roleTrack");
  const roleWindow = document.getElementById("roleWindow");
  let roleIdx = 0;
  const totalRoles = 4;

  function stepRoleWord() {
    if (!roleTrack) return;
    roleIdx = (roleIdx + 1) % totalRoles;
    roleTrack.style.transform = `translateY(-${roleIdx * 1.12}em)`;
  }

  let roleTimer = setInterval(stepRoleWord, 2800);
  if (roleWindow) {
    roleWindow.addEventListener("click", () => {
      clearInterval(roleTimer);
      playSoftTick(520);
      stepRoleWord();
      roleTimer = setInterval(stepRoleWord, 2800);
    });
  }

  /* --------------------------------------------------------------------------
     6. Interactive Evidence Bars (Section 02)
     -------------------------------------------------------------------------- */
  const validityNotes = [
    "<strong>작업 샘플 평가 (r = 0.54)</strong> — 실제 업무와 똑같은 데이터와 제약 조건을 건네고 처리 과정을 볼 때, 입사 후 직무 성과를 가장 정확하게 예측합니다. IGNO의 5단계 모의근무가 서 있는 과학적 토대입니다.",
    "<strong>구조화 면접 (r = 0.51)</strong> — 사전에 설계한 평가 루브릭으로 질문하면 예측력이 높아지지만, 면접장 안에서 실제 데이터 처리 능력까지 검증하기에는 물리적 한계가 따릅니다.",
    "<strong>비구조화 면접 (r = 0.38)</strong> — 자유로운 질의응답은 면접관의 주관이 개입하기 쉽고, 말을 유려하게 하는 지원자와 실제로 일을 잘 풀어내는 지원자를 구분하기 어렵습니다.",
    "<strong>교육 연수 · 학력 (r = 0.10)</strong> — 전공과 학점은 성실함의 단서일 뿐, 입사 후 돌발 상황에서 문제를 해결하는 실무 성과와의 상관관계는 작업 샘플 평가의 5분의 1 수준에 그칩니다."
  ];

  const vRows = document.querySelectorAll("#validityBars .v-row");
  const evidenceCallout = document.getElementById("evidenceCallout");

  vRows.forEach((row) => {
    row.addEventListener("click", () => {
      const idx = Number(row.getAttribute("data-v-idx"));
      vRows.forEach((r) => r.classList.toggle("is-selected", r === row));
      if (evidenceCallout && validityNotes[idx]) {
        evidenceCallout.innerHTML = validityNotes[idx];
      }
      playSoftTick(500);
    });
  });

  /* --------------------------------------------------------------------------
     7. Live Workstation (Section 03) — the real app is embedded via iframe
     -------------------------------------------------------------------------- */

  /* --------------------------------------------------------------------------
     8. Working Principles Accordion (Section 04)
     -------------------------------------------------------------------------- */
  const accordionItems = document.querySelectorAll("#principlesAccordion .value-item");
  accordionItems.forEach((item) => {
    const btn = item.querySelector(".value-row");
    const icon = item.querySelector(".value-toggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const wasActive = item.classList.contains("active");
      accordionItems.forEach((other) => {
        other.classList.remove("active");
        const ob = other.querySelector(".value-row");
        const oi = other.querySelector(".value-toggle");
        if (ob) ob.setAttribute("aria-expanded", "false");
        if (oi) oi.textContent = "+";
      });
      if (!wasActive) {
        item.classList.add("active");
        btn.setAttribute("aria-expanded", "true");
        if (icon) icon.textContent = "−";
      }
      playSoftTick(500);
    });
  });

  /* --------------------------------------------------------------------------
     9. Universities & Roadmap Story Carousel (Section 05)
     -------------------------------------------------------------------------- */
  const storyTrack = document.getElementById("storyTrack");
  const storySlides = document.querySelectorAll("#storyTrack .story-slide");
  const storyCounter = document.getElementById("storyCounter");
  const storyPrevBtn = document.getElementById("storyPrevBtn");
  const storyNextBtn = document.getElementById("storyNextBtn");
  const storyDots = document.querySelectorAll("#storyDots .carousel-dot");
  let storyIdx = 0;

  function goToStorySlide(index) {
    if (!storyTrack || !storySlides.length) return;
    storyIdx = (index + storySlides.length) % storySlides.length;
    storyTrack.style.transform = `translateX(-${storyIdx * 100}%)`;
    if (storyCounter) storyCounter.textContent = `0${storyIdx + 1} / 0${storySlides.length}`;
    storySlides.forEach((s, i) => s.classList.toggle("is-active", i === storyIdx));
    storyDots.forEach((d, i) => d.classList.toggle("is-active", i === storyIdx));
  }

  if (storyPrevBtn) storyPrevBtn.addEventListener("click", () => { playSoftTick(460); goToStorySlide(storyIdx - 1); });
  if (storyNextBtn) storyNextBtn.addEventListener("click", () => { playSoftTick(520); goToStorySlide(storyIdx + 1); });
  storyDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      playSoftTick(500);
      goToStorySlide(Number(dot.getAttribute("data-story-idx")));
    });
  });

  attachSwipe(
    document.querySelector(".story-viewport"),
    () => { playSoftTick(520); goToStorySlide(storyIdx + 1); },
    () => { playSoftTick(460); goToStorySlide(storyIdx - 1); }
  );

  /* --------------------------------------------------------------------------
     10. Editorial Pilot Inquiry Form (Section 06)
     -------------------------------------------------------------------------- */
  let selectedPlan = "무료 파일럿 (30~50명)";
  const planPills = document.querySelectorAll("#pilotPlanPills .plan-pill-btn");
  const pilotForm = document.getElementById("pilotForm");
  const pilotOrg = document.getElementById("pilotOrg");
  const pilotEmail = document.getElementById("pilotEmail");
  const pilotSubmitBtn = document.getElementById("pilotSubmitBtn");
  const pilotFeedback = document.getElementById("pilotFeedback");

  planPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      selectedPlan = pill.getAttribute("data-plan") || selectedPlan;
      planPills.forEach((p) => p.classList.toggle("is-active", p === pill));
      playSoftTick(520);
    });
  });

  if (pilotForm) {
    pilotForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const org = pilotOrg.value.trim();
      const email = pilotEmail.value.trim();
      const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!org || !validEmail) {
        playSoftTick(350);
        if (pilotFeedback) {
          pilotFeedback.textContent = "소속 기관명과 올바른 이메일 주소를 함께 적어주시면 바로 안내 자료를 보내드립니다.";
          pilotFeedback.style.color = "var(--revise-dark)";
        }
        return;
      }

      playSoftTick(660, 0.06);
      if (pilotSubmitBtn) pilotSubmitBtn.textContent = "안내 요청 완료";
      if (pilotFeedback) {
        pilotFeedback.textContent = `${org} (${selectedPlan}) 담당자 메일(${email})로 48시간 안에 데모 계정과 파일럿 운영 가이드를 보내드리겠습니다.`;
        pilotFeedback.style.color = "var(--pass-dark)";
      }
      showToast("파일럿 안내 요청 완료", `${org} 담당자 메일로 운영 가이드를 준비해 발송하겠습니다.`);
      pilotOrg.value = "";
      pilotEmail.value = "";
    });
  }
}
