import { useState } from 'react'
import { Compass, Lightbulb, ListOrdered, SkipForward, Zap } from 'lucide-react'
import { GlossaryText } from '@/workstation/components/Glossary'
import { DIFFICULTY_MODE_LIST, getDifficultyMode, getPassRules } from '@/workstation/data/entranceExam'
import type { CompetencyLevel, DifficultyMode, TaskDifficultyGuide, TaskSkip } from '@/workstation/types/simulation'

/*
 * The pass line (difficulty) is chosen once, on the employee pass, and stays for the whole day:
 * the certificate states it, so it cannot be lowered for one task and raised again afterwards.
 * A task that was sent back can still be skipped. The server decides both; these only ask.
 */

/** The choice on the employee pass. Nothing is picked until the candidate picks. */
export function DifficultyChoice({
  value,
  error,
  onChange,
}: {
  value: DifficultyMode | null
  error?: string
  onChange: (mode: DifficultyMode) => void
}) {
  return (
    <div>
      <div id="difficulty-choice-label" className="ws-label block text-[11.5px] text-[var(--muted)]">
        채점 난이도
      </div>
      <div
        className="ws-filter mt-2"
        role="group"
        aria-labelledby="difficulty-choice-label"
        aria-describedby="difficulty-choice-note"
      >
        {DIFFICULTY_MODE_LIST.map((mode) => (
          <button
            key={mode.id}
            type="button"
            aria-pressed={value === mode.id}
            onClick={() => onChange(mode.id)}
            title={mode.summary}
          >
            {mode.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--graphite)]" aria-live="polite">
        {value ? getDifficultyMode(value).summary : '쉬움·보통·어려움 중 하나를 골라 주세요.'}
      </p>
      <p id="difficulty-choice-note" className="mt-1 text-[11.5px] leading-relaxed text-[var(--muted)]">
        출근하면 퇴근할 때까지 바꿀 수 없고, 인증서에 그대로 적혀요.
      </p>
      {error && (
        <p className="mt-2 text-[12px] text-[var(--revise)]" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** The day's pass line as the workspace shows it: stated, not changeable. */
export function DifficultyFixed({ value, level }: { value: DifficultyMode; level: CompetencyLevel }) {
  const rules = getPassRules(level, value)
  return (
    <div className="ws-card ws-card--tint p-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[14px] font-medium text-[var(--charcoal)]">{getDifficultyMode(value).label}</span>
        <span className="text-[11.5px] text-[var(--muted)]">출근할 때 정한 난이도</span>
      </div>
      <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--muted)]">
        {`${getDifficultyMode(value).summary} 지금 기준: 판단 근거 ${rules.minRationaleLength}자 이상${rules.missionRequired ? '' : ' · 추가 미션 선택'}. 근무 중에는 바꿀 수 없고, 인증서에 그대로 적혀요.`}
      </p>
    </div>
  )
}

/** Shown under a sent-back review: skip this task (after a confirm) instead of sending it again. */
export function SkipOffer({
  attempt,
  isSkipping,
  error,
  onSkip,
}: {
  attempt: number
  isSkipping: boolean
  error: string | null
  onSkip: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="ws-card ws-card--tint p-5 sm:p-6">
      <div className="flex items-center gap-2 text-[13.5px] font-medium text-[var(--charcoal)]">
        <Compass className="h-4 w-4 text-[var(--muted)]" />
        <span>막혔다면 이 단계를 건너뛸 수 있어요</span>
      </div>

      <div className="mt-4">
        <p className="text-[12.5px] leading-relaxed text-[var(--graphite)]">
          아래 피드백을 반영해 다시 내도 되고, 건너뛰어도 돼요. 건너뛰면 {attempt}차 제출 결과가 그대로 인증서에
          반영되고, 팀장이 통과 방법을 조언해 줘요. 건너뛴 과제는 다시 낼 수 없고 경험치(XP)도 받지 않아요.
        </p>
        {!confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={isSkipping}
            className="igno-btn igno-btn--secondary igno-btn--sm mt-3"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span>건너뛰고 다음 단계로</span>
          </button>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="건너뛰기 확인">
            <button
              type="button"
              onClick={onSkip}
              disabled={isSkipping}
              aria-busy={isSkipping}
              className="igno-btn igno-btn--primary igno-btn--sm"
            >
              <span>{isSkipping ? '조언을 받는 중…' : `${attempt}차 결과로 건너뛰기`}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={isSkipping}
              className="igno-btn igno-btn--ghost igno-btn--sm"
            >
              취소
            </button>
          </div>
        )}
      </div>
      {error && (
        <p className="mt-4 text-[12.5px] text-[var(--revise)]" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** The lead's advice on a skipped task: what was missing, how it would have passed, what next. */
export function SkipAdviceCard({
  skip,
  leadName,
  leadTitle,
}: {
  skip: TaskSkip
  leadName: string
  leadTitle: string
}) {
  const { advice } = skip
  const avg = Math.round(
    (skip.scores.problemDefinition + skip.scores.visualCraft + skip.scores.designRationale + skip.scores.communication) / 4,
  )
  return (
    <section className="ws-card p-6 sm:p-7" aria-label="건너뛴 단계에 대한 팀장 조언">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="igno-chip igno-chip--neutral">
          <span>건너뜀 · {skip.basedOnAttempt}차 결과 반영</span>
        </span>
        <span className="ws-caption tabular-nums">
          {leadName} {leadTitle} · {skip.virtualTime} · 인증서 반영 평균 {avg}점
        </span>
      </div>
      <h2 className="font-serif-editorial mt-5 text-[22px] font-bold leading-snug tracking-[-0.02em] text-[var(--charcoal)]">
        {advice.headline}
      </h2>
      <p className="ws-prose mt-3"><GlossaryText text={advice.summary} /></p>

      <div className="mt-6 grid gap-8 border-t border-[var(--border)] pt-6 md:grid-cols-2">
        {advice.missed.length > 0 && (
          <div>
            <div className="igno-overline !text-[var(--revise)]">마지막 제출에서 남은 것</div>
            <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-[var(--graphite)]">
              {advice.missed.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--revise)]" />
                  <span><GlossaryText text={item} /></span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {advice.modelAnswer.length > 0 && (
          <div>
            <div className="igno-overline !text-[var(--pass)]">이렇게 하면 통과였어요</div>
            <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-[var(--graphite)]">
              {advice.modelAnswer.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--pass)]" />
                  <span><GlossaryText text={item} /></span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {advice.coachingTips.length > 0 && (
        <div className="mt-6 border-t border-[var(--border)] pt-6">
          <div className="igno-overline">다음에 쓸 때</div>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {advice.coachingTips.map((tip, i) => (
              <li key={i} className="border-l-2 border-[var(--charcoal)] pl-3.5 text-[13.5px] leading-relaxed text-[var(--graphite)]">
                <GlossaryText text={tip} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="ws-note mt-6">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pending)]" />
        <span><GlossaryText text={advice.nextTip} /></span>
      </div>
    </section>
  )
}

/**
 * What the chosen difficulty did to this task: 쉬움 shows the order to work it in, 어려움 says
 * which condition was added and which helpers are hidden. Normal tasks show nothing.
 */
export function DifficultyGuideCard({ guide }: { guide?: TaskDifficultyGuide }) {
  if (!guide) return null
  if (guide.mode === 'easy') {
    return (
      <div className="mt-6 rounded-[12px] border border-[var(--border)] bg-[var(--sand)] px-4 py-3.5">
        <div className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--charcoal)]">
          <ListOrdered className="h-3.5 w-3.5 text-[var(--pass)]" />
          <span>쉬움 · 이 순서로 풀어 보세요</span>
        </div>
        <ol className="mt-2.5 space-y-1.5">
          {(guide.steps ?? []).map((step, i) => (
            <li key={i} className="flex gap-2.5 text-[13px] leading-relaxed text-[var(--graphite)]">
              <span className="ws-num w-4 shrink-0 text-[var(--muted)]">{i + 1}</span>
              <span><GlossaryText text={step} /></span>
            </li>
          ))}
        </ol>
        {guide.removedOptionId && (
          <p className="mt-2.5 text-[11.5px] text-[var(--muted)]">함정 선택지 하나를 뺐어요.</p>
        )}
      </div>
    )
  }
  return (
    <div className="mt-6 rounded-[12px] border border-[var(--charcoal)] px-4 py-3.5">
      <div className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--charcoal)]">
        <Zap className="h-3.5 w-3.5 text-[var(--revise)]" />
        <span>어려움 · 조건이 하나 늘었어요</span>
      </div>
      {guide.extraConstraint && (
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--charcoal)]">
          <GlossaryText text={guide.extraConstraint} />
        </p>
      )}
      <p className="mt-2 text-[11.5px] text-[var(--muted)]">팁, 계산식, 계산기와 표의 표시·정리 보기는 숨겼어요.</p>
    </div>
  )
}
