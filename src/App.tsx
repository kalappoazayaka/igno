import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { AppIcon, ConstructionMark, Lockup, LogoMark } from './components/brand'
import { attachLightField } from './lightField'
import ThemeToggle from './components/ThemeToggle'
import { DarkModeSpec } from './guide/DarkModeSpec'
import {
  PinefrostCompare,
  PinefrostControls,
  PinefrostElevation,
  PinefrostMaterials,
  PinefrostRamps,
  pinefrostRules,
} from './guide/PinefrostSpec'

const chapters = [
  { id: 'brand', no: '01', title: 'Brand' },
  { id: 'logo', no: '02', title: 'Logo' },
  { id: 'color', no: '03', title: 'Color' },
  { id: 'type', no: '04', title: 'Typography' },
  { id: 'layout', no: '05', title: 'Grid & Space' },
  { id: 'material', no: '06', title: 'Glass & Light' },
  { id: 'depth', no: '07', title: 'Depth & Motion' },
  { id: 'components', no: '08', title: 'Components' },
  { id: 'app-icon', no: '09', title: 'App Icon' },
  { id: 'applications', no: '10', title: 'Applications' },
  { id: 'pinefrost', no: '11', title: 'PINEFROST' },
]

const principles = [
  {
    en: 'Step by step',
    ko: '단계적 성장',
    body: '모든 업무를 다섯 단계로 나누고 지금 위치를 분명히 보여 줍니다. 다음 행동 버튼은 하나만 둡니다.',
  },
  {
    en: 'Real practice',
    ko: '실전 감각',
    body: '장식 대신 마감 시각, 멘토, 진행률 같은 실제 업무 정보만 앞에 세웁니다.',
  },
  {
    en: 'Quiet confidence',
    ko: '조용한 자신감',
    body: '두 가지 기본 색과 넉넉한 여백으로 차분히 두고, 강조는 한 화면에 한 곳만 씁니다.',
  },
]

const voice = [
  { do: '오늘의 첫 업무를 시작해볼까요?', dont: '지금 바로 취업 성공!!' },
  { do: '초안을 받았어요. 멘토 피드백은 내일 오전 10시에 도착합니다.', dont: '완벽해요! 당신은 천재예요!' },
  { do: '마감까지 2시간 남았어요. 3단계부터 이어서 하면 됩니다.', dont: '서두르세요! 시간이 없습니다!' },
]

const neutrals = [
  { name: 'Mist', hex: '#EBE9E4', rgb: '235 233 228', role: '보조 배경과 비활성 면.' },
  { name: 'Border', hex: '#D8D5CE', rgb: '216 213 206', role: '1px 구분선과 입력 테두리.' },
  { name: 'Stone', hex: '#8D8A84', rgb: '141 138 132', role: '보조 표기와 큰 장식 문자.' },
  { name: 'Graphite', hex: '#3A3936', rgb: '58 57 54', role: '다크 표면과 버튼 호버.' },
]

const functional = [
  { name: 'Active', hex: '#C26D1F', rgb: '194 109 31', role: '진행 중 단계와 활성 포커스.' },
  { name: 'Pass', hex: '#2F5D46', rgb: '47 93 70', role: '승인 및 완료 상태.' },
  { name: 'Pending', hex: '#9A6A1F', rgb: '154 106 31', role: '검토 대기 및 마감 임박.' },
  { name: 'Revise', hex: '#9B3B2E', rgb: '155 59 46', role: '수정 요청 및 입력 오류.' },
]

const contrast = [
  {
    fg: '#141414',
    bg: '#FDFBF7',
    pair: 'Charcoal on Ivory',
    ratio: '17.8 : 1',
    grade: 'AAA',
    use: '기본 본문',
  },
  {
    fg: '#FDFBF7',
    bg: '#141414',
    pair: 'Ivory on Charcoal',
    ratio: '17.8 : 1',
    grade: 'AAA',
    use: '반전 면 · 기본 버튼',
  },
  { fg: '#3A3936', bg: '#FDFBF7', pair: 'Graphite on Ivory', ratio: '11.1 : 1', grade: 'AAA', use: '보조 문단 · 캡션' },
  {
    fg: '#A85A14',
    bg: '#FDFBF7',
    pair: 'Active Ink on Ivory',
    ratio: '4.9 : 1',
    grade: 'AA',
    use: '진행 단계 · 활성 강조',
  },
  {
    fg: '#8D8A84',
    bg: '#FDFBF7',
    pair: 'Stone on Ivory',
    ratio: '3.3 : 1',
    grade: 'AA Large',
    use: '24px 이상 큰 글자',
  },
]

const typeScale = [
  {
    token: 'display-xl',
    className: 't-display-xl',
    sample: 'Enter prepared.',
    spec: 'Newsreader Italic · 96 / 90% · −6%',
  },
  {
    token: 'display-l',
    className: 't-display-l',
    sample: 'Your first workday',
    spec: 'Newsreader Italic · 64 / 100% · −4%',
  },
  {
    token: 'heading',
    className: 't-heading',
    sample: '주간 성과 보고서',
    spec: 'Newsreader · Noto Serif KR Bold · 40 / 110% · −3%',
  },
  {
    token: 'title',
    className: 't-title',
    sample: 'Marketing Analyst · Day 3',
    spec: 'DM Sans Medium · 24 / 130% · −1%',
  },
  {
    token: 'body',
    className: 't-body',
    sample: '업무 지시서를 확인하고 오늘 17시까지 첫 번째 초안을 제출하세요.',
    spec: 'Noto Serif KR Light · Newsreader · 16 / 175% · 0',
  },
  {
    token: 'caption',
    className: 't-caption',
    sample: '마지막 저장 09:42 · 멘토 김하늘',
    spec: 'Noto Serif KR · 12 / 150% · +2%',
  },
  {
    token: 'overline',
    className: 'overline',
    sample: 'Mission 03 — Analysis',
    spec: 'DM Sans Medium · 10 / 120% · +20% · Caps',
  },
]

