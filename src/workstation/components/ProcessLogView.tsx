import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { StatusChip } from '@/workstation/components/IgnoBrand'
import type { DesignerTrack, SimulationSession } from '@/workstation/types/simulation'
import { formatClockTimestamp } from '@/workstation/utils/image'

interface ProcessLogViewProps {
  track: DesignerTrack
  session: SimulationSession
  allTasksPassed: boolean
  onBackToWorkspace: () => void
  onOpenIgnium: () => void
}

const CATEGORY_LABELS: Record<string, string> = {
  CLOCK_IN: '출근 기록',
  BRIEF: '브리프 열람',
  QUESTION: '팀장 질의',
  SUBMIT: '시안 제출',
  REVIEW: '팀장 판정',
  TWIST: '돌발 대응',
  IGNIUM: '인증 발급',
}

export function ProcessLogView({
  track,
  session,
  allTasksPassed,
  onBackToWorkspace,
  onOpenIgnium,
}: ProcessLogViewProps) {
  const totalSubmissions = Object.values(session.submissions).reduce((acc, arr) => acc + arr.length, 0)
  const totalRevisions = Object.values(session.submissions).reduce(
    (acc, arr) => acc + arr.filter((s) => s.review.verdict === 'REVISE').length,
    0,
  )
  const totalQuestions = Object.values(session.chatByTask).reduce(
    (acc, arr) => acc + arr.filter((c) => c.role === 'candidate').length,
    0,
  )

  return (
    <div className="igno-enter mx-auto w-full max-w-[1600px] px-4 pb-20 pt-6 md:px-8 md:pb-24 md:pt-10 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--charcoal)] pb-4">
        <button type="button" onClick={onBackToWorkspace} className="igno-btn igno-btn--secondary igno-btn--sm">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>워크스페이스로 돌아가기</span>
        </button>

        {allTasksPassed && (
          <button type="button" onClick={onOpenIgnium} className="igno-btn igno-btn--primary igno-btn--sm">
            <span>18:00 IGNIUM 인증서 보기</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <section className="mt-7 md:mt-8">
        <span className="igno-overline">PROCESS OVER OUTPUT · REALTIME AUDIT LOG</span>
        <h1 className="igno-display-l mt-2">
          타임스탬프 <span className="font-bold">과정 로그</span>
        </h1>
        <p className="mt-3 max-w-2xl text-[14px] text-[var(--graphite)] md:text-[14.5px]">
          {session.candidateName} 사원 · {track.title} ({track.company}) 모의근무 중 발생한 모든 판단,
          팀장 질의, 수정·재제출, 랜덤 돌발 대응 기록이 불변 순서로 누적됩니다.
        </p>

        {/* Summary Metric Strip */}
        <div className="mt-7 grid grid-cols-2 gap-px border border-[var(--border)] bg-[var(--border)] md:mt-8 md:grid-cols-4">
          {[
            { label: '총 과정 로그', value: `${session.logs.length}건` },
            { label: '과제 제출 횟수', value: `${totalSubmissions}회` },
            { label: '수정 요청(REVISE) 대응', value: `${totalRevisions}회` },
            { label: '팀장 실시간 질의', value: `${totalQuestions}회` },
          ].map((stat) => (
            <div key={stat.label} className="bg-[var(--ivory)] p-4 sm:p-5">
              <div className="text-[11px] text-[var(--muted)] sm:text-[11.5px]">{stat.label}</div>
              <div className="tabular-nums font-serif-editorial mt-1.5 text-2xl font-bold text-[var(--charcoal)] sm:text-3xl">
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Stacked Card List (<md) */}
        <div className="mt-8 divide-y divide-[var(--border)] border-y border-[var(--charcoal)] md:hidden">
          {session.logs.map((log) => (
            <div key={log.id} className="py-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11.5px] text-[var(--muted)]">
                  <span className="tabular-nums font-semibold text-[var(--charcoal)]">{log.virtualTime}</span>
                  <span>·</span>
                  <span className="tabular-nums">{formatClockTimestamp(log.timestamp)}</span>
                  <span>·</span>
                  <span>{CATEGORY_LABELS[log.category] ?? log.category}</span>
                </div>
                {log.status && (
                  <StatusChip
                    status={log.status}
                    label={
                      log.status === 'PASS'
                        ? '승인'
                        : log.status === 'REVISE'
                          ? '수정'
                          : '진행'
                    }
                  />
                )}
              </div>
              <div className="mt-1 text-[11.5px] font-medium text-[var(--muted)]">{log.stageLabel}</div>
              <div className="mt-1 text-[13.5px] font-semibold text-[var(--charcoal)]">{log.title}</div>
              <div className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">{log.detail}</div>
            </div>
          ))}
        </div>

        {/* Desktop Chronological Architectural Log Table (md+) */}
        <div className="mt-10 hidden overflow-x-auto border-t border-[var(--charcoal)] md:block">
          <table className="w-full min-w-[680px] border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                <th className="py-3 pr-4 font-medium">가상 시각</th>
                <th className="py-3 pr-4 font-medium">실제 기록</th>
                <th className="py-3 pr-4 font-medium">단계</th>
                <th className="py-3 pr-4 font-medium">유형</th>
                <th className="py-3 pr-4 font-medium">행동 및 상세 내용</th>
                <th className="py-3 font-medium">판정</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {session.logs.map((log) => (
                <tr key={log.id} className="align-top">
                  <td className="tabular-nums py-3.5 pr-4 font-semibold text-[var(--charcoal)]">
                    {log.virtualTime}
                  </td>
                  <td className="tabular-nums py-3.5 pr-4 text-[12px] text-[var(--muted)]">
                    {formatClockTimestamp(log.timestamp)}
                  </td>
                  <td className="py-3.5 pr-4 text-[12.5px] text-[var(--graphite)]">{log.stageLabel}</td>
                  <td className="py-3.5 pr-4 text-[12px] font-medium text-[var(--muted)]">
                    {CATEGORY_LABELS[log.category] ?? log.category}
                  </td>
                  <td className="py-3.5 pr-4">
                    <div className="font-medium text-[var(--charcoal)]">{log.title}</div>
                    <div className="mt-0.5 text-[12.5px] text-[var(--muted)]">{log.detail}</div>
                  </td>
                  <td className="py-3.5">
                    {log.status ? (
                      <StatusChip
                        status={log.status}
                        label={
                          log.status === 'PASS'
                            ? '승인'
                            : log.status === 'REVISE'
                              ? '수정'
                              : '진행'
                        }
                      />
                    ) : (
                      <span className="text-[12px] text-[var(--stone)]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
