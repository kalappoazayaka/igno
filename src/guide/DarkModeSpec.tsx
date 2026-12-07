import ThemeToggle from '@/components/ThemeToggle'
import './dark-mode-spec.css'

const darkTokens = [
  { token: '--ivory', light: '#FDFBF7', dark: '#121110', role: '종이 → 밤의 종이' },
  { token: '--charcoal', light: '#141414', dark: '#F1ECE3', role: '잉크 → 밝은 잉크' },
  { token: '--mist', light: '#EBE9E4', dark: '#26231F', role: '보조 면' },
  { token: '--border', light: '#D8D5CE', dark: '#36322D', role: '1px 구분선' },
  { token: '--pass', light: '#2F5D46', dark: '#86C9A5', role: '승인 · 어두운 면에서는 밝게' },
  { token: '--light-warm-soft', light: '#FFF1DC', dark: '#2A2017', role: '아침 햇빛 → 낮은 스탠드' },
] as const

/** 3.5: one switch for every page, and the token map it flips. */
export function DarkModeSpec() {
  return (
    <div className="panel-grid grid-2">
      <div className="component-cell component-cell--stack glass" data-lit>
        <ThemeToggle size="md" label="다크 모드" />
        <p className="muted">
          소개 페이지, 워크스테이션, 이 가이드북이 같은 설정(<code>igno-theme</code>)을 씁니다. 한 곳에서 켜면 열려 있는
          다른 화면도 함께 바뀝니다. 처음에는 기기의 설정을 따릅니다.
        </p>
      </div>
      <dl className="spec-list token-list glass dark-map">
        {darkTokens.map((item) => (
          <div key={item.token}>
            <dt>{item.token}</dt>
            <dd>
              <span className="dark-map-chip" style={{ background: item.light }} aria-hidden="true" />
              {item.light}
              <span className="dark-map-arrow" aria-hidden="true">
                →
              </span>
              <span className="dark-map-chip" style={{ background: item.dark }} aria-hidden="true" />
              {item.dark}
              <span className="muted"> · {item.role}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