const grids = [
  { device: 'Desktop', spec: '12 col · margin 56 · gutter 24', cols: 12, margin: 56, gutter: 24, width: '100%' },
  { device: 'Tablet', spec: '8 col · margin 32 · gutter 20', cols: 8, margin: 32, gutter: 20, width: '72%' },
  { device: 'Mobile', spec: '4 col · margin 20 · gutter 16', cols: 4, margin: 20, gutter: 16, width: '34%' },
]

const spacing = [4, 8, 12, 16, 24, 32, 48, 64, 96]

const radii = [
  { name: 'none', value: '0', note: '로고 · 섹션 직각' },
  { name: 'sm', value: '6px', note: '버튼 · 입력 필드' },
  { name: 'md', value: '16px', note: '카드 · 시트 · 모달' },
  { name: 'pill', value: '999px', note: '태그 · 상태 칩' },
]

const misuse = [
  { label: '비율 왜곡 금지', className: 'misuse--stretch' },
  { label: '기울기 변경 금지', className: 'misuse--rotate' },
  { label: '지정 외 색 금지', className: 'misuse--color' },
  { label: '요소 분리 금지', className: 'misuse--split' },
  { label: '그림자 추가 금지', className: 'misuse--shadow' },
  { label: '타 서체 혼용 금지', className: 'misuse--font' },
]

const iconSizes = [
  { label: 'App Store', px: '1024', size: 128 },
  { label: 'iPhone', px: '180', size: 96 },
  { label: 'Spotlight', px: '120', size: 72 },
  { label: 'Settings', px: '87', size: 56 },
  { label: 'Notification', px: '60', size: 44 },
  { label: 'Android', px: '48dp', size: 36 },
]

const steps = ['Onboarding', 'Brief', 'Draft', 'Review', 'Report']

const surfaces = [
  {
    name: 'Glass',
    className: 'glass-demo',
    token: '--glass-fill',
    value: 'Ivory 56% · blur 20 · saturate 135%',
    role: '밝은 섹션의 기본 패널.',
  },
  {
    name: 'Glass strong',
    className: 'glass-demo glass-demo--strong',
    token: '--glass-fill-strong',
    value: 'Ivory 74% · blur 20',
    role: '긴 본문과 선택된 항목.',
  },
  {
    name: 'Smoked glass',
    className: 'glass-demo glass-demo--dark',
    token: '--glass-dark-fill',
    value: 'Charcoal 56% · blur 20',
    role: '어두운 섹션의 카드.',
  },
]

const lights = [
  {
    name: 'Key · Warm',
    hex: '#FFD9A3',
    token: '--light-warm',
    className: 'light-chip light-chip--key',
    role: '오른쪽 위 주광원.',
  },
  {
    name: 'Bounce · Warm soft',
    hex: '#FFF1DC',
    token: '--light-warm-soft',
    className: 'light-chip light-chip--soft',
    role: '배경에 깔리는 잔광.',
  },
  {
    name: 'Fill · Cool',
    hex: '#E3E8EE',
    token: '--light-cool',
    className: 'light-chip light-chip--fill',
    role: '그림자를 덜어 주는 보조광.',
  },
]

const glassTokens = [
  { token: '--glass-fill', value: 'rgba(253, 251, 247, .56)' },
  { token: '--glass-fill-strong', value: 'rgba(253, 251, 247, .74)' },
  { token: '--glass-edge', value: 'rgba(255, 255, 255, .75) · 1px' },
  { token: '--glass-blur', value: '20px · saturate 1.35' },
  { token: '--glass-shadow', value: 'inset 0 1 0 #FFF · 0 24 48 −24 warm 28%' },
  { token: '--glass-dark-fill', value: 'rgba(32, 31, 29, .56)' },
  { token: '--glass-dark-edge', value: 'rgba(253, 251, 247, .14)' },
  { token: '--radius-md', value: '16px' },
]

const glassRules = [
  { no: 'A', body: '유리는 뒤에 빛이나 형태가 있을 때만 씁니다.' },
  { no: 'B', body: '광원은 한 화면에 한 방향(오른쪽 위)으로 고정합니다.' },
  { no: 'C', body: '로고와 기능색 칩은 불투명하게 둡니다.' },
  { no: 'D', body: '미지원·감속 환경에서는 불투명 면으로 폴백합니다.' },
]

const depthLayers = [
  { z: '0', name: 'Paper', note: '배경과 빛 웅덩이' },
  { z: '1', name: 'Glass panel', note: '카드 · 표 · 인용' },
  { z: '2', name: 'Lifted glass', note: '선택 항목 · 호버 4~6° 틸트' },
  { z: '3', name: '3D stage', note: 'WebGL 토성 행성과 다중 링' },
]

const sceneSpecs = [
  { dt: 'Engine', dd: 'Three.js · 첫 화면 렌더 뒤 유휴 시간에 로드' },
  { dt: 'Planet', dd: '매끈한 토성 본체 · 극단 0.915 압축 · 불투명 깊이버퍼로 뒤쪽 링 가림' },
  { dt: 'Rings', dd: '카시니·엥케 간극을 포함한 다중 동심 링 · 26.7° 기울기' },
  { dt: 'Theme', dd: '라이트(#FDFBF7)에서 웜 토프 텍스처로 대비 확보, 다크에서 샴페인 골드 톤 전환' },
  { dt: 'Motion', dd: '포인터 기울기 추적 · 화면 밖 일시 정지 · reduced motion 정적 폴백' },
]

