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
  X,
} from 'lucide-react'
import { GlossaryText } from '@/workstation/components/Glossary'
import { StatusChip } from '@/workstation/components/IgnoBrand'
import {
  ENTRANCE_EXAMS,
  LEVEL_LIST,
  createInitialGamification,
  getLevelProfile,
} from '@/workstation/data/entranceExam'
import { type WorkdayOwner, answerExam } from '@/workstation/services/api'
import type { DesignerTrack, EntranceExamFeedback, EntranceExamResult } from '@/workstation/types/simulation'

interface EntranceExamViewProps {
  candidateName: string
  track: DesignerTrack
  /** Whose sign-in records the answers (the same one the workday will start on). */
  owner: WorkdayOwner
  onBackToOnboarding: () => void
  onCompleteExam: (result: EntranceExamResult, attemptId: string) => void
}

/**
 * The entrance exam. The page has the questions only: each answer goes to the server
 * (exam/answer), which records it and says which choice was right and why. The result the
 * workday starts with is the one the server worked out.
 */
export function EntranceExamView({
  candidateName,
  track,
  owner,
  onBackToOnboarding,
  onCompleteExam,
}: EntranceExamViewProps) {
  const questions = ENTRANCE_EXAMS[track.id]
  const [currentIndex, setCurrentIndex] = useState(0)
  const [feedback, setFeedback] = useState<Array<EntranceExamFeedback | null>>(() => Array(questions.length).fill(null))
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [serverResult, setServerResult] = useState<EntranceExamResult | null>(null)
  const [pendingChoice, setPendingChoice] = useState<number | null>(null)
  const [answerError, setAnswerError] = useState<string | null>(null)
  const [result, setResult] = useState<EntranceExamResult | null>(null)
  const [showReviewList, setShowReviewList] = useState(false)

  const currentQuestion = questions[currentIndex]
  const currentFeedback = feedback[currentIndex]
  const currentSelected = currentFeedback?.selectedIndex ?? pendingChoice ?? -1
  const hasAnsweredCurrent = Boolean(currentFeedback)
  const isCurrentCorrect = Boolean(currentFeedback?.isCorrect)

  // Live streak & score calculation while solving
  let liveCorrect = 0
  let liveStreak = 0
  let liveMaxStreak = 0
  for (let i = 0; i <= currentIndex; i++) {
    const f = feedback[i]
    if (f) {
      if (f.isCorrect) {
        liveCorrect += 1
        liveStreak += 1
        if (liveStreak > liveMaxStreak) liveMaxStreak = liveStreak
      } else {
        liveStreak = 0
      }
    }
  }
  const liveXpEstimate = liveCorrect * 30 + (liveMaxStreak >= 3 ? (liveMaxStreak - 2) * 15 : 0)

  const handleSelectChoice = async (choiceIdx: number) => {
    if (hasAnsweredCurrent || pendingChoice !== null) return
    const index = currentIndex
    setPendingChoice(choiceIdx)
    setAnswerError(null)
    try {
      const reply = await answerExam({ owner, trackId: track.id, attemptId, questionIndex: index, choice: choiceIdx })
      setAttemptId(reply.attemptId)
      setFeedback((prev) => {
        const next = [...prev]
        next[index] = reply.feedback
        return next
      })
      if (reply.result) setServerResult(reply.result)
    } catch (err) {
      setAnswerError(err instanceof Error ? err.message : '답안을 보내지 못했어요. 다시 골라 주세요.')
    } finally {
      setPendingChoice(null)
    }
  }

  const handleNext = () => {
    if (!hasAnsweredCurrent) return
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1)
    } else if (serverResult) {
      setResult(serverResult)
    }
  }

  const handleRetake = () => {
    setFeedback(Array(questions.length).fill(null))
    setAttemptId(null)
    setServerResult(null)
    setAnswerError(null)
    setCurrentIndex(0)
    setResult(null)
    setShowReviewList(false)
  }

  if (result) {
    const assignedProfile = getLevelProfile(result.assignedLevel)
    const initialGamification = createInitialGamification(result)

    return (
      <div className="igno-enter ws-shell pb-24 pt-10 md:pt-14">
        <div className="mx-auto max-w-[960px]">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBackToOnboarding}
              className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--muted)] transition-colors hover:text-[var(--charcoal)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>직무 다시 고르기</span>
            </button>
            <span className="ws-caption">
              {track.company} · {candidateName} 지원자
            </span>
          </div>

          {/* Result */}
          <section className="mt-10 overflow-hidden rounded-[var(--radius-card)] bg-[var(--charcoal)] text-[var(--ivory)]">
            <div className="grid gap-8 p-7 sm:p-10 md:grid-cols-12 md:items-end">
              <div className="md:col-span-7">
                <span className="text-[12px] font-medium tracking-normal text-[var(--ivory)]/55">
                  입사시험 결과
                </span>
                <h1 className="font-serif-editorial mt-4 text-[34px] font-bold leading-tight tracking-[-0.03em] sm:text-[44px]">
                  {assignedProfile.code} {assignedProfile.title}로
                  <br />
                  출근합니다
                </h1>
                <p className="mt-3 text-[14px] leading-relaxed text-[var(--ivory)]/70">{assignedProfile.tagline}</p>
              </div>
              <dl className="grid grid-cols-3 gap-6 border-t border-[var(--line-light)] pt-6 md:col-span-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
                <div>
                  <dt className="text-[11px] text-[var(--ivory)]/55">점수</dt>
                  <dd className="ws-num mt-1 whitespace-nowrap text-[32px] leading-none lg:text-[40px]">{result.score}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[var(--ivory)]/55">정답</dt>
                  <dd className="ws-num mt-1 whitespace-nowrap text-[32px] leading-none lg:text-[40px]">
                    {result.correctCount}
                    <span className="ml-0.5 text-[22px] font-medium text-[var(--ivory)]/75">/{result.totalCount}</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[var(--ivory)]/55">시작 XP</dt>
                  <dd className="ws-num mt-1 whitespace-nowrap text-[32px] leading-none lg:text-[40px]">{result.earnedXp}</dd>
                </div>
              </dl>
            </div>

            <div className="grid gap-6 border-t border-[var(--line-light)] p-7 sm:px-10 md:grid-cols-2">
              <div>
                <div className="text-[11.5px] text-[var(--ivory)]/55">이 직급에서 달라지는 점</div>
                <ul className="mt-3 space-y-2 text-[13.5px] text-[var(--ivory)]/85">
                  {assignedProfile.perks.map((perk) => (
                    <li key={perk} className="flex items-baseline gap-2.5">
                      <span className="h-px w-3 shrink-0 translate-y-[-3px] bg-[var(--ivory)]/50" aria-hidden="true" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="text-[11.5px] text-[var(--ivory)]/55">받은 뱃지</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {initialGamification.badges.map((badge) => (
                    <span
                      key={badge.id}
                      className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--line-light)] px-3 text-[12px]"
                    >
                      <Award className="h-3 w-3 text-[var(--pass-dark)]" />
                      {badge.label}
                    </span>
                  ))}
                  {result.maxStreak >= 2 && (
                    <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--line-light)] px-3 text-[12px] text-[var(--ivory)]/75">
                      <Flame className="h-3 w-3 text-[var(--pending-dark)]" />
                      <span className="tabular-nums">최대 {result.maxStreak}문제 연속 정답</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Level ladder */}
          <section className="mt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif-editorial text-[20px] font-bold tracking-[-0.02em]">직급은 이렇게 올라갑니다</h2>
              </div>
            <div className="ws-stairs mt-6 grid-cols-2 md:grid-cols-4">
              {LEVEL_LIST.map((lvl, idx) => {
                const isMine = lvl.level === result.assignedLevel
                const passed = lvl.level < result.assignedLevel
                return (
                  <div key={lvl.level} className="ws-stair" data-state={isMine ? 'current' : passed ? 'done' : 'todo'}>
                    <span className="flex h-[64px] items-end">
                      <span
                        className={`ws-stair-bar ${passed ? 'igno-stair-done' : isMine ? 'igno-stair-current' : 'igno-stair-todo'}`}
                        style={{ height: `${16 + idx * 16}px` }}
                      />
                    </span>
                    <span className="ws-stair-meta">
                      <span className="ws-num">{lvl.level}</span>
                      <span className="ws-stair-label">
                        {lvl.title}
                        {isMine && <span className="text-[var(--active-ink)]"> · 지금</span>}
                      </span>
                    </span>
                    <span className="ws-caption tabular-nums">
                      시험 {lvl.minExamScore}점+ · {lvl.minXp} XP
                    </span>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Answers */}
          <section className="mt-12 border-t border-[var(--border)]">
            <button
              type="button"
              aria-expanded={showReviewList}
              onClick={() => setShowReviewList((prev) => !prev)}
              className="flex w-full items-center justify-between py-5 text-[14px] font-medium text-[var(--charcoal)]"
            >
              <span>
                문항별 정답과 해설 <span className="tabular-nums text-[var(--muted)]">{result.correctCount}/{result.totalCount}</span>
              </span>
              {showReviewList ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showReviewList && (
              <ol className="border-t border-[var(--border)]">
                {questions.map((q, idx) => {
                  const ans = result.answers[idx]
                  const f = feedback[idx]
                  return (
                    <li key={q.id} className="grid grid-cols-[32px_1fr] gap-3 border-b border-[var(--border)] py-5">
                      <span className="ws-num text-[20px] leading-none text-[var(--muted)]">{idx + 1}</span>
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="ws-caption">{q.skillTag}</span>
                          <StatusChip status={ans?.isCorrect ? 'PASS' : 'REVISE'} label={ans?.isCorrect ? '정답' : '오답'} />
                        </div>
                        <p className="mt-2 text-[14px] font-medium leading-relaxed text-[var(--charcoal)]"><GlossaryText text={q.prompt} /></p>
                        {f && (
                          <>
                            <p className="mt-2 text-[13px] text-[var(--graphite)]">정답 · {q.choices[f.correctIndex]}</p>
                            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]"><GlossaryText text={f.explanation} /></p>
                          </>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </section>

          <div className="ws-actionbar ws-actionbar--floating">
            <div className="ws-actionbar-inner">
              <button type="button" onClick={handleRetake} className="igno-btn igno-btn--ghost text-[13px]">
                <RotateCcw className="h-3.5 w-3.5" />
                <span>다시 풀기</span>
              </button>
              <button
                type="button"
                onClick={() => attemptId && onCompleteExam(result, attemptId)}
                className="igno-btn igno-btn--primary w-full sm:w-auto"
              >
                <span>09:00 출근하기</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="igno-enter ws-shell pb-24 pt-10 md:pt-14">
      <div className="mx-auto max-w-[760px]">
        {/* Where am I */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToOnboarding}
            className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--muted)] transition-colors hover:text-[var(--charcoal)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>직무 다시 고르기</span>
          </button>
          <span className="ws-caption">
            {track.company} · {candidateName} 지원자
          </span>
        </div>

        <div className="mt-10 flex items-end justify-between gap-6">
          <div>
            <span className="igno-overline">입사시험 · {track.title}</span>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="ws-num text-[56px] leading-[0.9]">0{currentIndex + 1}</span>
              <span className="ws-num text-[22px] text-[var(--stone)]">/ 0{questions.length}</span>
            </div>
          </div>
          <div className="pb-1 text-right text-[12.5px] text-[var(--muted)]">
            {liveStreak >= 2 && (
              <div className="tabular-nums text-[var(--pending)]">{liveStreak}문제 연속 정답</div>
            )}
            <div className="tabular-nums">지금까지 {liveXpEstimate} XP</div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-5 gap-1.5" aria-hidden="true">
          {questions.map((q, idx) => {
            const done = Boolean(feedback[idx])
            const ok = Boolean(feedback[idx]?.isCorrect)
            const isCurr = idx === currentIndex
            return (
              <div
                key={q.id}
                className={`h-[3px] transition-colors duration-300 ${
                  done
                    ? ok
                      ? 'bg-[var(--charcoal)]'
                      : 'bg-[var(--revise)]'
                    : isCurr
                      ? 'bg-[var(--graphite)]/40'
                      : 'bg-[var(--mist)]'
                }`}
              />
            )
          })}
        </div>

        {/* Question */}
        <article className="mt-12">
          <div className="ws-caption">{currentQuestion.skillTag} · 20점</div>
          <h1 className="font-serif-editorial mt-3 text-[22px] font-bold leading-[1.45] tracking-[-0.02em] text-[var(--charcoal)] sm:text-[26px]">
            <GlossaryText text={currentQuestion.prompt} />
          </h1>

          <div className="mt-8 space-y-2.5">
            {currentQuestion.choices.map((choice, cIdx) => {
              const isPicked = currentSelected === cIdx
              const isCorrectChoice = cIdx === currentFeedback?.correctIndex

              let stateClass = ''
              if (hasAnsweredCurrent) {
                if (isCorrectChoice) stateClass = '!border-[var(--pass)] !bg-[var(--pass-bg)]'
                else if (isPicked) stateClass = '!border-[var(--revise)] !bg-[var(--revise-bg)]'
                else stateClass = 'opacity-45'
              }

              return (
                <button
                  key={cIdx}
                  type="button"
                  disabled={hasAnsweredCurrent || pendingChoice !== null}
                  aria-busy={pendingChoice === cIdx}
                  onClick={() => void handleSelectChoice(cIdx)}
                  className={`ws-choice items-center ${stateClass} ${pendingChoice === cIdx ? '!border-[var(--charcoal)]' : ''}`}
                >
                  <span
                    className={`ws-num flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[16px] ${
                      hasAnsweredCurrent && isCorrectChoice
                        ? 'border-[var(--pass)] bg-[var(--pass)] text-[var(--ivory)]'
                        : hasAnsweredCurrent && isPicked
                          ? 'border-[var(--revise)] bg-[var(--revise)] text-[var(--ivory)]'
                          : 'border-[var(--border)] text-[var(--charcoal)]'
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
                  <span className="text-[14.5px] leading-relaxed text-[var(--charcoal)]"><GlossaryText text={choice} /></span>
                </button>
              )
            })}
          </div>

          {hasAnsweredCurrent && (
            <div className="igno-enter mt-8 border-t border-[var(--border)] pt-6" role="status">
              <div
                className={`text-[14px] font-medium ${isCurrentCorrect ? 'text-[var(--pass)]' : 'text-[var(--revise)]'}`}
              >
                {isCurrentCorrect
                  ? '맞았어요. +30 XP'
                  : `아쉬워요. 정답은 ${(currentFeedback?.correctIndex ?? 0) + 1}번입니다.`}
                {liveStreak >= 3 && isCurrentCorrect && (
                  <span className="ml-2 text-[var(--pending)]">연속 정답 보너스 +15 XP</span>
                )}
              </div>
              <p className="ws-prose mt-2"><GlossaryText text={currentFeedback?.explanation ?? ''} /></p>
            </div>
          )}
          {answerError && (
            <p className="mt-6 text-[13px] text-[var(--revise)]" role="alert">
              {answerError}
            </p>
          )}

          <div className="mt-10 flex justify-end">
            <button
              type="button"
              disabled={!hasAnsweredCurrent || (currentIndex + 1 >= questions.length && !serverResult)}
              onClick={handleNext}
              className="igno-btn igno-btn--primary w-full sm:w-auto"
            >
              <span>{currentIndex + 1 < questions.length ? '다음 문제' : '결과 보기'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </article>
      </div>
    </div>
  )
}
