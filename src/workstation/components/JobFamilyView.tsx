import { useEffect, useRef } from 'react'
import { ArrowRight } from 'lucide-react'
import { TRACK_LIST } from '@/workstation/data/scenarios'
import type { TrackCategory } from '@/workstation/types/simulation'

/** The two job families, in the order they are offered. */
export const JOB_FAMILIES: Array<{ id: TrackCategory; label: string }> = [
  { id: 'design', label: '디자인' },
  { id: 'sales', label: '영업 · 영업관리' },
]

export const tracksOf = (family: TrackCategory) => TRACK_LIST.filter((t) => (t.category ?? 'design') === family)

interface JobFamilyViewProps {
  serverStatus: { ok: boolean; ai: boolean } | null
  onPick: (family: TrackCategory) => void
}

/**
 * First step of clocking in: pick the job family. The sub-roles come next (OnboardingView).
 * The sales family runs on the PINEFROST design system, design on IGNO's own.
 */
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
        <p className="ws-prose lg:col-span-4">직무군을 고르면 회사와 세부 직무를 고를 수 있어요.</p>
      </section>

      <ul className="mt-12 grid gap-5 md:grid-cols-2" aria-label="직무군">
        {JOB_FAMILIES.map((family) => {
          const tracks = tracksOf(family.id)
          return (
            <li key={family.id} className="flex">
              <button type="button" onClick={() => onPick(family.id)} className="ws-track group w-full">
                <div className="ws-track-media">
                  <img src={tracks[0]?.heroImage} alt="" />
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <h2 className="font-serif-editorial text-[26px] font-bold leading-tight tracking-[-0.02em]">
                    {family.label}
                  </h2>
                  <ul className="mt-4 space-y-1.5 text-[14px] text-[var(--graphite)]">
                    {tracks.map((track) => (
                      <li key={track.id}>{track.title}</li>
                    ))}
                  </ul>
                  <span className="mt-auto inline-flex items-center gap-2 pt-6 text-[13px] font-medium text-[var(--charcoal)]">
                    세부 직무 {tracks.length}개
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </button>
            </li>
          )
        })}
      </ul>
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
