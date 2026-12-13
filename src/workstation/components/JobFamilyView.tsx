import { TRACK_LIST } from '@/workstation/data/scenarios'
import { TRACK_GUIDES } from '@/workstation/data/trackGuide'
import type { TrackCategory } from '@/workstation/types/simulation'

/** The job families, in the order they are offered. */
export const JOB_FAMILIES: Array<{ id: TrackCategory; label: string; summary: string }> = [
  { id: 'design', label: '디자인', summary: 'UX·UI · 브랜드 · 콘텐츠' },
  { id: 'sales', label: '영업 · 영업관리', summary: 'B2B 솔루션 · 유통/리테일' },
  { id: 'admin', label: '경영 · 사무', summary: '총무 · 재무 · 인사 · FP&A' },
  { id: 'marketing', label: '마케팅 · 광고', summary: '브랜드 · CRM · 대행사 · 퍼포먼스' },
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

interface FamilyCategoryGridProps {
  activeFamily: TrackCategory | null
  onSelect: (family: TrackCategory | null) => void
  controlsId: string
}

/** Top-level category buttons: only the categories appear until one is picked. */
export function FamilyCategoryGrid({ activeFamily, onSelect, controlsId }: FamilyCategoryGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4" role="group" aria-label="직무 카테고리">
      {JOB_FAMILIES.map((family) => {
        const count = tracksOf(family.id).length
        const isOpen = activeFamily === family.id
        return (
          <button
            key={family.id}
            type="button"
            data-family={family.id}
            aria-expanded={isOpen}
            aria-controls={controlsId}
            onClick={() => onSelect(isOpen ? null : family.id)}
            className="ws-family-cat"
          >
            <span className="flex w-full items-center justify-between gap-3">
              <span className="ws-family-title font-serif-editorial text-[21px] font-bold leading-tight tracking-[-0.02em]">
                {family.label}
              </span>
              <span className="ws-family-cat-toggle" aria-hidden="true">
                {isOpen ? '−' : '+'}
              </span>
            </span>
            <span className="text-[13px] leading-snug text-[var(--muted)]">{family.summary}</span>
            <span className="mt-auto pt-2 text-[12px] tabular-nums text-[var(--stone)]">세부 직무 {count}개</span>
          </button>
        )
      })}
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