const motionTokens = [
  { token: 'ease-reveal', value: 'cubic-bezier(.2, .7, .2, 1)', note: '등장·기울기 곡선' },
  { token: 'reveal', value: '700 ms · translateY 22px', note: '화면 진입 시 1회' },
  { token: 'stagger', value: '90 ms', note: '카드 순차 등장' },
  { token: 'tilt', value: '0.5 s · 4–6°', note: '포인터 기울기' },
  { token: 'specular', value: '160 px', note: '하이라이트 반경' },
  { token: 'reduced motion', value: '0 ms', note: '이동·기울기 비활성' },
]

function useActiveChapter() {
  const [active, setActive] = useState(chapters[0].id)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting)
        if (visible) setActive(visible.target.id)
      },
      { rootMargin: '-30% 0px -65% 0px' },
    )
    chapters.forEach(({ id }) => {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    })
    return () => observer.disconnect()
  }, [])

  return active
}

function ArrowIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M1 7h11M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

function CrossIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="m1 1 10 10M11 1 1 11" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

function Chapter({
  id,
  no,
  kicker,
  title,
  lede,
  dark = false,
  children,
}: {
  id: string
  no: string
  kicker: string
  title: string
  lede: string
  /** Inverted (charcoal) background; chapters alternate to separate sections. */
  dark?: boolean
  children: ReactNode
}) {
  return (
    <section className={dark ? 'chapter chapter--dark' : 'chapter'} id={id} data-spot={dark || undefined}>
      <header className="chapter-head">
        <span className="chapter-no">{no}</span>
        <div>
          <p className="overline">{kicker}</p>
          <h2>{title}</h2>
        </div>
        <p className="chapter-lede">{lede}</p>
      </header>
      {children}
    </section>
  )
}

function Block({
  label,
  title,
  note,
  intro,
  children,
}: {
  label: string
  title: string
  note?: string
  intro?: string
  children: ReactNode
}) {
  return (
    <div className="block">
      <div className="block-head">
        <span className="overline">{label}</span>
        <h3>{title}</h3>
        {note && <p>{note}</p>}
      </div>
      {intro && <p className="block-prose">{intro}</p>}
      {children}
    </div>
  )
}

function StairProgress({ current = 3 }: { current?: number }) {
  return (
    <ol className="stairs" aria-label={`${steps.length}단계 중 ${current + 1}단계 진행 중`}>
      {steps.map((step, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'todo'
        return (
          <li key={step} className={`stair stair--${state}`} style={{ '--i': index } as CSSProperties}>
            <span className="stair-block" />
            <span className="stair-index">0{index + 1}</span>
            <span className="stair-label">{step}</span>
          </li>
        )
      })}
    </ol>
  )
}

function useCoverScene() {
  const coverRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const cover = coverRef.current
    const stage = stageRef.current
    // On phones the cover text fills the screen; the scene would sit behind it, so skip WebGL there.
    if (!cover || !stage || window.matchMedia('(max-width: 760px)').matches) return
    let handle: { destroy(): void } | null = null
    let cancelled = false
    const start = () =>
      import('./site/scene/heroScene').then(({ mountHeroScene }) => {
        if (cancelled) return
        handle = mountHeroScene(stage, cover, { anchor: null })
        if (handle) cover.classList.add('has-stage')
      })
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200))
    idle(() => void start())
    return () => {
      cancelled = true
      handle?.destroy()
    }
  }, [])

  return { coverRef, stageRef }
}

