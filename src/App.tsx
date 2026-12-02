import { useEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { AppIcon, ConstructionMark, Lockup, LogoMark } from './components/brand'

const chapters = [
  { id: 'brand', no: '01', title: 'Brand' },
  { id: 'logo', no: '02', title: 'Logo' },
  { id: 'color', no: '03', title: 'Color' },
  { id: 'type', no: '04', title: 'Typography' },
  { id: 'layout', no: '05', title: 'Grid & Space' },
  { id: 'components', no: '06', title: 'Components' },
  { id: 'app-icon', no: '07', title: 'App Icon' },
  { id: 'applications', no: '08', title: 'Applications' },
]

const principles = [
  {
    en: 'Step by step',
    ko: '단계적 성장',
    body: '보고서 한 편도 자료 수집, 초안, 검토, 제출로 나누면 한결 가벼워집니다. 우리는 모든 업무를 다섯 단계 안으로 쪼개고, 어느 화면에서든 지금 몇 번째 단계인지 보여 줍니다. 다음 행동 버튼은 언제나 하나만 둡니다.',
  },
  {
    en: 'Real practice',
    ko: '실전 감각',
    body: '실제 회사의 업무 도구는 귀여운 일러스트로 채워져 있지 않습니다. 우리도 장식 대신 마감 시각, 담당 멘토, 진행률 같은 진짜 정보를 앞에 세웁니다. 연습이 실전처럼 느껴져야 그때 생긴 자신감이 첫 출근 날에도 통합니다.',
  },
  {
    en: 'Quiet confidence',
    ko: '조용한 자신감',
    body: '느낌표 세 개보다 정확한 문장 하나가 사람을 더 안심시킵니다. 화면은 두 가지 색과 넉넉한 여백으로 차분하게 두고, 강조는 한 화면에 한 곳만 허락합니다.',
  },
]

const voice = [
  { do: '오늘의 첫 업무를 시작해볼까요?', dont: '지금 바로 취업 성공!!' },
  { do: '초안을 받았어요. 멘토 피드백은 내일 오전 10시에 도착합니다.', dont: '완벽해요! 당신은 천재예요!' },
  { do: '마감까지 2시간 남았어요. 3단계부터 이어서 하면 됩니다.', dont: '서두르세요! 시간이 없습니다!' },
]

const neutrals = [
  { name: 'Mist', hex: '#EBE9E4', rgb: '235 233 228', role: '보조 배경과 비활성 면에 깔아 둡니다.' },
  { name: 'Border', hex: '#D8D5CE', rgb: '216 213 206', role: '1px 구분선과 입력 테두리를 긋습니다.' },
  { name: 'Stone', hex: '#8D8A84', rgb: '141 138 132', role: '큰 글자와 장식용 보조 표기에만 씁니다.' },
  { name: 'Graphite', hex: '#3A3936', rgb: '58 57 54', role: '다크 표면과 버튼 호버 상태를 맡습니다.' },
]

const functional = [
  { name: 'Pass', hex: '#2F5D46', rgb: '47 93 70', role: '업무가 승인되거나 끝났음을 알립니다.' },
  { name: 'Pending', hex: '#9A6A1F', rgb: '154 106 31', role: '검토를 기다리거나 마감이 가까울 때 씁니다.' },
  { name: 'Revise', hex: '#9B3B2E', rgb: '155 59 46', role: '수정 요청과 입력 오류를 표시합니다.' },
]

const contrast = [
  { fg: '#141414', bg: '#FDFBF7', pair: 'Charcoal on Ivory', ratio: '17.8 : 1', grade: 'AAA', use: '모든 글자에 쓸 수 있습니다' },
  { fg: '#FDFBF7', bg: '#141414', pair: 'Ivory on Charcoal', ratio: '17.8 : 1', grade: 'AAA', use: '반전 면과 기본 버튼' },
  { fg: '#3A3936', bg: '#FDFBF7', pair: 'Graphite on Ivory', ratio: '11.1 : 1', grade: 'AAA', use: '보조 문단과 캡션' },
  { fg: '#8D8A84', bg: '#FDFBF7', pair: 'Stone on Ivory', ratio: '3.3 : 1', grade: 'AA Large', use: '24px 이상 큰 글자만' },
]

const typeScale = [
  { token: 'display-xl', className: 't-display-xl', sample: 'Enter prepared.', spec: 'Bodoni Moda Italic · 96 / 90% · −6%' },
  { token: 'display-l', className: 't-display-l', sample: 'Your first workday', spec: 'Bodoni Moda Italic · 64 / 100% · −4%' },
  { token: 'heading', className: 't-heading', sample: '주간 성과 보고서', spec: 'Bodoni Moda · Noto Serif KR Bold · 40 / 110% · −3%' },
  { token: 'title', className: 't-title', sample: 'Marketing Analyst · Day 3', spec: 'DM Sans Medium · 24 / 130% · −1%' },
  {
    token: 'body',
    className: 't-body',
    sample: '업무 지시서를 확인하고 오늘 17시까지 첫 번째 초안을 제출하세요.',
    spec: 'Noto Serif KR Light · Bodoni Moda · 16 / 175% · 0',
  },
  { token: 'caption', className: 't-caption', sample: '마지막 저장 09:42 · 멘토 김하늘', spec: 'Noto Serif KR · 12 / 150% · +2%' },
  { token: 'overline', className: 'overline', sample: 'Mission 03 — Analysis', spec: 'DM Sans Medium · 10 / 120% · +20% · Caps' },
]

const grids = [
  { device: 'Desktop', spec: '12 col · margin 56 · gutter 24', cols: 12, margin: 56, gutter: 24, width: '100%' },
  { device: 'Tablet', spec: '8 col · margin 32 · gutter 20', cols: 8, margin: 32, gutter: 20, width: '72%' },
  { device: 'Mobile', spec: '4 col · margin 20 · gutter 16', cols: 4, margin: 20, gutter: 16, width: '34%' },
]

const spacing = [4, 8, 12, 16, 24, 32, 48, 64, 96]

const radii = [
  { name: 'none', value: '0', note: '로고와 브랜드 면, 섹션은 직각으로 둡니다.' },
  { name: 'sm', value: '6px', note: '버튼과 입력 필드처럼 손이 닿는 요소' },
  { name: 'md', value: '16px', note: '카드, 시트, 모달처럼 내용을 담는 그릇' },
  { name: 'pill', value: '999px', note: '태그와 상태 칩에만 씁니다.' },
]

const misuse = [
  { label: '늘리면 48.7° 계단 각도가 무너집니다', className: 'misuse--stretch' },
  { label: '기울이면 오르는 방향이 흐려집니다', className: 'misuse--rotate' },
  { label: '지정 외 색은 두 면의 대비를 깨뜨립니다', className: 'misuse--color' },
  { label: '떼어 놓으면 한 블록이 두 조각이 됩니다', className: 'misuse--split' },
  { label: '그림자는 1px 선의 정밀함을 뭉갭니다', className: 'misuse--shadow' },
  { label: '다른 서체는 IGNO의 목소리가 아닙니다', className: 'misuse--font' },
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
    <section className={dark ? 'chapter chapter--dark' : 'chapter'} id={id}>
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

export default function App() {
  const active = useActiveChapter()

  return (
    <div className="book">
      <aside className="book-nav">
        <a href="#top" className="nav-brand" aria-label="IGNO guidebook cover">
          <Lockup size={20} />
        </a>
        <nav aria-label="Guidebook chapters">
          <ul className="nav-list">
            {chapters.map((chapter) => (
              <li key={chapter.id}>
                <a href={`#${chapter.id}`} className={active === chapter.id ? 'is-active' : undefined}>
                  <span className="nav-no">{chapter.no}</span>
                  <span>{chapter.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="nav-meta">
          <span>Design System</span>
          <span>Guidebook v1.0</span>
        </div>
      </aside>

      <main className="book-main">
        <section className="cover" id="top">
          <div className="cover-top overline">
            <span>IGNO Design System</span>
            <span>Guidebook · Vol. 01</span>
            <span>2026</span>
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
              <p>
                신입 지원자가 처음 받은 업무 메일을 여는 장면을 떠올려 보세요. “주간 보고서, 금요일 17시까지.” 단 한
                줄인데도 어디서부터 손대야 할지 막막합니다. IGNO는 그 막막함을 첫 출근 전에 미리 겪어 보고, 한 단계씩 풀어
                가게 돕는 모의 업무 시스템입니다.
              </p>
              <p>
                이 가이드북은 IGNO의 화면과 문서, 마케팅 소재를 만드는 디자이너, 프런트엔드 개발자, 마케터를 위해
                썼습니다. 새 화면을 그리기 전에 관련된 장을 5분만 펼쳐 보세요. 색과 간격, 문장의 기준이 모두 여기에
                있습니다.
              </p>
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
          lede="취업 준비는 대개 결과만 묻습니다. 붙었는지, 떨어졌는지. 우리는 그 사이에 놓인 과정을 보여 주고 싶었습니다. 그래서 IGNO의 모든 화면은 사용자가 지금 몇 번째 계단에 서 있는지부터 알려 줍니다."
        >
          <div className="essence">
            <p className="essence-quote">
              <em>One step closer</em>
              <br />
              to real work.
            </p>
            <dl className="essence-facts">
              <div>
                <dt>Mission</dt>
                <dd>첫 출근 전에 누구나 일을 미리 해 볼 수 있게 합니다.</dd>
              </div>
              <div>
                <dt>Audience</dt>
                <dd>신입과 직무 전환 구직자가 중심이고, 이들을 돕는 커리어 코치와 채용 담당자가 함께 씁니다.</dd>
              </div>
              <div>
                <dt>Symbol</dt>
                <dd>세 칸의 계단은 하루하루 오르는 업무를, 원형 포털은 그 끝에서 열리는 실제 일터를 그립니다.</dd>
              </div>
            </dl>
          </div>

          <Block label="1.1 Principles" title="디자인 원칙">
            <div className="panel-grid grid-3">
              {principles.map((principle, index) => (
                <article className="principle" key={principle.en}>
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

          <Block
            label="1.2 Voice & tone"
            title="정확하고, 차분하고, 다정하게"
            intro="재촉하지 말고, 끝난 일과 다음에 할 일만 짧게 알려 주세요."
          >
            <div className="voice-grid">
              {voice.map((line) => (
                <div className="voice-row" key={line.do}>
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
          lede="첫 시안에서는 심벌이 글자보다 훨씬 커서 로고가 한쪽으로 쏠려 보였습니다. 심벌 높이를 글자 크기의 0.8배로 줄이고 두 요소를 차콜과 아이보리 면에 나눠 담자 비로소 균형이 잡혔습니다. 지금의 로고는 그렇게 맞붙은 하나의 블록입니다."
        >
          <Block label="2.1 Primary lockup" title="기본 로고">
            <div className="logo-hero">
              <Lockup size="clamp(56px, 8vw, 132px)" />
            </div>
            <div className="panel-grid grid-3">
              <figure className="anatomy">
                <div className="anatomy-stage">
                  <LogoMark className="anatomy-mark" />
                </div>
                <figcaption>
                  <strong>Symbol</strong>
                  <span>원형 포털로 오르는 3단 등각 계단</span>
                </figcaption>
              </figure>
              <figure className="anatomy">
                <div className="anatomy-stage">
                  <span className="anatomy-word">IGNO</span>
                </div>
                <figcaption>
                  <strong>Wordmark</strong>
                  <span>Bodoni Moda Italic, 자간 −8.5%</span>
                </figcaption>
              </figure>
              <figure className="anatomy">
                <div className="anatomy-stage">
                  <span className="anatomy-ground">
                    <span />
                    <span />
                  </span>
                </div>
                <figcaption>
                  <strong>Inverted ground</strong>
                  <span>차콜 면에 심벌을, 아이보리 면에 글자를 담습니다</span>
                </figcaption>
              </figure>
            </div>
          </Block>

          <Block
            label="2.2 Construction"
            title="심벌 구조"
            note="모든 수치는 260 × 260 원본 그리드 기준입니다."
            intro="모든 선은 계단 외곽 안쪽에 맞춰 긋고, 포털은 외곽선에 딱 맞춰 잘라 내세요."
          >
            <div className="panel-grid grid-2">
              <div className="construction-stage">
                <ConstructionMark className="construction-mark" />
              </div>
              <dl className="spec-list">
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
                  <dd>x 191.5 · 포털과 외벽이 만나는 선</dd>
                </div>
                <div>
                  <dt>Stroke ratio</dt>
                  <dd>2.4 / 260 ≈ 0.92%</dd>
                </div>
                <div>
                  <dt>Line finish</dt>
                  <dd>외곽 안쪽 정렬 · 모서리 돌출 0</dd>
                </div>
              </dl>
            </div>
          </Block>

          <Block
            label="2.3 Variations"
            title="배경별 사용"
            intro="밝은 배경에는 기본 로고를, 어두운 배경에는 반전 로고를 쓰세요."
          >
            <div className="panel-grid grid-2">
              <div className="variation">
                <div className="variation-stage">
                  <Lockup size={64} />
                </div>
                <span className="overline">Primary · 밝은 배경 위</span>
              </div>
              <div className="variation variation--dark">
                <div className="variation-stage">
                  <Lockup size={64} reverse />
                </div>
                <span className="overline">Reverse · 어두운 배경 위</span>
              </div>
              <div className="variation">
                <div className="variation-stage variation-symbols">
                  <LogoMark className="variation-symbol" />
                  <span className="symbol-tile">
                    <LogoMark />
                  </span>
                </div>
                <span className="overline">Symbol only · 가로 80px보다 좁은 자리</span>
              </div>
              <div className="variation">
                <div className="variation-stage">
                  <span className="anatomy-word">IGNO</span>
                </div>
                <span className="overline">Wordmark only · 같은 화면에 심벌이 이미 있을 때</span>
              </div>
            </div>
          </Block>

          <Block
            label="2.4 Clear space & size"
            title="여백과 최소 크기"
            intro="로고 둘레에 2X를 비우고, 가로 80px보다 좁은 자리에는 심벌만 놓으세요."
          >
            <div className="panel-grid grid-2">
              <div className="clearspace-stage">
                <div className="clearspace">
                  <Lockup size="1em" />
                  <span className="cs-label cs-label--top">2X</span>
                  <span className="cs-label cs-label--left">2X</span>
                </div>
                <p className="t-caption">X는 심벌 면의 안쪽 여백이고, 로고 둘레에는 적어도 2X를 비워 둡니다.</p>
              </div>
              <div className="min-sizes">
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

          <Block
            label="2.5 Misuse"
            title="잘못된 사용"
            intro="아래 중 하나라도 눈에 띄면 원본 파일로 바꿔 끼워 주세요."
          >
            <div className="panel-grid grid-3">
              {misuse.map((item) => (
                <div className="misuse" key={item.label}>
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
          lede="IGNO는 아이보리와 차콜, 두 색으로 말합니다. 화면 면적의 70%를 아이보리로 비워 두면 차콜 20%가 저절로 힘을 얻습니다. 남은 10% 가운데 기능색은 2%를 넘기지 않습니다."
        >
          <Block label="3.1 Core palette" title="기본 색상">
            <div className="panel-grid grid-2">
              <div className="swatch-primary swatch-primary--light" style={{ background: '#FDFBF7', color: '#141414' }}>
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
                    <dd>기본 배경과 워드마크 면</dd>
                  </div>
                </dl>
              </div>
              <div className="swatch-primary swatch-primary--dark" style={{ background: '#141414', color: '#FDFBF7' }}>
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
                    <dd>글자, 선, 심벌 면</dd>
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
                <div className="swatch-card" key={color.name}>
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

          <Block
            label="3.3 Functional"
            title="기능색"
            intro="기능색은 상태 칩처럼 작게만 쓰고, ‘승인’ 같은 글자를 꼭 함께 붙이세요."
          >
            <div className="panel-grid grid-3">
              {functional.map((color) => (
                <div className="swatch-card" key={color.name}>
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

          <Block
            label="3.4 Accessibility"
            title="명도 대비"
            intro="읽어야 하는 작은 글자는 대비 4.5 : 1을 넘는 Charcoal이나 Graphite로 쓰세요."
          >
            <div className="contrast-table">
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
        </Chapter>

        <Chapter
          id="type"
          no="04"
          kicker="Typography"
          title="한 가족의 세리프, 두 가지 굵기"
          lede="제목과 본문은 같은 세리프를 쓰고, 굵기만으로 위계를 나눕니다. 제목은 Bold로 단단하게, 본문은 Light로 가볍게 둡니다. DM Sans는 버튼과 라벨처럼 손으로 다루는 인터페이스 요소에만 남깁니다."
        >
          <Block label="4.1 Typefaces" title="서체">
            <div className="panel-grid grid-2">
              <div className="specimen">
                <div className="specimen-top">
                  <span className="overline">Display</span>
                  <span className="muted">Bodoni Moda · Noto Serif KR</span>
                </div>
                <span className="specimen-aa specimen-aa--serif">Aa</span>
                <p className="specimen-chars specimen-chars--serif">
                  ABCDEFGHIJKLMNOPQRSTUVWXYZ
                  <br />
                  abcdefghijklmnopqrstuvwxyz 0123456789
                </p>
              </div>
              <div className="specimen">
                <div className="specimen-top">
                  <span className="overline">Body</span>
                  <span className="muted">Noto Serif KR Light · Bodoni Moda</span>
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

          <Block
            label="4.2 Type scale"
            title="크기 체계"
            intro="새 크기를 만들기 전에 기존 일곱 단계로 해결되는지 먼저 확인하세요."
          >
            <div className="type-scale">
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
              <div className="rule">
                <span className="principle-no">A</span>
                <p>제목은 Bold, 본문은 같은 세리프의 Light로 씁니다. 버튼과 입력창처럼 작은 인터페이스 글자만 DM Sans로 둡니다.</p>
              </div>
              <div className="rule">
                <span className="principle-no">B</span>
                <p>이탤릭은 영문 강조나 핵심 문장 한 줄에만 씁니다. 한글은 기울이면 획이 뭉개지니 본문에는 쓰지 않습니다.</p>
              </div>
              <div className="rule">
                <span className="principle-no">C</span>
                <p>오버라인은 대문자에 자간 +20%로 고정합니다. 한 화면에 세 번을 넘기면 이정표가 아니라 소음이 됩니다.</p>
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
          lede="건축 도면에는 그림자가 없습니다. 선과 치수만으로 공간을 설명하죠. IGNO도 면을 나눌 때 그림자 대신 1px 선을 긋고, 모든 간격을 8의 배수로 맞춥니다."
        >
          <Block
            label="5.1 Grid"
            title="반응형 그리드"
            intro="카드와 이미지는 열 경계에서 시작해 열 경계에서 끝나게 놓으세요."
          >
            <div className="grid-demo">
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

          <Block
            label="5.2 Spacing"
            title="8pt 간격 체계"
            intro="간격은 8의 배수에서 고르고, 4px는 아이콘과 글자 사이에만 쓰세요."
          >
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
                <div className="radius-card" key={radius.name}>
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
                <span>섹션과 표를 나누는 기본 선</span>
              </div>
              <div>
                <span className="line-sample line-sample--ink" />
                <strong>Rule · 1px Charcoal</strong>
                <span>장 제목 아래와 강조할 카드 테두리</span>
              </div>
              <div>
                <span className="line-sample line-sample--dash" />
                <strong>Guide · 1px Dashed</strong>
                <span>측정선, 여백 표시, 비어 있는 상태</span>
              </div>
            </div>
          </Block>
        </Chapter>

        <Chapter
          id="components"
          no="06"
          kicker="Components"
          title="업무를 위한 인터페이스"
          lede="좋은 업무 도구는 눈에 띄기보다 손에 익습니다. IGNO의 컴포넌트에서 차콜은 행동을, 1px 선은 구조를, 기능색은 상태를 맡습니다. 이 세 가지 역할만 지키면 새로 만드는 컴포넌트도 IGNO답게 보입니다."
        >
          <Block
            label="6.1 Buttons"
            title="버튼"
            intro="버튼 문구는 ‘업무 시작하기’처럼 무슨 일이 일어나는지 알리는 동사로 쓰세요."
          >
            <div className="panel-grid grid-3">
              <div className="component-cell">
                <button className="btn btn-primary" type="button">
                  업무 시작하기 <ArrowIcon />
                </button>
                <button className="btn btn-primary btn-sm" type="button">
                  제출
                </button>
                <span className="overline muted">Primary · 한 화면에 하나</span>
              </div>
              <div className="component-cell">
                <button className="btn btn-secondary" type="button">
                  임시 저장
                </button>
                <button className="btn btn-secondary btn-sm" type="button" disabled>
                  비활성
                </button>
                <span className="overline muted">Secondary · 보조 행동</span>
              </div>
              <div className="component-cell">
                <button className="btn btn-ghost" type="button">
                  업무 지시서 보기 <ArrowIcon />
                </button>
                <span className="overline muted">Ghost · 이동과 링크</span>
              </div>
            </div>
          </Block>

          <Block
            label="6.2 Inputs & status"
            title="입력과 상태"
            intro="오류 문구는 무엇이 틀렸는지보다 어떻게 하면 되는지를 먼저 말하세요."
          >
            <div className="panel-grid grid-2">
              <div className="component-cell component-cell--stack">
                <label className="field">
                  <span>지원 직무</span>
                  <input className="input" defaultValue="마케팅 애널리스트" />
                  <small>선택한 직무에 맞춰 모의 업무를 구성합니다.</small>
                </label>
                <label className="field field--error">
                  <span>보고서 제목</span>
                  <input className="input" placeholder="예: 3월 캠페인 성과 요약" />
                  <small>제목을 적으면 바로 제출할 수 있어요.</small>
                </label>
              </div>
              <div className="component-cell component-cell--stack">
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
                    <p>김하늘 멘토가 보고서 2단계에 의견을 남겼어요.</p>
                  </div>
                </div>
              </div>
            </div>
          </Block>

          <Block
            label="6.3 Signature"
            title="계단형 진행 표시"
            intro="끝낸 단계는 채우고, 진행 중인 단계엔 빗금을, 남은 단계엔 선만 남기세요."
          >
            <div className="component-cell component-cell--stack">
              <StairProgress />
              <span className="overline muted">완료 · 진행 중 · 남은 단계</span>
            </div>
          </Block>
        </Chapter>

        <Chapter
          id="app-icon"
          dark
          no="07"
          kicker="App icon"
          title="손안의 포털"
          lede="홈 화면에서 IGNO 아이콘은 가로 60px 남짓한 자리에 놓입니다. 그 크기에서는 글자가 읽히지 않으니 워드마크를 빼고 심벌만 담았습니다. 기본은 아이보리 바탕이고, 다크 모드에서는 차콜 바탕으로 바꿉니다."
        >
          <div className="panel-grid grid-2">
            <div className="icon-stage">
              <AppIcon className="icon-master" />
              <span className="overline">Light · Default</span>
            </div>
            <div className="icon-stage">
              <AppIcon dark className="icon-master" />
              <span className="overline">Dark · Alternate</span>
            </div>
          </div>

          <Block
            label="7.1 Sizes"
            title="크기별 표현"
            intro="아이콘을 고칠 때는 가장 작은 36px에서 계단과 포털이 구분되는지 먼저 보세요."
          >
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

          <Block label="7.2 Specs" title="제작 사양">
            <dl className="panel-grid grid-4 icon-specs">
              <div>
                <dt>Master</dt>
                <dd>1024 × 1024 PNG</dd>
              </div>
              <div>
                <dt>Safe zone</dt>
                <dd>심벌을 중앙 80% 안에 둡니다.</dd>
              </div>
              <div>
                <dt>Corner</dt>
                <dd>iOS에는 모서리가 없는 정사각형을 올립니다. 둥근 모서리는 시스템이 입힙니다.</dd>
              </div>
              <div>
                <dt>Ground</dt>
                <dd>기본은 #FDFBF7, 다크 모드는 #141414입니다.</dd>
              </div>
            </dl>
          </Block>
        </Chapter>

        <Chapter
          id="applications"
          no="08"
          kicker="Applications"
          title="시스템이 닿는 곳"
          lede="명함 한 장에도 같은 규칙이 그대로 들어갑니다. 두 가지 색, 1px 선, 8의 배수 간격. 앞에서 읽은 기준이 실제로 어떻게 쓰이는지 여기서 확인해 보세요."
        >
          <div className="cards-stage">
            <div className="bcard bcard--front">
              <Lockup size={38} reverse />
            </div>
            <div className="bcard bcard--back">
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

        <footer className="book-footer">
          <Lockup size="clamp(48px, 7vw, 112px)" reverse />
          <p className="footer-copy">
            완벽한 화면을 한 번에 만들 필요는 없습니다. IGNO의 사용자들이 그렇듯, 우리도 한 계단씩 오르면 됩니다. 다음
            화면을 그릴 때 이 가이드북을 옆에 펼쳐 두세요. 기준이 손에 익는 순간, 당신이 만드는 화면 하나하나가 누군가의
            첫 출근을 조금 덜 두렵게 만들어 줍니다.
          </p>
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
