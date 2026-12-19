import { useState } from 'react'
import { AlertTriangle, ArrowLeft, Award, Copy, Printer, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react'
import { IgnoLockup, StatusChip } from '@/workstation/components/IgnoBrand'
import { getDifficultyMode, getLevelProfile } from '@/workstation/data/entranceExam'
import { computeSalesCertificateMetrics } from '@/workstation/data/salesData'
import { computeAdminCertificateMetrics } from '@/workstation/data/adminTracks'
import { computeMarketingCertificateMetrics } from '@/workstation/data/marketingTracks'
import type { CompetencyScores, DesignerTrack, SimulationSession } from '@/workstation/types/simulation'
import { formatClockTimestamp } from '@/workstation/utils/image'
import { certificateVerifyUrl } from '@/workstation/services/api'

/** One cell of the certificate's figures: a single figure, or the four competency scores side by side. */
interface CertCell {
  label: string
  value?: string | number
  sub?: string
  wide?: boolean
  scores?: { label: string; value: number }[]
}

interface IgniumReportViewProps {
  track: DesignerTrack
  session: SimulationSession
  averageScores: CompetencyScores
  twistTimeLabel: string
  isGenerating: boolean
  generateError: { message: string; detail?: string } | null
  onRetryGenerate: () => void
  onBackToWorkspace: () => void
  onResetTrack: () => void
}

export function IgniumReportView({
  track,
  session,
  averageScores,
  twistTimeLabel,
  isGenerating,
  generateError,
  onRetryGenerate,
  onBackToWorkspace,
  onResetTrack,
}: IgniumReportViewProps) {
  const report = session.igniumReport
  const totalAttempts = Object.values(session.submissions).reduce((acc, s) => acc + s.length, 0)
  const revisionCount = Object.values(session.submissions).reduce(
    (acc, s) => acc + s.filter((item) => item.review.verdict === 'REVISE').length,
    0,
  )
  const questionCount = Object.values(session.chatByTask).reduce(
    (acc, c) => acc + c.filter((m) => m.role === 'candidate').length,
    0,
  )
  const overallAvg = Math.round(
    (averageScores.problemDefinition +
      averageScores.visualCraft +
      averageScores.designRationale +
      averageScores.communication) /
      4,
  )

  const issuedDate = new Date(report?.issuedAt || new Date().toISOString()).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  const isSales = track.category === 'sales'
  const isAdmin = track.category === 'admin'
  const isMarketing = track.category === 'marketing'
  // Tasks moved past without a pass: each counts with the attempt it was skipped on
  const skippedTasks = track.tasks
    .filter((t) => session.skips?.[t.id])
    .map((t) => ({ task: t, skip: session.skips![t.id] }))
  const difficultyLabel = getDifficultyMode(report?.difficulty ?? session.difficulty).label
  const twistTask = track.tasks.find((t) => t.isTwist)
  const twistSkipped = Boolean(twistTask && session.skips?.[twistTask.id])
  const approvalPhrase = skippedTasks.length
    ? `${track.leadName} ${track.leadTitle}에게 ${track.tasks.length - skippedTasks.length}개 과제를 승인받고 ${skippedTasks.length}개는 마지막 제출 결과로 마무리했음을`
    : `${track.leadName} ${track.leadTitle}의 승인을 받았음을`
  const salesCertMetrics = isSales ? computeSalesCertificateMetrics(track.id, session.submissions) : null
  const adminCertMetrics = isAdmin
    ? computeAdminCertificateMetrics(track, session.submissions)
    : isMarketing
      ? computeMarketingCertificateMetrics(track, session.submissions)
      : null
  const gamification = session.gamification
  const examResult = session.examResult
  const startProfile = gamification ? getLevelProfile(gamification.startingLevel) : null
  const finalProfile = gamification ? getLevelProfile(gamification.currentLevel) : null

  // The code is issued by the server (one per workday) and anyone can check it at this link
  const verifyUrl = report ? certificateVerifyUrl(report.certificateId) : null
  const [copied, setCopied] = useState(false)
  const copyVerifyUrl = () => {
    if (!verifyUrl) return
    void navigator.clipboard?.writeText(verifyUrl).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    })
  }

  return (
    <div className="igno-enter ws-shell pb-24 pt-10 md:pt-14">
      {/* Top Action Bar (hidden when printing) */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBackToWorkspace}
          className="inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] transition-colors hover:text-[var(--charcoal)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>오늘 과제 다시 보기</span>
        </button>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5">
          <button
            type="button"
            onClick={onResetTrack}
            className="igno-btn igno-btn--ghost w-full text-[13px] sm:w-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>다른 직무로 다시 출근</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="igno-btn igno-btn--primary igno-btn--sm w-full sm:w-auto"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>PDF로 저장</span>
          </button>
        </div>
      </div>

      {/* ================= DARK CHARCOAL IGNIUM OFFICIAL CERTIFICATE ================= */}
      <section className="print-break-avoid mt-8 overflow-hidden rounded-[var(--radius-card)] bg-[var(--charcoal)] p-6 text-[var(--ivory)] sm:p-10 md:mt-10 md:p-14">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[var(--line-light)] pb-6 md:pb-8">
          <div>
            <IgnoLockup reverse size="md" />
            <p className="mt-4 text-[12px] text-[var(--ivory)]/65">IGNIUM 과정 검증 인증서</p>
            <h1 className="font-serif-editorial mt-2 text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
              {isMarketing
                ? '마케팅·광고 실무 과정 검증 인증서'
                : isAdmin
                ? '경영·사무 실무 과정 검증 인증서'
                : isSales
                  ? '영업·영업관리 실무 과정 검증 인증서'
                  : '디자이너 실무 과정 검증 인증서'}
            </h1>
          </div>

          <div className="text-left md:text-right">
            <StatusChip status="PASS" label="결재 승인 · 과정 무결성 검증" dark />
            <div className="tabular-nums mt-3 text-[12px] tracking-[0.12em] text-[var(--ivory)]/75">
              {report?.certificateId ?? '발급 대기 중'}
            </div>
            {verifyUrl && (
              <div className="mt-1 text-[11px] text-[var(--ivory)]/55">
                <span className="print-only">진위 확인 {verifyUrl}</span>
                <button
                  type="button"
                  onClick={copyVerifyUrl}
                  className="no-print inline-flex items-center gap-1 underline underline-offset-4 hover:text-[var(--ivory)]"
                >
                  <Copy className="h-3 w-3" />
                  <span>{copied ? '확인 링크를 복사했어요' : '진위 확인 링크 복사'}</span>
                </button>
              </div>
            )}
            <div className="tabular-nums mt-1 text-[12px] text-[var(--ivory)]/55">
              발급일 {issuedDate} · 09:00—18:00 완주
            </div>
          </div>
        </div>

        {/* Recipient & Quantitative Competency Matrix */}
        <div className="mt-6 grid gap-6 md:mt-8 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-6">
            <div className="text-[12px] text-[var(--ivory)]/55">인증 대상</div>
            <div className="font-serif-editorial mt-2 text-2xl font-bold sm:text-3xl">{session.candidateName}</div>
            <div className="mt-1.5 text-[14px] text-[var(--ivory)]/80 sm:text-[14px]">
              {track.title} · {track.company} ({track.teamName})
            </div>
            <p className="mt-4 text-[14px] leading-relaxed text-[var(--ivory)]/75">
              {isMarketing
                ? `IGNO 모의근무에서 트래킹·광고 문구·발송 모수 검수, 성과 수치 계산, ${twistTimeLabel} 돌발 요청 대응, 결론부터 쓰는 보고까지 수행해 ${approvalPhrase} 과정 로그로 증명합니다.`
                : isAdmin
                ? `IGNO 모의근무에서 증빙·데이터 검수, 법정 기한에 맞춘 계산·기안, ${twistTimeLabel} 돌발 요청 대응, 마감 보고까지 수행해 ${approvalPhrase} 과정 로그로 증명합니다.`
                : isSales
                ? `IGNO 모의근무에서 데이터 정제, 수익성 산출, ${twistTimeLabel} 돌발 협상·클레임 대응, 최종 보고까지 수행해 ${approvalPhrase} 과정 로그로 증명합니다.`
                : `IGNO 모의근무에서 브리프 역질문(Gate 1), 구조·A/B 근거 제출(Gate 2), ${twistTimeLabel} 돌발 변수 조율(Gate 3), 규격 핸드오프·KPT까지 수행해 ${approvalPhrase} 과정 로그로 증명합니다.`}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-px border border-[var(--line-light)] bg-[var(--line-light)] sm:grid-cols-2 md:col-span-6">
            {((isAdmin || isMarketing) && adminCertMetrics
              ? [
                  {
                    label: isMarketing ? '트래킹·법령 오류 적출률' : '증빙·데이터 오류 적출률',
                    value: adminCertMetrics.auditRate,
                    sub: adminCertMetrics.auditSub,
                  },
                  {
                    label: isMarketing ? '성과 수치 정합성' : '수치 정합성 (1원 단위)',
                    value: adminCertMetrics.numbersLabel,
                    sub: adminCertMetrics.numbersSub,
                  },
                  twistSkipped
                    ? { label: `${twistTimeLabel} 돌발 요청 대응`, value: '건너뜀', sub: '마지막 제출 결과 반영' }
                    : {
                        label: `${twistTimeLabel} 돌발 요청 대응`,
                        value: `${adminCertMetrics.crisisScore} / 100`,
                        sub: isMarketing ? '데이터·법령 근거 · 절충안 평가' : '규정 근거 · 대안 제시 평가',
                      },
                  {
                    label: '종합 역량 지수',
                    value: `${overallAvg}점`,
                    sub: report
                      ? `등급 ${report.overallGrade} · 제출 ${totalAttempts}회 · 질의 ${questionCount}회`
                      : `4대 역량 평균 · 질의 ${questionCount}회`,
                  },
                ]
              : isSales && salesCertMetrics
              ? [
                  {
                    label: 'CRM/거래처 정제 및 타깃 선별률',
                    value: salesCertMetrics.targetSelectionRate,
                    sub: salesCertMetrics.targetSubText,
                  },
                  {
                    label: track.id === 'sales-b2b' ? '목표 마진율(25%) 준수 여부' : '판촉 ROI(+52%) 기준 준수',
                    value: salesCertMetrics.profitabilityLabel,
                    sub: salesCertMetrics.profitabilityDetail,
                  },
                  {
                    label: '돌발 협상·클레임 대안 논리',
                    value: `${salesCertMetrics.crisisLogicScore} / 100`,
                    sub: `${twistTimeLabel} 협상·대안 대응 평가`,
                  },
                  {
                    label: '종합 역량 지수',
                    value: `${overallAvg}점`,
                    sub: report
                      ? `등급 ${report.overallGrade} · 제출 ${totalAttempts}회 · 질의 ${questionCount}회`
                      : `4대 역량 평균 · 질의 ${questionCount}회`,
                  },
                ]
              : [
                  {
                    label: '종합 역량 지수',
                    value: `${overallAvg}점`,
                    sub: report ? `등급 ${report.overallGrade}` : '4대 역량 평균',
                  },
                  twistSkipped
                    ? { label: `${twistTimeLabel} 돌발 대응`, value: '건너뜀', sub: '마지막 제출 결과 반영' }
                    : { label: `${twistTimeLabel} 돌발 대응`, value: 'PASS', sub: '수용·절충·설득 통과' },
                  {
                    // Four competencies, each number under its own name
                    label: '역량별 점수',
                    wide: true,
                    sub: `100점 만점 · 제출 ${totalAttempts}회 · 질의 ${questionCount}회`,
                    scores: [
                      { label: track.competencyLabels?.problemDefinition ?? '문제 해석 · 논리', value: averageScores.problemDefinition },
                      { label: track.competencyLabels?.visualCraft ?? '시각 완성도 · 사용성', value: averageScores.visualCraft },
                      { label: track.competencyLabels?.designRationale ?? '핸드오프 · 위생', value: averageScores.designRationale },
                      { label: track.competencyLabels?.communication ?? '소통 · 돌발 대응', value: averageScores.communication },
                    ],
                  },
                ]
            ).map((cell: CertCell) => (
              <div key={cell.label} className={`bg-[var(--charcoal)] p-4 ${cell.wide ? 'sm:col-span-2' : ''}`}>
                <div className="text-[11px] text-[var(--ivory)]/60">{cell.label}</div>
                {cell.scores ? (
                  <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
                    {cell.scores.map((score) => (
                      <div key={score.label} className="flex min-w-0 flex-col-reverse justify-end">
                        <dt className="mt-0.5 text-[11px] leading-snug text-[var(--ivory)]/70">{score.label}</dt>
                        <dd className="tabular-nums font-serif-editorial text-2xl font-bold text-[var(--ivory)]">{score.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <div className="tabular-nums font-serif-editorial mt-1.5 text-2xl font-bold text-[var(--ivory)]">
                    {cell.value}
                  </div>
                )}
                <div className={`${cell.scores ? 'mt-3' : 'mt-1'} text-[11px] text-[var(--ivory)]/55`}>{cell.sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Entrance Exam & Level Progression Strip */}
        {gamification && startProfile && finalProfile && (
          <div className="mt-6 border border-[var(--line-light)] bg-[var(--ivory)]/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-[13px]">
                <span className="border border-[var(--line-light)] px-2 py-0.5 text-[11px] font-semibold text-[var(--pass-dark)]">
                  최종 {finalProfile.code} · {finalProfile.title}
                </span>
                {examResult && !examResult.skipped && (
                  <span className="tabular-nums text-[var(--ivory)]/80">
                    입사시험 {examResult.score}점 ({examResult.correctCount}/{examResult.totalCount})
                  </span>
                )}
                <span className="tabular-nums text-[var(--ivory)]/80">
                  레벨 변화: {startProfile.code} → {finalProfile.code}
                  {gamification.currentLevel > gamification.startingLevel ? ' (근무 중 승급!)' : ''}
                </span>
                <span className="tabular-nums font-semibold text-[var(--pending-dark)]">
                  누적 {gamification.xp} XP
                </span>
                <span className="text-[var(--ivory)]/80">채점 난이도 {difficultyLabel}</span>
              </div>

              {gamification.badges.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {gamification.badges.map((b) => (
                    <span
                      key={b.id}
                      className="inline-flex items-center gap-1 border border-[var(--line-light)] px-2 py-0.5 text-[11px] text-[var(--ivory)]/85"
                    >
                      <Award className="h-3 w-3 text-[var(--pass-dark)]" />
                      <span>{b.label}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {skippedTasks.length > 0 && (
          <div className="mt-4 border border-[var(--line-light)] p-4 text-[13px] text-[var(--ivory)]/80">
            <div className="text-[12px] text-[var(--ivory)]/55">건너뛴 과제 · 마지막 제출 결과로 반영</div>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
              {skippedTasks.map(({ task, skip }) => (
                <li key={task.id} className="tabular-nums">
                  {task.shortLabel} · {skip.basedOnAttempt}차 제출 · 평균{' '}
                  {Math.round(
                    (skip.scores.problemDefinition +
                      skip.scores.visualCraft +
                      skip.scores.designRationale +
                      skip.scores.communication) /
                      4,
                  )}
                  점
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Footer Signature Line */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line-light)] pt-6 text-[12px] text-[var(--ivory)]/70">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--pass-dark)]" />
            <span>
              서버 기록 과정 로그 {session.logs.length}건 · 수정 반영 {revisionCount}회
              {skippedTasks.length ? ` · 건너뜀 ${skippedTasks.length}건` : ''} · 판정·점수 규칙 채점
            </span>
          </div>
          <div className="font-serif-editorial text-[var(--ivory)]">
            {track.leadName} {track.leadTitle} 서명 · IGNO
          </div>
        </div>
      </section>

      {/* ================= AI EXECUTIVE SUMMARY & INTERVIEW POINTS ================= */}
      <section className="mt-8 border border-[var(--border)] bg-[var(--ivory)] p-5 sm:p-6 md:mt-10 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
          <div>
            <span className="igno-overline">AI 팀장 종합 보고</span>
            <h2 className="igno-heading mt-1">종합 평가 및 면접·자소서 어필 포인트</h2>
          </div>
          {report && (
            <span className="tabular-nums text-[12px] text-[var(--muted)]">
              평가관: {track.leadName} {track.leadTitle}
            </span>
          )}
        </div>

        {isGenerating && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-2 text-[14px] font-medium text-[var(--charcoal)]">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>과정 로그 기반 리포트를 작성하고 있습니다...</span>
            </div>
            <div className="igno-skeleton h-20 w-full" />
            <div className="grid gap-4 md:grid-cols-3">
              <div className="igno-skeleton h-32" />
              <div className="igno-skeleton h-32" />
              <div className="igno-skeleton h-32" />
            </div>
          </div>
        )}

        {!isGenerating && generateError && (
          <div className="mt-6 border border-[var(--revise-border)] bg-[var(--revise-bg)] p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--revise)]" />
              <div>
                <p className="text-[14px] font-semibold text-[var(--revise)]">
                  AI 종합 총평 생성에 실패했습니다
                </p>
                <p className="mt-1 text-[13px] text-[var(--charcoal)]">{generateError.message}</p>
                {generateError.detail && (
                  <p className="mt-1 font-mono text-[11px] text-[var(--muted)]">{generateError.detail}</p>
                )}
                <button
                  type="button"
                  onClick={onRetryGenerate}
                  className="igno-btn igno-btn--secondary igno-btn--sm mt-3"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>종합 리포트 다시 생성하기</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {!isGenerating && report && (
          <div className="mt-6 space-y-8">
            {/* Lead Closing Note */}
            <div className="grid gap-6 md:grid-cols-12">
              <div className="md:col-span-7">
                <div className="igno-overline mb-2">팀장 총평</div>
                <p className="igno-editorial-body text-[var(--charcoal)]">{report.leadClosingNote}</p>
              </div>
              <div className="space-y-4 border-t border-[var(--border)] pt-5 md:col-span-5 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                <div>
                  <div className="igno-overline">과정에서 잘한 점</div>
                  <p className="mt-1 text-[14px] leading-relaxed text-[var(--graphite)]">
                    {report.processHighlight}
                  </p>
                </div>
                <div className="border-t border-[var(--border)] pt-3">
                  <div className="igno-overline">{twistTimeLabel} 돌발 대응</div>
                  <p className="mt-1 text-[14px] leading-relaxed text-[var(--graphite)]">
                    {report.crisisAssessment}
                  </p>
                </div>
              </div>
            </div>

            {/* Interview / Cover Letter STAR Talking Points */}
            <div className="print-break-avoid border-t border-[var(--border)] pt-6">
              <div className="igno-overline mb-4">면접·자소서 근거 (STAR)</div>
              <div className="grid gap-4 md:grid-cols-3">
                {report.interviewTalkingPoints.map((pt, idx) => (
                  <div key={idx} className="border border-[var(--border)] bg-[var(--sand)] p-5">
                    <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
                      <span className="tabular-nums font-semibold text-[var(--charcoal)]">POINT 0{idx + 1}</span>
                      <span className="tabular-nums">{pt.evidenceTimestamp}</span>
                    </div>
                    <h3 className="font-serif-editorial mt-2 text-[17px] font-bold leading-snug text-[var(--charcoal)]">
                      {pt.title}
                    </h3>
                    <p className="mt-2.5 text-[13px] leading-relaxed text-[var(--graphite)]">
                      {pt.starSummary}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Pre-employment Growth Recommendations */}
            <div className="border-t border-[var(--border)] pt-6">
              <div className="igno-overline mb-3">입사 전 다음 단계</div>
              <ul className="grid gap-3 md:grid-cols-2">
                {report.growthRecommendations.map((rec, i) => (
                  <li key={i} className="border-l-2 border-[var(--charcoal)] pl-3.5 text-[14px] text-[var(--graphite)]">
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* ================= VERIFIED TIMESTAMPED LOG ARCHIVE ================= */}
      <section className="mt-10 border-t border-[var(--charcoal)] pt-6">
        <div className="flex items-baseline justify-between">
          <div>
            <span className="igno-overline">과정 기록 전체</span>
            <h2 className="igno-heading mt-1">전체 타임스탬프 과정 로그 ({session.logs.length}건)</h2>
          </div>
          <span className="tabular-nums text-[12px] text-[var(--muted)]">
            {track.company} · {session.candidateName}
          </span>
        </div>

        <div className="mt-5 divide-y divide-[var(--border)] border-y border-[var(--border)] text-[13px]">
          {session.logs.map((log) => (
            <div key={log.id} className="grid grid-cols-12 gap-3 py-3">
              <div className="tabular-nums col-span-3 font-medium text-[var(--charcoal)] sm:col-span-2">
                {log.virtualTime}{' '}
                <span className="block text-[11px] font-normal text-[var(--stone)]">
                  {formatClockTimestamp(log.timestamp)}
                </span>
              </div>
              <div className="col-span-9 sm:col-span-10">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-medium text-[var(--muted)]">[{log.stageLabel}]</span>
                  <span className="font-medium text-[var(--charcoal)]">{log.title}</span>
                </div>
                <p className="mt-0.5 text-[13px] text-[var(--muted)]">{log.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