export default function App() {
  const active = useActiveChapter()
  const { coverRef, stageRef } = useCoverScene()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuBtnRef = useRef<HTMLButtonElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const prevOpenRef = useRef(false)
  const isEmbedded = typeof window !== 'undefined' && window.parent !== window

  useEffect(() => attachLightField(document), [])

  useEffect(() => {
    if (menuOpen) {
      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      closeBtnRef.current?.focus({ preventScroll: true })
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          setMenuOpen(false)
        }
      }
      document.addEventListener('keydown', onKeyDown)
      prevOpenRef.current = true
      return () => {
        document.body.style.overflow = prevOverflow
        document.removeEventListener('keydown', onKeyDown)
      }
    }

    if (prevOpenRef.current) {
      prevOpenRef.current = false
      menuBtnRef.current?.focus({ preventScroll: true })
    }
  }, [menuOpen])

  const handleBackToIntro = () => {
    setMenuOpen(false)
    if (typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({ type: 'igno:close-guidebook' }, window.location.origin)
    } else {
      window.location.href = import.meta.env.BASE_URL
    }
  }

  const handleJumpTo = (targetId: string) => {
    setMenuOpen(false)
    document.body.style.overflow = ''
    window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' })
    })
  }

  return (
    <div className="book">
      <header className="gb-topbar">
        <button
          ref={menuBtnRef}
          type="button"
          className="gb-topbar-menu"
          aria-label={menuOpen ? '목차 닫기' : '목차 열기'}
          aria-expanded={menuOpen}
          aria-controls="gb-menu-overlay"
          onClick={() => setMenuOpen(true)}
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
      </header>

      <div className="gb-floating-dock" role="region" aria-label="화면 설정 및 이동">
        <div className="gb-floating-theme-pill">
          <ThemeToggle label="다크" compact />
        </div>
        <button type="button" className="gb-floating-cta" onClick={handleBackToIntro}>
          메인으로 →
        </button>
      </div>

      <div
        id="gb-menu-overlay"
        className={menuOpen ? 'gb-menu-overlay is-dark open' : 'gb-menu-overlay is-dark'}
        role="dialog"
        aria-modal="true"
        aria-label="IGNO 디자인 시스템 목차"
        aria-hidden={!menuOpen}
      >
        <div className="gb-menu-top">
          <div className="gb-menu-brand">
            <LogoMark className="gb-menu-mark" />
            <span>IGNO Design System · Vol. 01</span>
          </div>
          <button ref={closeBtnRef} type="button" className="gb-menu-close" onClick={() => setMenuOpen(false)}>
            닫기
          </button>
        </div>

        <nav className="gb-menu-links" aria-label="챕터 바로가기">
          <a
            href="#top"
            className="gb-menu-link"
            onClick={(e) => {
              e.preventDefault()
              handleJumpTo('top')
            }}
          >
            <span className="gb-menu-link-num">00</span>
            <span className="gb-menu-link-title">Cover</span>
          </a>
          {chapters.map((c) => (
            <a
              key={c.id}
              href={`#${c.id}`}
              className={active === c.id ? 'gb-menu-link is-active' : 'gb-menu-link'}
              onClick={(e) => {
                e.preventDefault()
                handleJumpTo(c.id)
              }}
            >
              <span className="gb-menu-link-num">{c.no}</span>
              <span className="gb-menu-link-title">{c.title}</span>
            </a>
          ))}
        </nav>

        <div className="gb-menu-bottom">
          <div className="gb-menu-meta">IGNO Design System · Guidebook Vol. 01</div>
          <div className="gb-menu-actions">
            {isEmbedded && (
              <a
                href={`${window.location.pathname}?guide`}
                target="_blank"
                rel="noopener noreferrer"
                className="gb-menu-action"
                onClick={() => setMenuOpen(false)}
              >
                새 탭 ↗
              </a>
            )}
            <button type="button" className="gb-menu-action gb-menu-action--primary" onClick={handleBackToIntro}>
              메인으로 →
            </button>
          </div>
        </div>
      </div>

      <main className="book-main">
        <section className="cover" id="top" ref={coverRef}>
          <div className="cover-stage" ref={stageRef} aria-hidden="true" />
          <div className="cover-top overline">
            <span>IGNO Design System · Vol. 01</span>
          </div>
          <div className="cover-main">
            <Lockup size="clamp(48px, 7vw, 112px)" />
            <h1>
              Design System
              <br />
              <em>Guidebook</em>
            </h1>
          </div>
          <div className="cover-bottom">
            <div className="cover-copy">
              <p>IGNO의 색, 서체, 여백, 유리, 컴포넌트 기준서입니다.</p>
            </div>
            <ol className="cover-index">
              {chapters.map((chapter) => (
                <li key={chapter.id}>
                  <a href={`#${chapter.id}`}>
                    <span>{chapter.no}</span>
                    {chapter.title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <Chapter
          id="brand"
          dark
          no="01"
          kicker="Brand essence"
          title="한 계단씩, 일의 세계로."
          lede="결과 대신 지금 몇 번째 계단에 서 있는지부터 알려 줍니다."
        >
          <div className="essence">
            <p className="essence-quote">
              <em>One step closer</em>
              <br />
              to real work.
            </p>
            <dl className="essence-facts glass" data-lit>
              <div>
                <dt>Mission</dt>
                <dd>첫 출근 전에 일을 미리 경험하게 합니다.</dd>
              </div>
              <div>
                <dt>Audience</dt>
                <dd>취업준비생 · 대학 취업지원처 · 채용 담당자</dd>
              </div>
              <div>
                <dt>Symbol</dt>
                <dd>3단 계단은 성장, 원형 포털은 실제 일터를 뜻합니다.</dd>
              </div>
            </dl>
          </div>

          <Block label="1.1 Principles" title="디자인 원칙">
            <div className="panel-grid grid-3">
              {principles.map((principle, index) => (
                <article className="principle glass" data-lit data-tilt="5" key={principle.en}>
                  <span className="principle-no">0{index + 1}</span>
                  <div>
                    <p className="overline muted">{principle.en}</p>
                    <h4>{principle.ko}</h4>
                    <p>{principle.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </Block>

          <Block label="1.2 Voice & tone" title="정확하고, 차분하고, 다정하게">
            <div className="voice-grid">
              {voice.map((line) => (
                <div className="voice-row glass" data-lit key={line.do}>
                  <div className="voice-do">
                    <span className="overline">Do</span>
                    <p>{line.do}</p>
                  </div>
                  <div className="voice-dont">
                    <span className="overline">Don’t</span>
                    <p>{line.dont}</p>
                  </div>
                </div>
              ))}
            </div>
          </Block>
        </Chapter>

        <Chapter
          id="logo"
          no="02"
          kicker="Logo"
          title="반전된 두 개의 면"
          lede="심벌을 0.8배로 맞추고 차콜과 아이보리 면에 나눠 균형을 잡았습니다."
        >
          <Block label="2.1 Primary lockup" title="기본 로고">
            <div className="logo-hero">
              <Lockup size="clamp(56px, 8vw, 132px)" />
            </div>
            <div className="panel-grid grid-3">
              <figure className="anatomy glass" data-lit data-tilt="5">
                <div className="anatomy-stage">
                  <LogoMark className="anatomy-mark" />
                </div>
                <figcaption>
                  <strong>Symbol</strong>
                  <span>원형 포털 · 3단 등각 계단</span>
                </figcaption>
              </figure>
              <figure className="anatomy glass" data-lit data-tilt="5">
                <div className="anatomy-stage">
                  <span className="anatomy-word">IGNO</span>
                </div>
                <figcaption>
                  <strong>Wordmark</strong>
                  <span>Newsreader Italic · 자간 −5.5%</span>
                </figcaption>
              </figure>
              <figure className="anatomy glass" data-lit data-tilt="5">
                <div className="anatomy-stage">
                  <span className="anatomy-ground">
                    <span />
                    <span />
                  </span>
                </div>
                <figcaption>
                  <strong>Inverted ground</strong>
                  <span>차콜 면 심벌 · 아이보리 면 글자</span>
                </figcaption>
              </figure>
            </div>
          </Block>

          <Block label="2.2 Construction" title="심벌 구조" note="260 × 260 기준">
            <div className="panel-grid grid-2">
              <div className="construction-stage glass" data-lit>
                <ConstructionMark className="construction-mark" />
              </div>
              <dl className="spec-list glass">
                <div>
                  <dt>Portal ring</dt>
                  <dd>r 70.5 · stroke 2.4</dd>
                </div>
                <div>
                  <dt>Portal core</dt>
                  <dd>r 57.8 · solid fill</dd>
                </div>
                <div>
                  <dt>Ascent angle</dt>
                  <dd>48.7°</dd>
                </div>
                <div>
                  <dt>Steps</dt>
                  <dd>3 risers + landing</dd>
                </div>
                <div>
                  <dt>Trim axis</dt>
                  <dd>x 191.5</dd>
                </div>
                <div>
                  <dt>Stroke ratio</dt>
                  <dd>2.4 / 260 ≈ 0.92%</dd>
                </div>
                <div>
                  <dt>Line finish</dt>
                  <dd>외곽 안쪽 정렬 · 돌출 0</dd>
                </div>
              </dl>
            </div>
          </Block>

          <Block label="2.3 Variations" title="배경별 사용">
            <div className="panel-grid grid-2">
              <div className="variation glass" data-lit>
                <div className="variation-stage">
                  <Lockup size={64} />
                </div>
                <span className="overline">Primary · 밝은 배경</span>
              </div>
              <div className="variation variation--dark glass glass--dark" data-lit>
                <div className="variation-stage">
                  <Lockup size={64} reverse />
                </div>
                <span className="overline">Reverse · 어두운 배경</span>
              </div>
              <div className="variation glass" data-lit>
                <div className="variation-stage variation-symbols">
                  <LogoMark className="variation-symbol" />
                  <span className="symbol-tile">
                    <LogoMark />
                  </span>
                </div>
                <span className="overline">Symbol only · 가로 80px 미만</span>
              </div>
              <div className="variation glass" data-lit>
                <div className="variation-stage">
                  <span className="anatomy-word">IGNO</span>
                </div>
                <span className="overline">Wordmark only · 심벌 중복 시</span>
              </div>
            </div>
          </Block>

          <Block label="2.4 Clear space & size" title="여백과 최소 크기">
            <div className="panel-grid grid-2">
              <div className="clearspace-stage glass" data-lit>
                <div className="clearspace">
                  <Lockup size="1em" />
                  <span className="cs-label cs-label--top">2X</span>
                  <span className="cs-label cs-label--left">2X</span>
                </div>
              </div>
              <div className="min-sizes glass">
                <div className="min-row">
                  <Lockup size={30} />
                  <span>권장 · 가로 120px</span>
                </div>
                <div className="min-row">
                  <Lockup size={20} />
                  <span>최소 · 가로 80px</span>
                </div>
                <div className="min-row">
                  <LogoMark className="min-symbol min-symbol--24" />
                  <span>심벌 최소 · 24px</span>
                </div>
                <div className="min-row">
                  <LogoMark className="min-symbol min-symbol--16" />
                  <span>파비콘 · 16px</span>
                </div>
              </div>
            </div>
          </Block>

          <Block label="2.5 Misuse" title="잘못된 사용">
            <div className="panel-grid grid-3">
              {misuse.map((item) => (
                <div className="misuse glass" data-lit data-tilt="4" key={item.label}>
                  <div className="misuse-stage">
                    <Lockup size={34} className={item.className} />
                  </div>
                  <span className="misuse-label">
                    <CrossIcon />
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </Block>
        </Chapter>

        <Chapter
          id="color"
          dark
          no="03"
          kicker="Color"
          title="아이보리와 차콜"
          lede="Ivory 70% · Charcoal 20% · 중성 및 기능색 10%(강조 2% 이하) 비율을 지킵니다."
        >
          <Block label="3.1 Core palette" title="기본 색상">
            <div className="panel-grid grid-2">
              <div
                className="swatch-primary swatch-primary--light"
                data-lit
                data-tilt="3"
                style={{ background: '#FDFBF7', color: '#141414' }}
              >
                <div className="swatch-primary-top">
                  <span className="swatch-name">Ivory</span>
                  <span className="swatch-share">70%</span>
                </div>
                <dl className="swatch-meta">
                  <div>
                    <dt>HEX</dt>
                    <dd>#FDFBF7</dd>
                  </div>
                  <div>
                    <dt>RGB</dt>
                    <dd>253 251 247</dd>
                  </div>
                  <div>
                    <dt>Role</dt>
                    <dd>기본 배경 · 워드마크 면</dd>
                  </div>
                </dl>
              </div>
              <div
                className="swatch-primary swatch-primary--dark"
                data-lit
                data-tilt="3"
                style={{ background: '#141414', color: '#FDFBF7' }}
              >
                <div className="swatch-primary-top">
                  <span className="swatch-name">Charcoal</span>
                  <span className="swatch-share">20%</span>
                </div>
                <dl className="swatch-meta">
                  <div>
                    <dt>HEX</dt>
                    <dd>#141414</dd>
                  </div>
                  <div>
                    <dt>RGB</dt>
                    <dd>20 20 20</dd>
                  </div>
                  <div>
                    <dt>Role</dt>
                    <dd>글자 · 선 · 심벌 면</dd>
                  </div>
                </dl>
              </div>
            </div>
            <div className="ratio-bar" aria-label="Color ratio">
              <span style={{ flexBasis: '70%' }}>Ivory 70</span>
              <span style={{ flexBasis: '20%' }}>Charcoal 20</span>
              <span style={{ flexBasis: '8%' }}>8</span>
              <span style={{ flexBasis: '2%' }} />
            </div>
          </Block>

          <Block label="3.2 Neutrals" title="중성색">
            <div className="panel-grid grid-4">
              {neutrals.map((color) => (
                <div className="swatch-card glass" data-lit data-tilt="5" key={color.name}>
                  <span className="swatch-chip" style={{ background: color.hex }} />
                  <div className="swatch-info">
                    <strong>{color.name}</strong>
                    <span>{color.hex}</span>
                    <span>RGB {color.rgb}</span>
                    <p>{color.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </Block>

          <Block label="3.3 Functional" title="기능색">
            <div className="panel-grid grid-4">
              {functional.map((color) => (
                <div className="swatch-card glass" data-lit data-tilt="5" key={color.name}>
                  <span className="swatch-chip" style={{ background: color.hex }} />
                  <div className="swatch-info">
                    <strong>{color.name}</strong>
                    <span>{color.hex}</span>
                    <span>RGB {color.rgb}</span>
                    <p>{color.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </Block>

          <Block label="3.4 Accessibility" title="명도 대비">
            <div className="contrast-table glass">
              {contrast.map((row) => (
                <div className="contrast-row" key={row.pair}>
                  <span className="contrast-sample" style={{ background: row.bg, color: row.fg }}>
                    Aa
                  </span>
                  <strong>{row.pair}</strong>
                  <span>{row.ratio}</span>
                  <span className="contrast-grade">{row.grade}</span>
                  <span className="muted">{row.use}</span>
                </div>
              ))}
            </div>
          </Block>

          <Block
            label="3.5 Dark mode"
            title="다크 모드"
            intro="다크 모드에서는 토큰의 종이와 잉크 자리만 뒤집습니다."
            note="견본·로고 제외"
          >
            <DarkModeSpec />
          </Block>
        </Chapter>

        <Chapter
          id="type"
          no="04"
          kicker="Typography"
          title="한 가족의 세리프, 두 가지 굵기"
          lede="제목(Bold)과 본문(Light)에 같은 세리프를 쓰고, UI 요소에만 DM Sans를 씁니다."
        >
          <Block label="4.1 Typefaces" title="서체">
            <div className="panel-grid grid-2">
              <div className="specimen glass" data-lit>
                <div className="specimen-top">
                  <span className="overline">Display</span>
                  <span className="muted">Newsreader · Noto Serif KR</span>
                </div>
                <span className="specimen-aa specimen-aa--serif">Aa</span>
                <p className="specimen-chars specimen-chars--serif">
                  ABCDEFGHIJKLMNOPQRSTUVWXYZ
                  <br />
                  abcdefghijklmnopqrstuvwxyz 0123456789
                </p>
              </div>
              <div className="specimen glass" data-lit>
                <div className="specimen-top">
                  <span className="overline">Body</span>
                  <span className="muted">Noto Serif KR Light · Newsreader</span>
                </div>
                <span className="specimen-aa specimen-aa--light">Aa 가</span>
                <p className="specimen-chars">
                  ABCDEFGHIJKLMNOPQRSTUVWXYZ
                  <br />
                  가나다라마바사 아자차카타파하 0123456789
                </p>
              </div>
            </div>
          </Block>

          <Block label="4.2 Type scale" title="크기 체계">
            <div className="type-scale glass">
              {typeScale.map((row) => (
                <div className="type-row" key={row.token}>
                  <span className="overline muted">{row.token}</span>
                  <span className={row.className}>{row.sample}</span>
                  <span className="type-spec">{row.spec}</span>
                </div>
              ))}
            </div>
          </Block>

          <Block label="4.3 Rules" title="사용 규칙">
            <div className="panel-grid grid-3">
              <div className="rule glass" data-lit data-tilt="4">
                <span className="principle-no">A</span>
                <p>제목 Bold · 본문 Light · UI 컨트롤만 DM Sans를 씁니다.</p>
              </div>
              <div className="rule glass" data-lit data-tilt="4">
                <span className="principle-no">B</span>
                <p>이탤릭은 영문·강조 한 줄만 씁니다. 한글 본문엔 금지합니다.</p>
              </div>
              <div className="rule glass" data-lit data-tilt="4">
                <span className="principle-no">C</span>
                <p>오버라인은 대문자·자간 +20%, 화면당 3회 이하로 둡니다.</p>
              </div>
            </div>
          </Block>
        </Chapter>

        <Chapter
          id="layout"
          dark
          no="05"
          kicker="Grid & space"
          title="1px 선으로 세운 구조"
          lede="1px 구분선과 8의 배수 간격으로 구조를 세웁니다."
        >
          <Block label="5.1 Grid" title="반응형 그리드">
            <div className="grid-demo glass">
              {grids.map((grid) => (
                <div className="grid-row" key={grid.device}>
                  <div className="grid-label">
                    <strong>{grid.device}</strong>
                    <span>{grid.spec}</span>
                  </div>
                  <div
                    className="grid-frame"
                    style={
                      {
                        '--cols': grid.cols,
                        '--margin': `${grid.margin / 2}px`,
                        '--gutter': `${grid.gutter / 2}px`,
                        width: grid.width,
                      } as CSSProperties
                    }
                  >
                    {Array.from({ length: grid.cols }, (_, index) => (
                      <span key={index} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Block>

          <Block label="5.2 Spacing" title="8pt 간격 체계">
            <div className="spacing-scale">
              {spacing.map((value, index) => (
                <div className="space-item" key={value}>
                  <span className="space-square" style={{ width: value, height: value }} />
                  <strong>{value}</strong>
                  <span>space-{index + 1}</span>
                </div>
              ))}
            </div>
          </Block>

          <Block label="5.3 Radius & line" title="모서리와 선">
            <div className="panel-grid grid-4">
              {radii.map((radius) => (
                <div className="radius-card glass" data-lit data-tilt="5" key={radius.name}>
                  <span className="radius-sample" style={{ borderRadius: radius.value }} />
                  <strong>
                    {radius.name} · {radius.value}
                  </strong>
                  <span>{radius.note}</span>
                </div>
              ))}
            </div>
            <div className="panel-grid grid-3 line-samples">
              <div>
                <span className="line-sample line-sample--border" />
                <strong>Hairline · 1px Border</strong>
                <span>기본 구분선</span>
              </div>
              <div>
                <span className="line-sample line-sample--ink" />
                <strong>Rule · 1px Charcoal</strong>
                <span>강조 테두리</span>
              </div>
              <div>
                <span className="line-sample line-sample--dash" />
                <strong>Guide · 1px Dashed</strong>
                <span>측정 · 빈 상태</span>
              </div>
            </div>
          </Block>
        </Chapter>

        <Chapter
          id="material"
          no="06"
          kicker="Glass & light"
          title="빛을 받는 유리 한 장"
          lede="오른쪽 위 아침 햇빛이 서리 유리 패널을 지나 종이 위에 번집니다."
        >
          <Block label="6.1 Surfaces" title="유리 세 장">
            <div className="glass-bench">
              <span className="bench-stairs" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="bench-portal" aria-hidden="true" />
              <div className="panel-grid grid-3">
                {surfaces.map((surface) => (
                  <div className={surface.className} data-lit data-tilt="6" key={surface.name}>
                    <span className="overline">{surface.token}</span>
                    <strong>{surface.name}</strong>
                    <span className="glass-demo-value">{surface.value}</span>
                    <p>{surface.role}</p>
                  </div>
                ))}
              </div>
            </div>
          </Block>

          <Block label="6.2 Light" title="세 개의 빛">
            <div className="panel-grid grid-3">
              {lights.map((light) => (
                <div className="swatch-card glass" data-lit data-tilt="5" key={light.name}>
                  <span className={light.className} />
                  <div className="swatch-info">
                    <strong>{light.name}</strong>
                    <span>{light.hex}</span>
                    <span>{light.token}</span>
                    <p>{light.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </Block>

          <Block label="6.3 Tokens" title="유리 토큰">
            <dl className="spec-list token-list glass">
              {glassTokens.map((item) => (
                <div key={item.token}>
                  <dt>{item.token}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          </Block>

          <Block label="6.4 Rules" title="유리를 쓸 때">
            <div className="panel-grid grid-4">
              {glassRules.map((item) => (
                <div className="rule glass" data-lit data-tilt="4" key={item.no}>
                  <span className="principle-no">{item.no}</span>
                  <p>{item.body}</p>
                </div>
              ))}
            </div>
          </Block>
        </Chapter>

        <Chapter
          id="depth"
          dark
          no="07"
          kicker="Depth & motion"
          title="깊이는 손끝을 따라 움직입니다"
          lede="종이, 유리, 들어 올린 유리, 3D 행성 무대 네 층으로 깊이를 나눕니다."
        >
          <Block label="7.1 Layers" title="네 개의 층">
            <div className="depth-demo">
              <div className="depth-stage" data-tilt="10">
                <div className="depth-stack">
                  {depthLayers.map((layer, index) => (
                    <div
                      className={`depth-layer depth-layer--${index}`}
                      style={{ '--z': index } as CSSProperties}
                      key={layer.name}
                    >
                      <span className="overline">z {layer.z}</span>
                      <strong>{layer.name}</strong>
                    </div>
                  ))}
                </div>
              </div>
              <dl className="spec-list depth-list glass">
                {depthLayers.map((layer) => (
                  <div key={layer.name}>
                    <dt>
                      z {layer.z} · {layer.name}
                    </dt>
                    <dd>{layer.note}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Block>

          <Block
            label="7.2 3D stage"
            title="첫 화면의 토성"
            intro="매끈한 토성형 행성과 뒷면이 가려지는 고리를 첫 화면, 직무 고르기, 가이드북 표지에만 둡니다."
          >
            <dl className="spec-list glass">
              {sceneSpecs.map((item) => (
                <div key={item.dt}>
                  <dt>{item.dt}</dt>
                  <dd>{item.dd}</dd>
                </div>
              ))}
            </dl>
          </Block>

          <Block label="7.3 Motion" title="움직임 토큰">
            <div className="contrast-table motion-table glass">
              {motionTokens.map((item) => (
                <div className="motion-row" key={item.token}>
                  <strong>{item.token}</strong>
                  <span>{item.value}</span>
                  <span className="muted">{item.note}</span>
                </div>
              ))}
            </div>
          </Block>
        </Chapter>

        <Chapter
          id="components"
          no="08"
          kicker="Components"
          title="업무를 위한 인터페이스"
          lede="차콜은 행동, 1px 선은 구조, 기능색은 상태를 맡습니다."
        >
          <Block label="8.1 Buttons" title="버튼">
            <div className="panel-grid grid-3">
              <div className="component-cell glass" data-lit>
                <button className="btn btn-primary" type="button">
                  업무 시작하기 <ArrowIcon />
                </button>
                <button className="btn btn-primary btn-sm" type="button">
                  제출
                </button>
                <span className="overline muted">Primary · 화면당 1개</span>
              </div>
              <div className="component-cell glass" data-lit>
                <button className="btn btn-secondary" type="button">
                  임시 저장
                </button>
                <button className="btn btn-secondary btn-sm" type="button" disabled>
                  비활성
                </button>
                <span className="overline muted">Secondary · 보조</span>
              </div>
              <div className="component-cell glass" data-lit>
                <button className="btn btn-ghost" type="button">
                  업무 지시서 보기 <ArrowIcon />
                </button>
                <span className="overline muted">Ghost · 링크</span>
              </div>
            </div>
          </Block>

          <Block label="8.2 Inputs & status" title="입력과 상태">
            <div className="panel-grid grid-2">
              <div className="component-cell component-cell--stack glass" data-lit>
                <label className="field">
                  <span>지원 직무</span>
                  <input className="input" defaultValue="마케팅 애널리스트" />
                  <small>선택 직무 기준 모의 업무 구성</small>
                </label>
                <label className="field field--error">
                  <span>보고서 제목</span>
                  <input className="input" placeholder="예: 3월 캠페인 성과 요약" />
                  <small>제목을 입력하면 제출할 수 있어요.</small>
                </label>
              </div>
              <div className="component-cell component-cell--stack glass" data-lit>
                <div className="chip-row">
                  <span className="chip chip--pass">승인</span>
                  <span className="chip chip--pending">검토 대기</span>
                  <span className="chip chip--revise">수정 요청</span>
                  <span className="chip chip--neutral">Marketing</span>
                </div>
                <div className="toast" role="status">
                  <span className="toast-mark">
                    <LogoMark />
                  </span>
                  <div>
                    <strong>멘토 피드백이 도착했어요</strong>
                    <p>2단계에 의견을 남겼어요.</p>
                  </div>
                </div>
              </div>
            </div>
          </Block>

          <Block label="8.3 Signature" title="계단형 진행 표시">
            <div className="component-cell component-cell--stack glass" data-lit>
              <StairProgress />
              <span className="overline muted">완료 · 진행 중 · 남은 단계</span>
            </div>
          </Block>
        </Chapter>

        <Chapter
          id="app-icon"
          dark
          no="09"
          kicker="App icon"
          title="손안의 포털"
          lede="작은 크기에서도 보이도록 심벌만 남겼습니다. 라이트는 #FDFBF7, 다크는 #141414 바탕입니다."
        >
          <div className="panel-grid grid-2">
            <div className="icon-stage glass" data-lit data-tilt="4">
              <AppIcon className="icon-master" />
              <span className="overline">Light · Default</span>
            </div>
            <div className="icon-stage glass" data-lit data-tilt="4">
              <AppIcon dark className="icon-master" />
              <span className="overline">Dark · Alternate</span>
            </div>
          </div>

          <Block label="9.1 Sizes" title="크기별 표현">
            <div className="icon-sizes">
              {iconSizes.map((icon) => (
                <figure key={icon.label}>
                  <span className="icon-size" style={{ width: icon.size }}>
                    <AppIcon />
                  </span>
                  <figcaption>
                    <strong>{icon.px}</strong>
                    <span>{icon.label}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </Block>

          <Block label="9.2 Specs" title="제작 사양">
            <dl className="panel-grid grid-4 icon-specs">
              <div>
                <dt>Master</dt>
                <dd>1024 × 1024 PNG</dd>
              </div>
              <div>
                <dt>Safe zone</dt>
                <dd>중앙 80%</dd>
              </div>
              <div>
                <dt>Corner</dt>
                <dd>직각 정사각형 (시스템 라운드)</dd>
              </div>
              <div>
                <dt>Ground</dt>
                <dd>Light #FDFBF7 · Dark #141414</dd>
              </div>
            </dl>
          </Block>
        </Chapter>

        <Chapter
          id="applications"
          no="10"
          kicker="Applications"
          title="시스템이 닿는 곳"
          lede="명함 한 장에도 두 가지 색, 1px 선, 8pt 간격 규칙이 그대로 들어갑니다."
        >
          <div className="cards-stage">
            <div className="bcard bcard--front" data-lit data-tilt="10">
              <Lockup size={38} reverse />
            </div>
            <div className="bcard bcard--back" data-lit data-tilt="10">
              <div>
                <span className="bcard-name">김지원</span>
                <span className="t-caption">Talent Experience Designer</span>
              </div>
              <div className="bcard-bottom">
                <span>
                  jiwon@igno.work
                  <br />
                  +82 10 0000 0000
                </span>
                <LogoMark className="bcard-symbol" />
              </div>
            </div>
            <span className="overline muted">Business card · 90 × 50 mm</span>
          </div>
        </Chapter>

        <Chapter
          id="pinefrost"
          no="11"
          kicker="Sales design system"
          title="영업 직무군의 PINEFROST"
          lede="영업 직무군은 PINEFROST 화면에서 일합니다. 글꼴과 화면 구조는 IGNO와 같고 색과 재질이 다릅니다."
        >
          <Block label="11.1 Two systems" title="두 시스템 비교">
            <PinefrostCompare />
          </Block>

          <Block label="11.2 Color" title="네 가지 색" note="Frost가 넓게 깔리고 Ember는 3%를 넘지 않습니다.">
            <PinefrostRamps />
          </Block>

          <Block label="11.3 Material" title="여섯 가지 재질" note="다크 모드에서는 서리 유리가 연기 유리로 바뀝니다.">
            <PinefrostMaterials />
          </Block>

          <Block label="11.4 Elevation" title="깊이">
            <PinefrostElevation />
          </Block>

          <Block label="11.5 Controls" title="버튼과 입력" note="누르면 튀어나온 면이 들어갑니다.">
            <PinefrostControls />
          </Block>

          <Block label="11.6 Rules" title="지킬 것">
            <div className="panel-grid grid-4">
              {pinefrostRules.map((item) => (
                <div className="rule glass" data-lit key={item.no}>
                  <span className="principle-no">{item.no}</span>
                  <p>{item.body}</p>
                </div>
              ))}
            </div>
          </Block>
        </Chapter>

        <footer className="book-footer" data-spot>
          <Lockup size="clamp(48px, 7vw, 112px)" reverse />
          <p className="footer-copy">한 계단씩, 기준을 손에 익힙니다.</p>
          <p className="footer-line">
            <em>Enter prepared.</em>
          </p>
          <div className="footer-meta overline">
            <span>IGNO Design System Guidebook</span>
            <span>v1.0 · 2026</span>
          </div>
        </footer>
      </main>
    </div>
  )
}
