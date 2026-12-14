import { useState } from 'react'
import { Compass, Lightbulb, ListOrdered, SkipForward, Zap } from 'lucide-react'
import { GlossaryText } from '@/workstation/components/Glossary'
import { DIFFICULTY_MODE_LIST, getDifficultyMode, getPassRules } from '@/workstation/data/entranceExam'
import type { CompetencyLevel, DifficultyMode, TaskDifficultyGuide, TaskSkip } from '@/workstation/types/simulation'

/*
 * Two ways past a task that feels too hard: lower the pass line (difficulty), or move on
 * once a submission has been sent back (skip). The server decides both; these only ask.
 */

/** Segmented picker for the pass line. Changing it applies to the next submission on. */
export function DifficultyPicker({
  value,
  level,
  saving,
  onChange,
  showSummary = true,
}: {
  value: DifficultyMode
  level: CompetencyLevel
  saving: boolean
  onChange: (mode: DifficultyMode) => void
  showSummary?: boolean
}) {
  const rules = getPassRules(level, value)
  return (
    <div>
      <div className="ws-filter" role="group" aria-label="채점 난이도" aria-busy={saving}>
        {DIFFICULTY_MODE_LIST.map((mode) => (
          <button
            key={mode.id}
            type="button"
            aria-pressed={value === mode.id}
            disabled={saving}
            onClick={() => onChange(mode.id)}
            title={mode.summary}
          >
            {mode.label}
          </button>
        ))}
      </div>
      {showSummary && (
        <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--muted)]">
          {saving
            ? '난이도를 바꾸는 중이에요…'
            : `${getDifficultyMode(value).summary} 지금 기준: 판단 근거 ${rules.minRationaleLength}자 이상${rules.missionRequired ? '' : ' · 추가 미션 선택'}. 점수 산정 방식은 그대로라 인증서 점수는 부풀지 않아요. 인증서에는 이 근무에서 한 번이라도 고른 가장 쉬운 난이도가 적혀요.`}
        </p>
      )}
    </div>
  )
}

/**
 * Shown under a sent-back review: skip this task (after a confirm), or lower the pass line
 * and try again.
 */
export function SkipOffer({
  attempt,
  difficulty,
  level,
  isSkipping,
  isDifficultySaving,
  error,
  onSkip,
  onChangeDifficulty,
}: {
  attempt: number
  difficulty: DifficultyMode
  level: CompetencyLevel
  isSkipping: boolean
  isDifficultySaving: boolean
  error: string | null
  onSkip: () => void
  onChangeDifficulty: (mode: DifficultyMode) => void
}) {
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="ws-card ws-card--tint p-5 sm:p-6">
      <div className="flex items-center gap-2 text-[13.5px] font-medium text-[var(--charcoal)]">
        <Compass className="h-4 w-4 text-[var(--muted)]" />
        <span>막혔다면 이렇게 할 수 있어요</span>
      </div>

      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div>
          <div className="igno-overline">난이도 낮추고 다시 내기</div>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--graphite)]">
            {difficulty === 'easy'
              ? '이미 가장 쉬운 기준이에요. 아래 피드백을 반영해 다시 내거나 이 단계를 건너뛰세요.'
              : '통과 기준만 낮아지고, 점수 계산은 그대로예요.'}
          </p>
          <div className="mt-3">
            <DifficultyPicker
              value={difficulty}
              level={level}
              saving={isDifficultySaving}
              onChange={onChangeDifficulty}
              showSummary={false}
            />
          </div>
        </div>

        <div>
          <div className="igno-overline">이 단계 건너뛰기</div>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--graphite)]">
            {attempt}차 제출 결과가 그대로 인증서에 반영되고, 팀장이 통과 방법을 조언해 줘요. 건너뛴 과제는 다시
            낼 수 없고 경험치(XP)도 받지 않아요.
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
