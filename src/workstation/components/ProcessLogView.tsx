import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { StatusChip } from '@/workstation/components/IgnoBrand'
import type { DesignerTrack, SimulationSession } from '@/workstation/types/simulation'
import { formatClockTimestamp } from '@/workstation/utils/image'
import { SplitText } from '@/workstation/components/SplitText'

interface ProcessLogViewProps {
  track: DesignerTrack
  session: SimulationSession
  allTasksDone: boolean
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
  SKIP: '단계 건너뜀',
  SETTING: '난이도 변경',
  IGNIUM: '인증 발급',
}

export function ProcessLogView({
  track,
  session,
  allTasksDone,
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
    <div className="igno-enter ws-shell pb-24 pt-10 md:pt-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToWorkspace}
          className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--muted)] transition-colors hover:text-[var(--charcoal)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>하던 과제로 돌아가기</span>
        </button>

        {allTasksDone && (
          <button type="button" onClick={onOpenIgnium} className="igno-btn igno-btn--primary igno-btn--sm">
            <span>퇴근 보고서 열기</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <section className="mt-7 md:mt-8">
        <span className="igno-overline">과정 기록</span>
        <h1 className="ws-display mt-4">
          <SplitText text="오늘 한 일" />
        </h1>
        <p className="ws-prose mt-4 max-w-2xl">
          {session.candidateName} 님이 {track.company}에서 확인하고 조율한 순서를 시간대로 기록했습니다. 기록은 서버가
          일이 일어난 순간에 남긴 것이라 화면에서 고칠 수 없고, 직접 남긴 메모는 ‘내 메모’로 따로 표시돼요.
        </p>

        {/* Summary Metric Strip */}
        <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--border)] md:grid-cols-4">
          {[
            { label: '기록', value: `${session.logs.length}` },
            { label: '제출', value: `${totalSubmissions}` },
            { label: '고쳐서 다시 낸 횟수', value: `${totalRevisions}` },
            { label: '팀장에게 한 질문', value: `${totalQuestions}` },
          ].map((stat) => (
            <div key={stat.label} className="bg-[var(--ivory)] p-4 sm:p-5">
              <div className="text-[11px] text-[var(--muted)] sm:text-[11.5px]">{stat.label}</div>
              <div className="ws-num mt-2 text-[34px] leading-none text-[var(--charcoal)]">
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
                  <span>{log.source === 'candidate' ? '내 메모' : (CATEGORY_LABELS[log.category] ?? log.category)}</span>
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
              <tr className="border-b border-[var(--border)] text-[12px] tracking-normal text-[var(--muted)]">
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
                    {log.source === 'candidate' ? '내 메모' : (CATEGORY_LABELS[log.category] ?? log.category)}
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
