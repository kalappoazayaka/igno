import { useEffect, useRef } from 'react'
import { ArrowRight } from 'lucide-react'
import { TRACK_LIST } from '@/workstation/data/scenarios'
import { CardSlider } from '@/workstation/components/CardSlider'
import { TimeMark, TierMark } from '@/workstation/components/TrackGuide'
import { TRACK_GUIDES, formatMinutes, getFamilyGuide } from '@/workstation/data/trackGuide'
import type { TrackCategory } from '@/workstation/types/simulation'

/** The job families, in the order they are offered. */
export const JOB_FAMILIES: Array<{ id: TrackCategory; label: string }> = [
  { id: 'design', label: '디자인' },
  { id: 'sales', label: '영업 · 영업관리' },
  { id: 'admin', label: '경영 · 사무' },
  { id: 'marketing', label: '마케팅 · 광고' },
]

/** A family's sub-roles, easiest first: by tier (입문 → 중급 → 심화), then by expected minutes. */
export const tracksOf = (family: TrackCategory) =>
  TRACK_LIST.filter((t) => (t.category ?? 'design') === family)
    .map((t, i) => ({ t, i }))
    .sort((a, b) => {
      const ga = TRACK_GUIDES[a.t.id]
      const gb = TRACK_GUIDES[b.t.id]
      return ga.tier - gb.tier || ga.minMinutes - gb.minMinutes || a.i - b.i
    })
    .map(({ t }) => t)

interface JobFamilyViewProps {
  serverStatus: { ok: boolean; ai: boolean } | null
  onPick: (family: TrackCategory) => void
}

/** First step of clocking in: pick the job family. The sub-roles come next (OnboardingView). */
export function JobFamilyView({ serverStatus, onPick }: JobFamilyViewProps) {
  const openingRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  // 3D planet only where the opening has room for it (desktop); loaded after first paint.
  useEffect(() => {
    const opening = openingRef.current
    const stage = stageRef.current
    if (!opening || !stage || !window.matchMedia('(min-width: 1024px)').matches) return
    let handle: { destroy(): void } | null = null
    let cancelled = false
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200))
    idle(() => {
      void import('@/site/scene/heroScene').then(({ mountHeroScene }) => {
        if (cancelled) return
        handle = mountHeroScene(stage, opening, { anchor: null, width: 240, at: [0.53, 0.5] })
        if (handle) opening.classList.add('has-stage')
      })
    })
    return () => {
      cancelled = true
      handle?.destroy()
    }
  }, [])

  return (
    <div className="igno-enter ws-shell pb-24 pt-10 md:pt-16">
      <ServerNotice serverStatus={serverStatus} />

      <section
        ref={openingRef}
        className="ws-opening grid gap-8 border-b border-[var(--border)] pb-12 lg:grid-cols-12 lg:items-end"
      >
        <div ref={stageRef} className="ws-stage" aria-hidden="true" />
        <div className="lg:col-span-8">
          <span className="igno-overline">첫 출근</span>
          <h1 className="ws-display mt-4">
            어떤 일로
            <br />
            출근할까요?
          </h1>
        </div>
        <p className="ws-prose lg:col-span-4">
          직무군을 고르면 회사와 세부 직무를 고를 수 있어요. 직무마다 난이도와 예상 시간이 달라요. 처음이라면
          입문부터 해 보세요.
        </p>
      </section>

      <div className="mt-12">
        <CardSlider label="직무군" wide>
          {JOB_FAMILIES.map((family) => {
            const tracks = tracksOf(family.id)
            return (
              <button
                key={family.id}
                type="button"
                onClick={() => onPick(family.id)}
                className="ws-track group w-full"
                data-family={family.id}
              >
                <div className="ws-track-media">
                  <img src={tracks[0]?.heroImage} alt="" />
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <h2 className="ws-family-title font-serif-editorial text-[26px] font-bold leading-tight tracking-[-0.02em]">
                    {family.label}
                  </h2>
                  <ul className="mt-4 space-y-2.5 text-[14px] text-[var(--graphite)]">
                    {tracks.map((track) => {
                      const guide = TRACK_GUIDES[track.id]
                      return (
                        <li key={track.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                          <span>{track.title}</span>
                          <span className="flex items-center gap-3 text-[12px]">
                            <TierMark tier={guide.tier} label={guide.tierLabel} />
                            <TimeMark guide={guide} prefix="" />
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                  <span className="mt-auto inline-flex items-center gap-2 pt-6 text-[13px] font-medium text-[var(--charcoal)]">
                    세부 직무 {tracks.length}개 · 과제 {formatMinutes(getFamilyGuide(tracks))}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </button>
            )
          })}
        </CardSlider>
      </div>
    </div>
  )
}

/** The workday runs on the server: say so when it cannot be reached or the AI lead is off. */
export function ServerNotice({ serverStatus }: { serverStatus: { ok: boolean; ai: boolean } | null }) {
  if (serverStatus && !serverStatus.ok) {
    return (
      <p className="ws-note ws-note--pending mb-10">
        <span>서버에 연결하지 못했어요. 잠시 후 새로 고침해 주세요.</span>
      </p>
    )
  }
  if (serverStatus?.ok && !serverStatus.ai) {
    return (
      <p className="ws-note mb-10">
        <span>AI 팀장 코멘트가 잠시 멈췄어요. 채점은 그대로 진행돼요.</span>
      </p>
    )
  }
  return null
}
