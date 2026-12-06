import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MessageCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import {
  EXPERIENCE_SCENARIOS,
  getExperienceResultSummary,
  type ExperienceRoleId,
} from '@/workstation/data/experienceMode'

interface ExperienceModeViewProps {
  roleId: ExperienceRoleId
  onSwitchRole: (next: ExperienceRoleId) => void
  onBackToOnboarding: () => void
  onProceedToSimulation: (roleId: ExperienceRoleId) => void
}

export function ExperienceModeView({
  roleId,
  onSwitchRole,
  onBackToOnboarding,
  onProceedToSimulation,
}: ExperienceModeViewProps) {
  const scenario = EXPERIENCE_SCENARIOS[roleId]
  const otherRoleId: ExperienceRoleId = roleId === 'design' ? 'sales' : 'design'
  const otherScenario = EXPERIENCE_SCENARIOS[otherRoleId]

  const [stepIdx, setStepIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [completed, setCompleted] = useState(false)

  const currentScene = scenario.scenes[stepIdx] ?? scenario.scenes[0]
  const selectedChoiceId = answers[currentScene.id]
  const selectedChoice = currentScene.choices.find((c) => c.id === selectedChoiceId) ?? null

  const handleSelectRole = (next: ExperienceRoleId) => {
    setStepIdx(0)
    setAnswers({})
    setCompleted(false)
    onSwitchRole(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleChoose = (choiceId: string) => {
    setAnswers((prev) => ({
      ...prev,
      [currentScene.id]: choiceId,
    }))
  }

  const handleNext = () => {
    if (!selectedChoice) return
    if (stepIdx < scenario.scenes.length - 1) {
      setStepIdx((prev) => prev + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      setCompleted(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleRestart = () => {
    setStepIdx(0)
    setAnswers({})
    setCompleted(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const chosenRecords = scenario.scenes.map((scene) => {
    const choice = scene.choices.find((c) => c.id === answers[scene.id]) ?? scene.choices[0]
    return { scene, choice }
  })

  const resultSummary = getExperienceResultSummary(
    roleId,
    chosenRecords.map((item) => item.choice.styleTag),
  )

  return (
    <div className="igno-enter mx-auto w-full max-w-[1600px] px-4 pb-20 pt-6 md:px-8 md:pt-8 lg:px-10">
      {/* Top Bar: Back + Role Switcher + Progress */}
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToOnboarding}
            className="inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--ivory)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--charcoal)] transition-colors hover:border-[var(--charcoal)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>트랙 선택으로</span>
          </button>

          <div
            className="inline-flex border border-[var(--charcoal)] bg-[var(--ivory)]"
            role="tablist"
            aria-label="직군 체험 전환"
          >
            {(['design', 'sales'] as const).map((id, idx) => {
              const active = roleId === id
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectRole(id)}
                  className={`px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                    idx > 0 ? 'border-l border-[var(--charcoal)]' : ''
                  } ${
                    active
                      ? 'bg-[var(--charcoal)] text-[var(--ivory)]'
                      : 'text-[var(--charcoal)] hover:bg-[var(--sand)]'
                  }`}
                >
                  {EXPERIENCE_SCENARIOS[id].label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Simple 3-Scene Step Indicator */}
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          {scenario.scenes.map((sc, idx) => {
            const done = completed || idx < stepIdx
            const current = !completed && idx === stepIdx
            return (
              <span
                key={sc.id}
                className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-medium ${
                  current
                    ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                    : done
                      ? 'border-[var(--pass-border)] bg-[var(--pass-bg)] text-[var(--pass)]'
                      : 'border-[var(--border)] bg-[var(--ivory)] text-[var(--muted)]'
                }`}
              >
                <span className="tabular-nums">{idx + 1}/3</span>
                <span>{sc.timeLabel}</span>
              </span>
            )
          })}
        </div>
      </div>

      {/* Intro Subtitle */}
      <div className="mb-6 border border-[var(--border)] bg-[var(--sand)]/55 px-5 py-4">
        <div className="text-[11px] font-semibold text-[var(--muted)]">
          전문 용어 · 데이터 표 없는 2분 직군 체험
        </div>
        <h1 className="font-serif-editorial mt-1 text-[22px] font-bold text-[var(--charcoal)] sm:text-[26px]">
          {scenario.label} — {scenario.subtitle}
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--graphite)]">{scenario.dailyGoal}</p>
      </div>

      {!completed ? (
        <section className="border border-[var(--charcoal)] bg-[var(--ivory)] p-5 sm:p-7">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
            {/* Left Column: Visual Story & Field Quote */}
            <div className="min-w-0 space-y-4 lg:col-span-5">
              <div className="overflow-hidden border border-[var(--border)] bg-[var(--sand)]">
                <img
                  src={currentScene.image}
                  alt={currentScene.title}
                  className="h-44 w-full object-cover sm:h-52 lg:h-60"
                />
              </div>

              <div>
                <div className="text-[12px] font-semibold text-[var(--muted)]">
                  <span className="tabular-nums">{currentScene.timeLabel}</span> · 장면 {stepIdx + 1}/3
                </div>
                <h2 className="font-serif-editorial mt-1 text-[21px] font-bold leading-snug text-[var(--charcoal)] sm:text-[24px]">
                  {currentScene.title}
                </h2>
                <p className="mt-3 text-[14.5px] leading-[1.75] text-[var(--graphite)]">
                  {currentScene.situation}
                </p>
              </div>

              <div className="border-l-2 border-[var(--charcoal)] bg-[var(--sand)]/65 px-4 py-3">
                <div className="mb-1 flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--muted)]">
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{currentScene.quoteAuthor}의 한마디</span>
                </div>
                <p className="text-[13.5px] font-medium leading-relaxed text-[var(--charcoal)]">
                  “{currentScene.quoteText}”
                </p>
              </div>
            </div>

            {/* Right Column: Plain-Language Choices & Instant Reaction */}
            <div className="min-w-0 space-y-4 lg:col-span-7">
              <div className="text-[15px] font-bold text-[var(--charcoal)]">
                {currentScene.question}
              </div>

              <div className="space-y-2.5">
                {currentScene.choices.map((choice, idx) => {
                  const isChosen = selectedChoice?.id === choice.id
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      aria-pressed={isChosen}
                      onClick={() => handleChoose(choice.id)}
                      className={`flex w-full items-start gap-3.5 border p-4 text-left transition-colors ${
                        isChosen
                          ? 'border-[var(--charcoal)] bg-[var(--sand)]'
                          : 'border-[var(--border)] bg-[var(--ivory)] hover:border-[var(--graphite)]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border text-[11px] font-bold ${
                          isChosen
                            ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                            : 'border-[var(--border)] bg-[var(--ivory)] text-[var(--muted)]'
                        }`}
                      >
                        {isChosen ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[14.5px] font-semibold text-[var(--charcoal)]">
                          {choice.title}
                        </div>
                        <p className="mt-1 text-[13px] leading-relaxed text-[var(--graphite)]">
                          {choice.detail}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Instant Reaction + Role Insight */}
              {selectedChoice ? (
                <div className="space-y-3 border border-[var(--charcoal)] bg-[var(--sand)]/45 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--charcoal)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--pass)]" />
                      <span>선택 결과 바로 보기</span>
                    </span>
                    <span className="border border-[var(--charcoal)] bg-[var(--ivory)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--charcoal)]">
                      {selectedChoice.styleTag}
                    </span>
                  </div>

                  <div>
                    <div className="text-[11.5px] font-semibold text-[var(--muted)]">현장 반응</div>
                    <p className="mt-0.5 text-[13.5px] leading-relaxed text-[var(--charcoal)]">
                      {selectedChoice.reaction}
                    </p>
                  </div>

                  <div className="border-t border-[var(--border)] pt-3">
                    <div className="text-[11.5px] font-semibold text-[var(--muted)]">
                      이 직군이 실제로 고민하는 포인트
                    </div>
                    <p className="mt-0.5 text-[13.5px] leading-relaxed text-[var(--graphite)]">
                      {selectedChoice.roleTakeaway}
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="igno-btn igno-btn--primary w-full sm:w-auto"
                    >
                      <span>
                        {stepIdx < scenario.scenes.length - 1
                          ? `다음 장면으로 (${stepIdx + 2}/3)`
                          : '체험 결과 보기'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <p className="border border-dashed border-[var(--border)] bg-[var(--sand)]/30 px-4 py-3 text-[13px] text-[var(--muted)]">
                  위 보기 중 하나를 눌러 보면, 현장 반응과 이 직군의 실제 고민을 바로 확인할 수 있습니다. (다른 보기를 눌러 비교해 보셔도 좋아요)
                </p>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="border border-[var(--charcoal)] bg-[var(--ivory)] p-5 sm:p-7">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
            {/* Left Column: Experience Result & 3-Scene Recap */}
            <div className="min-w-0 space-y-5 lg:col-span-7">
              <div>
                <div className="inline-flex items-center gap-1.5 border border-[var(--pass-border)] bg-[var(--pass-bg)] px-3 py-1 text-[11.5px] font-semibold text-[var(--pass)]">
                  <Check className="h-3.5 w-3.5" />
                  <span>{scenario.label} 완료</span>
                </div>
                <h2 className="font-serif-editorial mt-3 text-[22px] font-bold leading-snug text-[var(--charcoal)] sm:text-[26px]">
                  {resultSummary.headline}
                </h2>
                <p className="mt-2 text-[14.5px] leading-[1.7] text-[var(--graphite)]">
                  {resultSummary.description}
                </p>

                <div className="mt-3.5 flex flex-wrap gap-2">
                  {resultSummary.tags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-[var(--charcoal)] bg-[var(--sand)] px-3 py-1 text-[12px] font-semibold text-[var(--charcoal)]"
                    >
                      # {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[var(--border)] pt-5">
                <div className="text-[12px] font-semibold text-[var(--muted)]">
                  오늘 내가 고른 3가지 순간 돌아보기
                </div>
                {chosenRecords.map(({ scene, choice }) => (
                  <div
                    key={scene.id}
                    className="border border-[var(--border)] bg-[var(--sand)]/35 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[var(--muted)]">
                      <span>
                        <span className="tabular-nums font-semibold">{scene.timeLabel}</span> · {scene.title}
                      </span>
                      <span className="font-semibold text-[var(--charcoal)]">{choice.styleTag}</span>
                    </div>
                    <div className="mt-1 text-[13.5px] font-semibold text-[var(--charcoal)]">
                      선택: {choice.title}
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--graphite)]">
                      {choice.roleTakeaway}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Fit Points + Next Actions */}
            <div className="min-w-0 space-y-5 border border-[var(--border)] bg-[var(--sand)]/45 p-5 lg:col-span-5">
              <div>
                <div className="text-[12px] font-semibold text-[var(--muted)]">직무 미리보기</div>
                <h3 className="font-serif-editorial mt-1 text-[19px] font-bold text-[var(--charcoal)]">
                  이 직군, 이런 분과 잘 맞아요
                </h3>
                <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-[var(--graphite)]">
                  {scenario.fitPoints.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--charcoal)]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => onProceedToSimulation(roleId)}
                  className="igno-btn igno-btn--primary w-full"
                >
                  <span>이 직군 본격 실무 체험하기</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectRole(otherRoleId)}
                  className="igno-btn igno-btn--secondary w-full"
                >
                  <span>{otherScenario.shortLabel} 직군도 2분 체험하기</span>
                </button>

                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex w-full items-center justify-center gap-1.5 py-1.5 text-[12px] text-[var(--muted)] hover:text-[var(--charcoal)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>처음부터 다시 해보기</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
