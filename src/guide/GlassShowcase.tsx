import { ArrowRight, ChevronLeft, ChevronRight, Save } from 'lucide-react'
import { useState } from 'react'
import ThemeToggle from '@/components/ThemeToggle'
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassCard,
  GlassSlideToConfirm,
  GlassTabs,
} from '@/components/liquid-glass'
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox'
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import './glass-showcase.css'

/** The amber of the morning key light: the one accent a glass control may carry. */
const AMBER = '#c9873a'
const PASS = '#2f5d46'

const tracks = [
  { value: 'marketing', label: '마케팅' },
  { value: 'data', label: '데이터' },
  { value: 'product', label: '서비스 기획' },
] as const
type Track = (typeof tracks)[number]['value']

/** 6.5: every Liquid Glass control the product uses, live, over the morning light it bends. */
export function GlassControls() {
  const [track, setTrack] = useState<Track>('data')
  const [mail, setMail] = useState(true)
  const [done, setDone] = useState(false)
  const [focus, setFocus] = useState(60)

  return (
    <div className="lg-stage">
      <span className="lg-stage-light" aria-hidden="true" />
      <div className="lg-stage-row">
        <GlassTabs aria-label="직군 고르기" options={tracks} value={track} onValueChange={setTrack} size="lg" />
        <GlassButtonGroup aria-label="보고서 단계 이동" size="lg" className="bg-[var(--ivory)] text-[var(--charcoal)]">
          <GlassButtonGroupItem reveal="이전 단계">
            <ChevronLeft aria-hidden="true" />
          </GlassButtonGroupItem>
          <GlassButtonGroupItem reveal="임시 저장">
            <Save aria-hidden="true" />
          </GlassButtonGroupItem>
          <GlassButtonGroupItem reveal="다음 단계">
            <ChevronRight aria-hidden="true" />
          </GlassButtonGroupItem>
        </GlassButtonGroup>
      </div>

      <div className="lg-stage-row lg-stage-row--split">
        <GlassCard className="lg-note rounded-2xl" live>
          <span className="overline">09:02 · 업무 메일</span>
          <strong>주간 보고서, 금요일 17시까지</strong>
          <p>결측치가 섞인 원본 데이터가 첨부되어 있어요.</p>
        </GlassCard>

        <div className="lg-controls">
          <Switch label="멘토 피드백 알림" size="md" color={AMBER} checked={mail} onChange={setMail} />
          <Checkbox label="체크리스트를 모두 확인했어요" size="md" color={PASS} checked={done} onChange={setDone} />
          <RangeSlider
            label="집중 시간"
            min={15}
            max={90}
            step={15}
            value={focus}
            onChange={setFocus}
            color={AMBER}
            showValue
          />
        </div>
      </div>

      <GlassSlideToConfirm
        className="lg-slide"
        onConfirm={() => new Promise((resolve) => setTimeout(resolve, 900))}
        pendingLabel="제출하는 중"
        successLabel="보고서를 제출했어요"
        fillClassName="bg-[#2f5d46] text-[#fdfbf7]"
        resetAfter={2400}
      >
        밀어서 보고서 제출하기
      </GlassSlideToConfirm>
    </div>
  )
}

/** 8.1: the product's buttons are Liquid Glass; a ghost link stays plain text. */
export function GlassButtons() {
  return (
    <div className="panel-grid grid-3">
      <div className="component-cell glass" data-lit>
        <GlassButton
          material="tinted"
          size="lg"
          className="bg-[var(--charcoal)] text-[var(--ivory)]"
          icon={<ArrowRight aria-hidden="true" />}
        >
          업무 시작하기
        </GlassButton>
        <GlassButton material="tinted" size="md" className="bg-[var(--charcoal)] text-[var(--ivory)]">
          제출
        </GlassButton>
        <span className="overline muted">Primary · 차콜 유리, 한 화면에 하나</span>
      </div>
      <div className="component-cell glass" data-lit>
        <GlassButton size="lg">임시 저장</GlassButton>
        <GlassButton size="md" disabled>
          비활성
        </GlassButton>
        <span className="overline muted">Secondary · 투명 유리, 보조 행동</span>
      </div>
      <div className="component-cell glass" data-lit>
        <button className="btn btn-ghost" type="button">
          업무 지시서 보기 <ArrowRight aria-hidden="true" size={16} />
        </button>
        <span className="overline muted">Ghost · 이동과 링크, 유리 없음</span>
      </div>
    </div>
  )
}

const darkTokens = [
  { token: '--ivory', light: '#FDFBF7', dark: '#121110', role: '종이 → 밤의 종이' },
  { token: '--charcoal', light: '#141414', dark: '#F1ECE3', role: '잉크 → 밝은 잉크' },
  { token: '--mist', light: '#EBE9E4', dark: '#26231F', role: '보조 면' },
  { token: '--border', light: '#D8D5CE', dark: '#36322D', role: '1px 구분선' },
  { token: '--pass', light: '#2F5D46', dark: '#86C9A5', role: '승인 · 어두운 면에서는 밝게' },
  {
    token: '--light-warm-soft',
    light: '#FFF1DC',
    dark: '#2A2017',
    role: '아침 햇빛 → 낮은 스탠드',
  },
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
