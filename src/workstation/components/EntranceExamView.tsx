import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import { StatusChip } from '@/workstation/components/IgnoBrand'
import {
  ENTRANCE_EXAMS,
  LEVEL_LIST,
  createInitialGamification,
  evaluateEntranceExam,
  getLevelProfile,
} from '@/workstation/data/entranceExam'
import type { DesignerTrack, EntranceExamResult } from '@/workstation/types/simulation'

interface EntranceExamViewProps {
  candidateName: string
  track: DesignerTrack
  onBackToOnboarding: () => void
  onCompleteExam: (result: EntranceExamResult) => void
}

export function EntranceExamView({
  candidateName,
  track,
  onBackToOnboarding,
  onCompleteExam,
}: EntranceExamViewProps) {
  const questions = ENTRANCE_EXAMS[track.id]
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>(() => Array(questions.length).fill(-1))
  const [result, setResult] = useState<EntranceExamResult | null>(null)
  const [showReviewList, setShowReviewList] = useState(false)

  const currentQuestion = questions[currentIndex]
  const currentSelected = selectedAnswers[currentIndex] ?? -1
  const hasAnsweredCurrent = currentSelected !== -1
  const isCurrentCorrect = hasAnsweredCurrent && currentSelected === currentQuestion.correctIndex

  // Live streak & score calculation while solving
  let liveCorrect = 0
  let liveStreak = 0
  let liveMaxStreak = 0
  for (let i = 0; i <= currentIndex; i++) {
    const ans = selectedAnswers[i]
    if (ans !== -1) {
      if (ans === questions[i].correctIndex) {
        liveCorrect += 1
        liveStreak += 1
        if (liveStreak > liveMaxStreak) liveMaxStreak = liveStreak
      } else {
        liveStreak = 0
      }
    }
  }
  const liveXpEstimate = liveCorrect * 30 + (liveMaxStreak >= 3 ? (liveMaxStreak - 2) * 15 : 0)

  const handleSelectChoice = (choiceIdx: number) => {
    if (hasAnsweredCurrent) return
    setSelectedAnswers((prev) => {
      const next = [...prev]
      next[currentIndex] = choiceIdx
      return next
    })
  }

  const handleNext = () => {
    if (!hasAnsweredCurrent) return
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1)
    } else {
      setResult(evaluateEntranceExam(track.id, selectedAnswers))
    }
  }

  const handleRetake = () => {
    setSelectedAnswers(Array(questions.length).fill(-1))
    setCurrentIndex(0)
    setResult(null)
    setShowReviewList(false)
  }

  if (result) {
    const assignedProfile = getLevelProfile(result.assignedLevel)
    const initialGamification = createInitialGamification(result)

    return (
      <div className="igno-enter mx-auto w-full max-w-[1440px] px-4 pb-20 pt-6 md:px-8 md:pt-10 lg:px-10">
        <div className="mb-4 flex items-center justify-between gap-2 text-[12px] text-[var(--muted)]">
          <span>
            {track.code} · {track.title} · {candidateName} 지원자
          </span>
          <button
            type="button"
            onClick={onBackToOnboarding}
            className="inline-flex items-center gap-1 text-[var(--charcoal)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>트랙 다시 고르기</span>
          </button>
        </div>

        {/* Result Hero Card */}
        <section className="border border-[var(--charcoal)] bg-[var(--charcoal)] p-6 text-[var(--ivory)] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line-light)] pb-6">
            <div>
              <div className="inline-flex items-center gap-2 border border-[var(--line-light)] px-2.5 py-1 text-[11px] font-medium tracking-[0.14em] text-[var(--ivory)]/80">
                <Trophy className="h-3.5 w-3.5 text-[var(--pass-dark)]" />
                <span>ENTRANCE EXAM RESULT · 레벨 배정 완료</span>
              </div>
              <h1 className="font-serif-editorial mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                {assignedProfile.code} · {assignedProfile.title}
              </h1>
              <p className="mt-1.5 text-[14px] text-[var(--ivory)]/80">{assignedProfile.tagline}</p>
            </div>

            <div className="grid grid-cols-3 gap-px border border-[var(--line-light)] bg-[var(--line-light)] text-center">
              <div className="bg-[var(--charcoal)] px-3.5 py-2.5">
                <div className="text-[10px] tracking-[0.12em] text-[var(--ivory)]/60">시험 점수</div>
                <div className="tabular-nums mt-0.5 text-xl font-bold text-[var(--ivory)]">
                  {result.score}점
                </div>
              </div>
              <div className="bg-[var(--charcoal)] px-3.5 py-2.5">
                <div className="text-[10px] tracking-[0.12em] text-[var(--ivory)]/60">정답 수</div>
                <div className="tabular-nums mt-0.5 text-xl font-bold text-[var(--pass-dark)]">
                  {result.correctCount}/{result.totalCount}
                </div>
              </div>
              <div className="bg-[var(--charcoal)] px-3.5 py-2.5">
                <div className="text-[10px] tracking-[0.12em] text-[var(--ivory)]/60">시작 XP</div>
                <div className="tabular-nums mt-0.5 text-xl font-bold text-[var(--pending-dark)]">
                  +{result.earnedXp}
                </div>
              </div>
            </div>
          </div>

          {/* Unlocked Badges & Level Perks */}
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div>
              <div className="text-[11px] font-semibold tracking-[0.14em] text-[var(--ivory)]/60">
                획득 뱃지 ({initialGamification.badges.length}개)
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {initialGamification.badges.map((badge) => (
                  <div
                    key={badge.id}
                    className="inline-flex items-center gap-1.5 border border-[var(--line-light)] bg-[var(--ivory)]/10 px-3 py-1.5 text-[12px] text-[var(--ivory)]"
                  >
                    <Award className="h-3.5 w-3.5 text-[var(--pass-dark)]" />
                    <span className="font-medium">{badge.label}</span>
                  </div>
                ))}
                {result.maxStreak >= 2 && (
                  <div className="inline-flex items-center gap-1 border border-[var(--line-light)] px-2.5 py-1.5 text-[11.5px] text-[var(--ivory)]/75">
                    <Flame className="h-3.5 w-3.5 text-[var(--pending-dark)]" />
                    <span className="tabular-nums">최대 {result.maxStreak}연속 정답</span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold tracking-[0.14em] text-[var(--ivory)]/60">
                {assignedProfile.code} {assignedProfile.title} 혜택
              </div>
              <ul className="mt-2 space-y-1 text-[13px] text-[var(--ivory)]/85">
                {assignedProfile.perks.map((perk) => (
                  <li key={perk} className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--pass-dark)]" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 4-Tier Level Ladder */}
        <section className="mt-6 border border-[var(--border)] bg-[var(--ivory)] p-5 sm:p-6">
          <div className="mb-3 flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[var(--charcoal)]">IGNO 4단계 직무 역량 레벨 체계</span>
            <span className="text-[var(--muted)]">모의근무 중 XP를 쌓으면 다음 레벨로 승급합니다</span>
          </div>
          <div className="grid grid-cols-2 gap-px border border-[var(--border)] bg-[var(--border)] md:grid-cols-4">
            {LEVEL_LIST.map((lvl) => {
              const isMine = lvl.level === result.assignedLevel
              return (
                <div
                  key={lvl.level}
                  className={`p-3.5 ${
                    isMine ? 'bg-[var(--sand)] ring-1 ring-inset ring-[var(--charcoal)]' : 'bg-[var(--ivory)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="tabular-nums text-[11px] font-bold text-[var(--charcoal)]">
                      {lvl.code}
                    </span>
                    {isMine && <StatusChip status="PASS" label="내 레벨" />}
                  </div>
                  <div className="mt-1 text-[14px] font-bold text-[var(--charcoal)]">{lvl.title}</div>
                  <div className="tabular-nums mt-0.5 text-[11px] text-[var(--muted)]">
                    입사시험 {lvl.minExamScore}점+ · {lvl.minXp} XP
                  </div>
                </div>
              )
            })}
          </div>

          {/* Toggleable Question Review */}
          <div className="mt-4 border-t border-[var(--border)] pt-3.5">
            <button
              type="button"
              onClick={() => setShowReviewList((prev) => !prev)}
              className="flex w-full items-center justify-between text-[12.5px] font-medium text-[var(--charcoal)]"
            >
              <span>문항별 정답 및 해설 확인 ({result.correctCount}/{result.totalCount} 정답)</span>
              {showReviewList ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showReviewList && (
              <div className="mt-3 space-y-2.5">
                {questions.map((q, idx) => {
                  const ans = result.answers[idx]
                  return (
                    <div
                      key={q.id}
                      className={`border p-3 text-[12.5px] ${
                        ans?.isCorrect
                          ? 'border-[var(--pass-border)] bg-[var(--pass-bg)]'
                          : 'border-[var(--revise-border)] bg-[var(--revise-bg)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold text-[var(--charcoal)]">
                        <span>
                          Q0{idx + 1}. [{q.skillTag}] {q.prompt}
                        </span>
                        <span
                          className={`shrink-0 text-[11px] ${
                            ans?.isCorrect ? 'text-[var(--pass)]' : 'text-[var(--revise)]'
                          }`}
                        >
                          {ans?.isCorrect ? '정답 ✓' : '오답 ✕'}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[12px] text-[var(--graphite)]">
                        <strong>정답:</strong> {q.choices[q.correctIndex]}
                      </p>
                      <p className="mt-1 text-[11.5px] text-[var(--muted)]">{q.explanation}</p>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* Bottom Actions */}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={handleRetake}
            className="igno-btn igno-btn--secondary w-full sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" />
            <span>입사시험 다시 풀기</span>
          </button>

          <button
            type="button"
            onClick={() => onCompleteExam(result)}
            className="igno-btn igno-btn--primary w-full sm:w-auto"
          >
            <span>
              {assignedProfile.code} {assignedProfile.title}으로 09:00 출근하기
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="igno-enter mx-auto w-full max-w-[1440px] px-4 pb-20 pt-6 md:px-8 md:pt-10 lg:px-10">
      {/* Top Status Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
        <div>
          <span className="igno-overline">ENTRANCE EXAM · {track.company}</span>
          <h1 className="font-serif-editorial mt-1 text-2xl font-bold text-[var(--charcoal)] sm:text-[26px]">
            {track.title} 직무 입사시험
          </h1>
          <p className="mt-0.5 text-[12.5px] text-[var(--muted)]">
            {candidateName} 지원자 · 5문항 성적에 따라 시작 직급(Lv.1 인턴 ~ Lv.4 핵심 인재)이 배정됩니다.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToOnboarding}
          className="igno-btn igno-btn--secondary igno-btn--sm"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>트랙 변경</span>
        </button>
      </div>

      {/* Progress & Combo Meter */}
      <div className="mb-5 border border-[var(--border)] bg-[var(--sand)]/55 p-3.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <span className="tabular-nums font-semibold text-[var(--charcoal)]">
            문항 0{currentIndex + 1} / 0{questions.length} · {currentQuestion.skillTag}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {liveStreak >= 2 && (
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--pending)]">
                <Flame className="h-3.5 w-3.5" />
                <span className="tabular-nums">{liveStreak}연속 정답!</span>
              </span>
            )}
            <span className="tabular-nums font-semibold text-[var(--charcoal)]">
              누적 {liveXpEstimate} XP
            </span>
          </div>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {questions.map((q, idx) => {
            const ans = selectedAnswers[idx]
            const done = ans !== -1
            const ok = done && ans === q.correctIndex
            const isCurr = idx === currentIndex
            return (
              <div
                key={q.id}
                className={`h-1.5 transition-colors ${
                  done
                    ? ok
                      ? 'bg-[var(--pass)]'
                      : 'bg-[var(--revise)]'
                    : isCurr
                      ? 'bg-[var(--charcoal)]'
                      : 'bg-[var(--border)]'
                }`}
              />
            )
          })}
        </div>
      </div>

      {/* Active Question Card */}
      <article className="border border-[var(--charcoal)] bg-[var(--ivory)] p-5 sm:p-7">
        <div className="mb-2 inline-block border border-[var(--border)] bg-[var(--sand)] px-2 py-0.5 text-[11px] font-semibold text-[var(--charcoal)]">
          {currentQuestion.skillTag} · 20점
        </div>
        <h2 className="font-serif-editorial text-[19px] font-bold leading-snug text-[var(--charcoal)] sm:text-[22px]">
          {currentQuestion.prompt}
        </h2>

        <div className="mt-5 space-y-2.5">
          {currentQuestion.choices.map((choice, cIdx) => {
            const isPicked = currentSelected === cIdx
            const isCorrectChoice = cIdx === currentQuestion.correctIndex

            let stateClass =
              'border-[var(--border)] bg-[var(--ivory)] hover:border-[var(--charcoal)] hover:bg-[var(--sand)]/50'
            if (hasAnsweredCurrent) {
              if (isCorrectChoice) {
                stateClass = 'border-[var(--pass-border)] bg-[var(--pass-bg)]'
              } else if (isPicked) {
                stateClass = 'border-[var(--revise-border)] bg-[var(--revise-bg)]'
              } else {
                stateClass = 'border-[var(--border)] bg-[var(--ivory)] opacity-60'
              }
            }

            return (
              <button
                key={cIdx}
                type="button"
                disabled={hasAnsweredCurrent}
                onClick={() => handleSelectChoice(cIdx)}
                className={`flex w-full items-start gap-3 border p-4 text-left transition-colors ${stateClass}`}
              >
                <span
                  className={`tabular-nums mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border text-[12px] font-semibold ${
                    hasAnsweredCurrent && isCorrectChoice
                      ? 'border-[var(--pass)] bg-[var(--pass)] text-[var(--ivory)]'
                      : hasAnsweredCurrent && isPicked
                        ? 'border-[var(--revise)] bg-[var(--revise)] text-[var(--ivory)]'
                        : 'border-[var(--charcoal)] bg-[var(--ivory)] text-[var(--charcoal)]'
                  }`}
                >
                  {hasAnsweredCurrent && isCorrectChoice ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : hasAnsweredCurrent && isPicked ? (
                    <X className="h-3.5 w-3.5" />
                  ) : (
                    cIdx + 1
                  )}
                </span>
                <span className="text-[14px] leading-relaxed text-[var(--charcoal)]">{choice}</span>
              </button>
            )
          })}
        </div>

        {/* Immediate Feedback & Explanation */}
        {hasAnsweredCurrent && (
          <div
            className={`mt-5 border p-4 ${
              isCurrentCorrect
                ? 'border-[var(--pass-border)] bg-[var(--pass-bg)]'
                : 'border-[var(--revise-border)] bg-[var(--revise-bg)]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`text-[13.5px] font-bold ${
                  isCurrentCorrect ? 'text-[var(--pass)]' : 'text-[var(--revise)]'
                }`}
              >
                {isCurrentCorrect
                  ? '정답입니다! (+30 XP 획득)'
                  : `아쉽지만 오답입니다 (정답: ${currentQuestion.correctIndex + 1}번)`}
              </span>
              {liveStreak >= 3 && isCurrentCorrect && (
                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--pending)]">
                  <Flame className="h-3.5 w-3.5" />
                  <span>{liveStreak}연속 콤보 보너스 +15 XP!</span>
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--charcoal)]">
              {currentQuestion.explanation}
            </p>
          </div>
        )}

        <div className="mt-5 flex justify-end border-t border-[var(--border)] pt-4">
          <button
            type="button"
            disabled={!hasAnsweredCurrent}
            onClick={handleNext}
            className="igno-btn igno-btn--primary w-full sm:w-auto"
          >
            <span>
              {currentIndex + 1 < questions.length ? '다음 문제로 이동' : '레벨 배정 결과 확인하기'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </article>
    </div>
  )
}
