import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MessageCircle,
  RefreshCw,
} from 'lucide-react'
import {
  EXPERIENCE_SCENARIOS,
  getExperienceResultSummary,
  type ExperienceRoleId,
} from '@/workstation/data/experienceMode'
import { StatusChip } from '@/workstation/components/IgnoBrand'
import { CardGlass } from '@/components/GlassSurface'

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
    <div className="igno-enter ws-shell pb-24 pt-10 md:pt-14">
      {/* Top Bar: Back + Role Switcher + Progress */}
      <div className="mb-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToOnboarding}
            className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--muted)] transition-colors hover:text-[var(--charcoal)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>직무 고르기로</span>
          </button>

          <div
            className="ws-filter"
            role="tablist"
            aria-label="직군 체험 전환"
          >
            {(['design', 'sales'] as const).map((id) => {
              const active = roleId === id
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectRole(id)}
                >
                  {EXPERIENCE_SCENARIOS[id].label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Simple 3-Scene Step Indicator */}
        <ol className="ws-journey" aria-label="체험 장면">
          {scenario.scenes.map((sc, idx) => {
            const done = completed || idx < stepIdx
            const current = !completed && idx === stepIdx
            return (
              <li key={sc.id} className="flex items-center gap-1.5">
                {idx > 0 && <span className="ws-journey-sep" data-done={done || current} aria-hidden="true" />}
                <span
                  className="ws-journey-step"
                  data-state={done ? 'done' : current ? 'current' : 'todo'}
                  aria-current={current ? 'step' : undefined}
                >
                  <span className="ws-num">{['i', 'ii', 'iii'][idx]}</span>
                  <span className="tabular-nums">{sc.timeLabel}</span>
                </span>
              </li>
            )
          })}
        </ol>
      </div>

      {/* Intro Subtitle */}
      <div className="mb-12 grid gap-6 border-b border-[var(--border)] pb-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <span className="igno-overline">{scenario.label} · 2분</span>
          <h1 className="ws-display mt-4 !text-[clamp(26px,3vw,40px)]">{scenario.subtitle}</h1>
        </div>
        <p className="ws-prose lg:col-span-4">{scenario.dailyGoal}</p>
      </div>

      {!completed ? (
        <section>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Left Column: Visual Story & Field Quote */}
            <div className="min-w-0 space-y-4 lg:col-span-5">
              <div className="overflow-hidden rounded-[var(--radius-card)] bg-[var(--sand)]">
                <img
                  src={currentScene.image}
                  alt={currentScene.title}
                  className="h-48 w-full object-cover sm:h-56 lg:h-64"
                />
              </div>

              <div>
                <div className="ws-caption pt-2">
                  <span className="tabular-nums">{currentScene.timeLabel}</span> · 장면 {stepIdx + 1}/3
                </div>
                <h2 className="font-serif-editorial mt-1 text-[21px] font-bold leading-snug text-[var(--charcoal)] sm:text-[24px]">
                  {currentScene.title}
                </h2>
                <p className="ws-prose mt-3">
                  {currentScene.situation}
                </p>
              </div>

              <div className="ws-note flex-col gap-1">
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
              <div className="font-serif-editorial text-[19px] font-bold tracking-[-0.02em] text-[var(--charcoal)]">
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
                      className="ws-choice"
                    >
                      <span
                        className={`ws-num flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[15px] ${
                          isChosen
                            ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                            : 'border-[var(--border)] text-[var(--charcoal)]'
                        }`}
                      >
                        {isChosen ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[14.5px] font-medium text-[var(--charcoal)]">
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
                <div className="igno-enter ws-card ws-card--tint space-y-4 p-5 sm:p-6" role="status" data-glass-host="">
                  <CardGlass />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="igno-overline">이렇게 고르면</span>
                    <StatusChip status="NEUTRAL" label={selectedChoice.styleTag} />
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
                          : '결과 보기'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <p className="ws-caption">
                  하나를 고르면 현장 반응이 바로 보여요. 다른 보기를 눌러 비교해 봐도 괜찮아요.
                </p>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Left Column: Experience Result & 3-Scene Recap */}
            <div className="min-w-0 space-y-5 lg:col-span-7">
              <div>
                <StatusChip status="PASS" label={`${scenario.label} 완료`} />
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
                      className="inline-flex h-7 items-center rounded-full border border-[var(--border)] px-3 text-[12px] text-[var(--charcoal)]"
                    >
                      {tag}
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
                    className="border-b border-[var(--border)] pb-4"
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
            <div className="ws-card ws-card--tint min-w-0 space-y-5 p-6 sm:p-7 lg:col-span-5" data-glass-host="">
              <CardGlass />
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
                  <span>이름 적고 실제 과제 시작하기</span>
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
