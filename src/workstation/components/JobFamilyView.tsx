import { ArrowRight } from 'lucide-react'
import { TRACK_LIST } from '@/workstation/data/scenarios'
import { TRACK_GUIDES } from '@/workstation/data/trackGuide'
import type { TrackCategory } from '@/workstation/types/simulation'

/** The job families, in the order they are offered. */
export const JOB_FAMILIES: Array<{ id: TrackCategory; label: string; summary: string }> = [
  { id: 'design', label: '디자인', summary: '화면, 브랜드, 커머스 배너를 만드는 일' },
  { id: 'sales', label: '영업 · 영업관리', summary: '고객사와 거래처를 맡아 숫자로 설득하는 일' },
  { id: 'admin', label: '경영 · 사무', summary: '회사의 돈, 사람, 문서를 규정대로 챙기는 일' },
  { id: 'marketing', label: '마케팅 · 광고', summary: '광고 성과를 확인하고 법 안에서 알리는 일' },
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

/** Full-width family rows that shrink horizontally into a rail once one is picked. */
export function FamilyCategoryGrid({ activeFamily, onSelect, controlsId }: FamilyCategoryGridProps) {
  return (
    <div className="ws-family-list" role="group" aria-label="직무군">
      {JOB_FAMILIES.map((family, index) => {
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
            className="ws-family-row"
          >
            <span className="ws-family-row-num ws-num" aria-hidden="true">
              0{index + 1}
            </span>
            <span className="ws-family-row-main">
              <span className="ws-family-title ws-family-row-title font-serif-editorial font-bold">
                {family.label}
              </span>
              <span className="ws-family-row-desc">{family.summary}</span>
            </span>
            <span className="ws-family-row-tail">
              <span className="ws-family-row-count tabular-nums">세부 직무 {count}개</span>
              <span className="ws-family-row-count-short tabular-nums" aria-hidden="true">
                {count}
              </span>
              <span className="ws-family-row-arrow" aria-hidden="true">
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </span>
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
