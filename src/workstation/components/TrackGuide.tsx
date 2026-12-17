import { useId, useState, type ReactNode } from 'react'
import { ChevronDown, Clock } from 'lucide-react'
import {
  DEMAND_LABELS,
  EXAM_MINUTES,
  formatMinutes,
  type TrackDemands,
  type TrackGuide,
  type TrackTier,
} from '@/workstation/data/trackGuide'

/** Three steps for 입문 / 중급 / 심화, drawn like the IGNO stairs. */
export function TierMark({ tier, label }: { tier: TrackTier; label: string }) {
  return (
    <span className="ws-tier" data-tier={tier}>
      <span className="ws-tier-steps" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span key={step} data-on={step <= tier} />
        ))}
      </span>
      <span>
        <span className="sr-only">난이도 </span>
        {label}
      </span>
    </span>
  )
}

export function TimeMark({ guide, prefix = '약 ' }: { guide: TrackGuide; prefix?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      <span>
        <span className="sr-only">예상 소요 시간 </span>
        {prefix}
        {formatMinutes(guide)}
      </span>
    </span>
  )
}

/** The row on a track card: tier and minutes. */
export function TrackFacts({ guide }: { guide: TrackGuide }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-[var(--graphite)]">
      <TierMark tier={guide.tier} label={guide.tierLabel} />
      <TimeMark guide={guide} />
    </div>
  )
}

function DemandBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="grid grid-cols-[4.75rem_1fr] items-center gap-3">
      <dt className="text-[12px] text-[var(--muted)]">{label}</dt>
      <dd className="ws-demand" role="img" aria-label={`${label} ${value}/5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} data-on={n <= value} />
        ))}
      </dd>
    </div>
  )
}

/** A pass section folded to one line; pressing the line opens it. */
function PassFold({
  title,
  summary,
  children,
}: {
  title: string
  summary: ReactNode
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className="border-b border-[var(--border)]">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 py-3 text-left text-[12.5px] text-[var(--charcoal)]"
      >
        <span className="w-14 shrink-0 font-medium">{title}</span>
        <span className="min-w-0 flex-1 text-[var(--graphite)]">{summary}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--muted)] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div id={id} className="pb-4">
          {children}
        </div>
      )}
    </div>
  )
}

/** On the employee pass: the tier and the day's schedule, each folded until pressed. */
export function TrackBreakdown({ guide, leadName }: { guide: TrackGuide; leadName: string }) {
  const workMinutes = guide.tasks.reduce((sum, t) => sum + t.minutes, 0)
  return (
    <section aria-label="난이도와 스케줄" className="mt-6 border-t border-[var(--border)]">
      <PassFold title="난이도" summary={<TierMark tier={guide.tier} label={guide.tierLabel} />}>
        {guide.why && <p className="text-[12.5px] leading-relaxed text-[var(--graphite)]">{guide.why}</p>}
        <dl className="mt-3 space-y-2">
          {(Object.keys(DEMAND_LABELS) as Array<keyof TrackDemands>).map((key) => (
            <DemandBar key={key} label={DEMAND_LABELS[key]} value={guide.demands[key]} />
          ))}
        </dl>
      </PassFold>

      <PassFold
        title="스케줄"
        summary={
          <span className="inline-flex flex-wrap items-center gap-x-2">
            <TimeMark guide={guide} prefix="과제 " />
            <span className="text-[var(--muted)]">· 시험 + 과제 {guide.tasks.length}개</span>
          </span>
        }
      >
        <ol className="space-y-2 text-[13px] text-[var(--graphite)]">
          <li className="flex items-baseline gap-3">
            <span className="ws-num w-11 shrink-0 text-[12.5px] text-[var(--stone)]">시험</span>
            <span className="min-w-0 flex-1">입사시험 5문항 · 점수별 LV.1–4 배정</span>
            <span className="shrink-0 tabular-nums text-[12px] text-[var(--muted)]">{EXAM_MINUTES}분</span>
          </li>
          {guide.tasks.map((task) => (
            <li key={task.id} className="flex items-baseline gap-3">
              <span className="ws-num w-11 shrink-0 text-[12.5px] text-[var(--stone)]">
                {task.isTwist ? '돌발' : task.timeSlot}
              </span>
              <span className="min-w-0 flex-1">{task.label}</span>
              <span className="shrink-0 tabular-nums text-[12px] text-[var(--muted)]">약 {task.minutes}분</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-[12px] leading-relaxed text-[var(--muted)]">
          {leadName} 팀장 과제 {guide.tasks.length}개를 한 번에 통과하면 약 {workMinutes}분이에요. 다시 내면 더
          걸려요. 채점 난이도는 출근할 때 한 번 정하면 바꿀 수 없어요. 수정 요청을 받은 과제는 건너뛸 수 있어요.
        </p>
      </PassFold>
    </section>
  )
}
