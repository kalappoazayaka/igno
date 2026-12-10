import '../pinefrost-tokens.css'
import './pinefrost-spec.css'

/* Chapter 11: PINEFROST, the sales job family's design system, next to IGNO's. */

const compare = [
  { item: '쓰는 곳', igno: '디자인 직무군', pf: '영업 직무군' },
  { item: '바탕', igno: 'Ivory #FDFBF7', pf: 'Frost #F1F4F4' },
  { item: '강조', igno: 'Charcoal #141414', pf: 'Pine #1B4F4B' },
  { item: '진행 표시', igno: 'Active #C26D1F', pf: 'Pine, 신호는 Ember 점' },
  { item: '재질', igno: '서리 유리', pf: '유리 + 돌출 · 눌림' },
  { item: '빛', igno: '오른쪽 위', pf: '왼쪽 위 135°' },
  { item: '모서리', igno: '카드 16 · 버튼 6', pf: '카드 28 · 버튼 알약' },
  { item: '글꼴', igno: 'Newsreader · DM Sans · Noto', pf: 'IGNO와 같음' },
] as const

const ramps = [
  {
    name: 'Pine',
    role: '활성 · 선택',
    steps: [
      ['50', '#EFF5F4'], ['100', '#DDEAE8'], ['200', '#C7E0DC'], ['300', '#8DB5B0'], ['400', '#5E9690'],
      ['500', '#3E7A75'], ['600', '#2A6460'], ['700', '#1B4F4B'], ['800', '#163E3D'], ['900', '#102F2E'],
      ['950', '#0A1F1E'],
    ],
    base: '700',
  },
  {
    name: 'Frost',
    role: '바탕 · 유리 · 글자',
    steps: [
      ['0', '#FFFFFF'], ['50', '#F7F9F9'], ['100', '#F1F4F4'], ['200', '#E8ECEB'], ['300', '#D9DFDE'],
      ['400', '#B9C2C1'], ['500', '#8A9493'], ['600', '#5E6867'], ['700', '#4A5453'], ['800', '#2E3636'],
      ['900', '#17201F'],
    ],
    base: '100',
  },
  {
    name: 'Basalt',
    role: '반전 · 야간',
    steps: [
      ['400', '#6B7173'], ['500', '#4B5153'], ['600', '#383D3F'], ['700', '#2E3234'], ['800', '#272B2C'],
      ['900', '#1B1E1F'], ['950', '#0F1414'],
    ],
    base: '800',
  },
  {
    name: 'Ember',
    role: '신호 점',
    steps: [
      ['50', '#FFF5EC'], ['100', '#FDE6D2'], ['200', '#FBCFA8'], ['300', '#F7B076'], ['400', '#F49D55'],
      ['500', '#F08C3D'], ['600', '#D9701F'], ['700', '#B05817'],
    ],
    base: '500',
  },
] as const

const materials = [
  { name: 'Frost Glass', role: '패널 · 카드', className: 'pf-m-glass' },
  { name: 'Frost Stone', role: '버튼 · 손잡이', className: 'pf-m-stone' },
  { name: 'Well', role: '입력 · 트랙', className: 'pf-m-well' },
  { name: 'Pine Enamel', role: '활성 · 선택', className: 'pf-m-pine' },
  { name: 'Basalt Glass', role: '반전 · 야간', className: 'pf-m-basalt' },
  { name: 'Ember Bead', role: '신호 점', className: 'pf-m-ember' },
] as const

const elevations = [
  { level: 'E−1', name: 'Well', role: '눌린 상태' },
  { level: 'E0', name: 'Flat', role: '구분선' },
  { level: 'E1', name: 'Rest', role: '목록 · 칩' },
  { level: 'E2', name: 'Raised', role: '버튼' },
  { level: 'E3', name: 'Float', role: '카드' },
  { level: 'E4', name: 'Overlay', role: '시트 · 팝오버' },
] as const

export const pinefrostRules = [
  { no: '01', body: '빛은 왼쪽 위 하나. 하이라이트는 위에, 그림자는 오른쪽 아래에 둡니다.' },
  { no: '02', body: 'Pine은 지금 진행 중인 것 하나에만 씁니다.' },
  { no: '03', body: 'Ember는 점으로만 씁니다. 면을 칠하지 않습니다.' },
  { no: '04', body: '유리 카드 안에는 돌출 버튼까지만 둡니다. 유리를 겹쳐 쌓지 않습니다.' },
] as const

export function PinefrostCompare() {
  return (
    <div className="pf-compare" role="table" aria-label="IGNO와 PINEFROST 비교">
      <div className="pf-compare-row pf-compare-head" role="row">
        <span role="columnheader" />
        <span role="columnheader">IGNO</span>
        <span role="columnheader">PINEFROST</span>
      </div>
      {compare.map((row) => (
        <div className="pf-compare-row" role="row" key={row.item}>
          <span role="rowheader">{row.item}</span>
          <span role="cell">{row.igno}</span>
          <span role="cell">{row.pf}</span>
        </div>
      ))}
    </div>
  )
}

export function PinefrostRamps() {
  return (
    <div className="pf-scope pf-ramps">
      <div className="pf-ratio" aria-label="Frost 72%, Pine 18%, Basalt 7%, Ember 3%">
        <span style={{ flexGrow: 72 }}>Frost 72</span>
        <span style={{ flexGrow: 18 }}>Pine 18</span>
        <span style={{ flexGrow: 7 }}>7</span>
        <span style={{ flexGrow: 3 }} />
      </div>
      {ramps.map((ramp) => (
        <div className="pf-ramp" key={ramp.name}>
          <div className="pf-ramp-name">
            <strong>{ramp.name}</strong>
            <span>{ramp.role}</span>
          </div>
          <ol className="pf-ramp-steps">
            {ramp.steps.map(([step, hex]) => (
              <li key={step} className={step === ramp.base ? 'is-base' : undefined}>
                <span className="pf-chip" style={{ background: hex }} />
                <span className="pf-step">{step}</span>
                <span className="pf-hex">{hex}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  )
}

export function PinefrostMaterials() {
  return (
    <div className="pf-scope pf-stage pf-grid-6">
      {materials.map((m) => (
        <div className="pf-cell" key={m.name}>
          <span className={`pf-m ${m.className}`} aria-hidden="true" />
          <strong>{m.name}</strong>
          <span>{m.role}</span>
        </div>
      ))}
    </div>
  )
}

export function PinefrostControls() {
  return (
    <div className="pf-scope pf-stage pf-controls">
      <button type="button" className="pf-btn pf-btn--pine">
        출근하기
      </button>
      <button type="button" className="pf-btn pf-btn--stone">
        로그인
      </button>
      <div className="pf-seg" role="group" aria-label="세그먼트 예시">
        <span className="is-on">오전</span>
        <span>오후</span>
      </div>
      <span className="pf-input">이름 입력</span>
      <span className="pf-switch is-on" aria-hidden="true">
        <i />
      </span>
      <span className="pf-pill">
        <i aria-hidden="true" />
        진행 중
      </span>
    </div>
  )
}

export function PinefrostElevation() {
  return (
    <div className="pf-scope pf-stage pf-grid-6">
      {elevations.map((e, i) => (
        <div className="pf-cell" key={e.level}>
          <span className={`pf-e pf-e--${i}`} aria-hidden="true" />
          <strong>
            {e.level} {e.name}
          </strong>
          <span>{e.role}</span>
        </div>
      ))}
    </div>
  )
}
