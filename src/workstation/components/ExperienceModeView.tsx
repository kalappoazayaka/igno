import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  FileCheck2,
  Mail,
  MessageCircle,
  RefreshCw,
  Share2,
  ShieldCheck,
  Table2,
} from 'lucide-react'
import {
  EXPERIENCE_SCENARIOS,
  getExperienceResultSummary,
  getExperienceStyleGuide,
  type ExperienceArtifact,
  type ExperienceIgniumSample,
  type ExperienceRoleId,
} from '@/workstation/data/experienceMode'
import { IgnoLockup, StatusChip } from '@/workstation/components/IgnoBrand'
import {
  canNativeShareImage,
  downloadExperienceShareCard,
  shareExperienceShareCard,
  type ExperienceShareCardData,
} from '@/workstation/utils/experienceShareCard'
import { SplitText } from '@/workstation/components/SplitText'

const ROLE_ORDER: ExperienceRoleId[] = ['design', 'sales', 'admin', 'marketing']

interface ExperienceModeViewProps {
  roleId: ExperienceRoleId
  onSwitchRole: (next: ExperienceRoleId) => void
  onBackToOnboarding: () => void
  onProceedToSimulation: (roleId: ExperienceRoleId) => void
}

function ExperienceArtifactCard({ artifact }: { artifact: ExperienceArtifact }) {
  const Icon = artifact.type === 'email' ? Mail : artifact.type === 'approval' ? FileCheck2 : Table2

  return (
    <div className="ws-card overflow-hidden">
      <div className="border-b border-[var(--border)] bg-[var(--sand)]/80 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 text-[var(--muted)]">
          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="igno-overline">{artifact.badge}</span>
        </div>
        <h3 className="font-serif-editorial mt-1.5 text-[16px] font-bold leading-snug text-[var(--charcoal)]">
          {artifact.headerTitle}
        </h3>
        {artifact.metaLines.length > 0 && (
          <div className="mt-1.5 space-y-0.5 text-[11.5px] leading-relaxed text-[var(--muted)]">
            {artifact.metaLines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        {artifact.excerpt && (
          <p className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--ivory)] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[var(--graphite)]">
            {artifact.excerpt}
          </p>
        )}

        {artifact.rows && artifact.rows.length > 0 && (
          <dl className="divide-y divide-[var(--border)] rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--ivory)]">
            {artifact.rows.map((row) => {
              const toneClass =
                row.tone === 'critical'
                  ? 'font-semibold text-[var(--revise)]'
                  : row.tone === 'warning'
                    ? 'font-semibold text-[var(--pending)]'
                    : 'font-medium text-[var(--charcoal)]'

              return (
                <div
                  key={row.label}
                  className="grid gap-1 px-3.5 py-2.5 sm:grid-cols-12 sm:items-baseline sm:gap-3"
                >
                  <dt className="text-[11.5px] font-medium text-[var(--muted)] sm:col-span-4">{row.label}</dt>
                  <dd className={`text-[12.5px] leading-snug sm:col-span-8 ${toneClass}`}>{row.value}</dd>
                </div>
              )
            })}
          </dl>
        )}
      </div>

      {artifact.footerNote && (
        <div className="border-t border-[var(--border)] bg-[var(--sand)]/50 px-4 py-2.5 text-[11.5px] leading-relaxed text-[var(--muted)] sm:px-5">
          {artifact.footerNote}
        </div>
      )}
    </div>
  )
}

function IgniumSampleCard({ sample }: { sample: ExperienceIgniumSample }) {
  return (
    <div className="space-y-3 border-t border-[var(--border)] pt-6">
      <div>
        <span className="igno-overline">60분 실제 과제 수료 예시</span>
        <h3 className="font-serif-editorial mt-1 text-[19px] font-bold text-[var(--charcoal)]">
          실제 과제를 마치면 이런 IGNIUM 인증서를 받아요
        </h3>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">
          단순 점수가 아니라 지시 확인·수치 검증·돌발 대응 순서가 타임스탬프로 기록됩니다.
        </p>
      </div>

      <article className="overflow-hidden rounded-[var(--radius-card)] bg-[var(--charcoal)] p-5 text-[var(--ivory)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line-light)] pb-5">
          <div>
            <IgnoLockup reverse size="sm" />
            <p className="mt-3 text-[12px] text-[var(--ivory)]/60">IGNIUM 과정 검증 인증서</p>
            <h4 className="font-serif-editorial mt-1 text-[19px] font-bold leading-snug sm:text-[21px]">
              {sample.certificateTitle}
            </h4>
          </div>

          <div className="text-left sm:text-right">
            <StatusChip status="PASS" label="예시 샘플 · 실제 수료 시 발급" dark />
            <div className="tabular-nums mt-2 text-[11px] tracking-[0.1em] text-[var(--ivory)]/70">
              {sample.sampleCode}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="text-[12.5px] font-medium text-[var(--ivory)]/90">{sample.sampleTrack}</div>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--ivory)]/75">{sample.summaryLine}</p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-px border border-[var(--line-light)] bg-[var(--line-light)] sm:grid-cols-2">
          {sample.metrics.map((cell) => (
            <div key={cell.label} className="bg-[var(--charcoal)] p-3.5">
              <div className="text-[10.5px] text-[var(--ivory)]/60">{cell.label}</div>
              <div className="tabular-nums font-serif-editorial mt-1 text-[19px] font-bold text-[var(--ivory)]">
                {cell.value}
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--ivory)]/55">{cell.sub}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 border border-[var(--line-light)] p-3.5">
          <div className="text-[12px] text-[var(--ivory)]/60">
            09:00—18:00 과정 로그 기록 예시
          </div>
          <ol className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {sample.timeline.map((item) => (
              <li key={item.time} className="flex items-baseline gap-2 text-[12px] leading-snug">
                <span className="tabular-nums shrink-0 font-semibold text-[var(--pass-dark)]">{item.time}</span>
                <span className="text-[var(--ivory)]/80">{item.step}</span>
              </li>
            ))}
          </ol>
        </div>
      </article>
    </div>
  )
}

export function ExperienceModeView({
  roleId,
  onSwitchRole,
  onBackToOnboarding,
  onProceedToSimulation,
}: ExperienceModeViewProps) {
  const scenario = EXPERIENCE_SCENARIOS[roleId]
  // The next family in the list, so "다른 직군도 체험하기" walks through all three
  const otherRoleId: ExperienceRoleId = ROLE_ORDER[(ROLE_ORDER.indexOf(roleId) + 1) % ROLE_ORDER.length]
  const otherScenario = EXPERIENCE_SCENARIOS[otherRoleId]

  const [stepIdx, setStepIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [completed, setCompleted] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [shareNotice, setShareNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const supportsNativeShare = useMemo(() => canNativeShareImage(), [])

  const currentScene = scenario.scenes[stepIdx] ?? scenario.scenes[0]
  const selectedChoiceId = answers[currentScene.id]
  const selectedChoice = currentScene.choices.find((c) => c.id === selectedChoiceId) ?? null
  const selectedStyleGuide = selectedChoice ? getExperienceStyleGuide(selectedChoice.styleTag) : null

  const handleSelectRole = (next: ExperienceRoleId) => {
    setStepIdx(0)
    setAnswers({})
    setCompleted(false)
    setShareNotice(null)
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
    setShareNotice(null)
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

  const buildShareData = (): ExperienceShareCardData => ({
    roleId,
    roleLabel: scenario.label,
    headline: resultSummary.headline,
    description: resultSummary.description,
    tagGuides: resultSummary.tagGuides,
    moments: chosenRecords.map(({ scene, choice }) => ({
      timeLabel: scene.timeLabel,
      sceneTitle: scene.title,
      choiceTitle: choice.title,
      styleTag: choice.styleTag,
      takeaway: choice.roleTakeaway,
    })),
  })

  const handleDownloadImage = async () => {
    if (isExporting) return
    setIsExporting(true)
    setShareNotice(null)
    try {
      await downloadExperienceShareCard(buildShareData())
      setShareNotice({ tone: 'ok', text: '결과 이미지를 PNG 파일로 저장했어요.' })
    } catch (err) {
      setShareNotice({
        tone: 'error',
        text: err instanceof Error ? err.message : '이미지 저장 중 문제가 생겼어요. 다시 시도해 주세요.',
      })
    } finally {
      setIsExporting(false)
    }
  }

  const handleNativeShare = async () => {
    if (isExporting) return
    setIsExporting(true)
    setShareNotice(null)
    try {
      const outcome = await shareExperienceShareCard(buildShareData())
      if (outcome === 'shared') {
        setShareNotice({ tone: 'ok', text: '결과 이미지를 공유했어요.' })
      } else if (outcome === 'downloaded') {
        setShareNotice({ tone: 'ok', text: '공유 대신 결과 이미지를 PNG로 저장했어요.' })
      }
    } catch (err) {
      setShareNotice({
        tone: 'error',
        text: err instanceof Error ? err.message : '이미지 공유 중 문제가 생겼어요. 저장 버튼을 이용해 주세요.',
      })
    } finally {
      setIsExporting(false)
    }
  }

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

          <div className="ws-filter" role="tablist" aria-label="직군 체험 전환">
            {ROLE_ORDER.map((id) => {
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
          <h1 className="ws-display mt-4 !text-[clamp(26px,3vw,40px)]">
            <SplitText text={scenario.subtitle} />
          </h1>
        </div>
        <p className="ws-prose lg:col-span-4">{scenario.dailyGoal}</p>
      </div>

      {!completed ? (
        <section>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Left Column: Miniature Real-Task Artifact + Situation & Quote */}
            <div className="min-w-0 space-y-5 lg:col-span-5">
              <ExperienceArtifactCard artifact={currentScene.artifact} />

              <div>
                <div className="ws-caption pt-1">
                  <span className="tabular-nums">{currentScene.timeLabel}</span> · 장면 {stepIdx + 1}/3
                </div>
                <h2 className="font-serif-editorial mt-1 text-[21px] font-bold leading-snug text-[var(--charcoal)] sm:text-[24px]">
                  {currentScene.title}
                </h2>
                <p className="ws-prose mt-3">{currentScene.situation}</p>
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

            {/* Right Column: Realistic Choices & Instant Reaction */}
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
                        <div className="text-[14.5px] font-medium text-[var(--charcoal)]">{choice.title}</div>
                        <p className="mt-1 text-[13px] leading-relaxed text-[var(--graphite)]">{choice.detail}</p>
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Instant Reaction + Tag Meaning + Role Insight */}
              {selectedChoice && selectedStyleGuide ? (
                <div className="igno-enter ws-card ws-card--tint space-y-4 p-5 sm:p-6" role="status">
                  <div className="space-y-1.5 border-b border-[var(--border)] pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="igno-overline">이렇게 고르면</span>
                      <StatusChip status="NEUTRAL" label={selectedChoice.styleTag} />
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-[var(--graphite)]">
                      {selectedStyleGuide.meaning}
                    </p>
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
                        {stepIdx < scenario.scenes.length - 1 ? `다음 장면으로 (${stepIdx + 2}/3)` : '결과 보기'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      ) : (
        <section>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Left Column: Experience Result, Tag Interpretations, Share Card, 3-Scene Recap & IGNIUM Sample */}
            <div className="min-w-0 space-y-6 lg:col-span-7">
              <div>
                <StatusChip status="PASS" label={`${scenario.label} 완료`} />
                <h2 className="font-serif-editorial mt-3 text-[22px] font-bold leading-snug text-[var(--charcoal)] sm:text-[26px]">
                  {resultSummary.headline}
                </h2>
                <p className="mt-2 text-[14.5px] leading-[1.7] text-[var(--graphite)]">{resultSummary.description}</p>
              </div>

              {/* Plain-Korean explanation for every earned style tag */}
              <div className="ws-card space-y-4 p-5 sm:p-6">
                <div>
                  <span className="igno-overline">내 판단 성향 해석</span>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">
                    오늘 고른 선택이 어떤 업무 습관을 뜻하는지, 실제 60분 과제와는 어떻게 이어지는지 정리했어요.
                  </p>
                </div>

                <dl className="divide-y divide-[var(--border)]">
                  {resultSummary.tagGuides.map((guide) => (
                    <div key={guide.tag} className="space-y-1.5 py-3.5 first:pt-1 last:pb-0">
                      <dt className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-7 items-center rounded-full bg-[var(--charcoal)] px-3 text-[12px] font-semibold text-[var(--ivory)]">
                          {guide.tag}
                        </span>
                      </dt>
                      <dd className="space-y-1">
                        <p className="text-[13.5px] font-medium leading-relaxed text-[var(--charcoal)]">
                          {guide.meaning}
                        </p>
                        <p className="text-[12.5px] leading-relaxed text-[var(--graphite)]">{guide.strength}</p>
                        <p className="text-[12px] leading-relaxed text-[var(--muted)]">{guide.realTaskLink}</p>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Save / Share result card image */}
              <div className="ws-card ws-card--tint space-y-3 p-5 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <span className="igno-overline">결과 이미지 저장 · 공유</span>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--graphite)]">
                      성향 해석과 3가지 선택이 담긴 요약 카드를 이미지(PNG)로 저장해 주변에 공유할 수 있어요.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={() => void handleDownloadImage()}
                    disabled={isExporting}
                    aria-busy={isExporting}
                    className="igno-btn igno-btn--primary igno-btn--sm w-full sm:w-auto"
                  >
                    <Download className="h-4 w-4" />
                    <span>{isExporting ? '이미지 만드는 중…' : '결과 이미지로 저장'}</span>
                  </button>

                  {supportsNativeShare && (
                    <button
                      type="button"
                      onClick={() => void handleNativeShare()}
                      disabled={isExporting}
                      aria-busy={isExporting}
                      className="igno-btn igno-btn--secondary igno-btn--sm w-full sm:w-auto"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>주변에 공유하기</span>
                    </button>
                  )}
                </div>

                {shareNotice && (
                  <p
                    role={shareNotice.tone === 'error' ? 'alert' : 'status'}
                    className={`text-[12.5px] font-medium ${
                      shareNotice.tone === 'error' ? 'text-[var(--revise)]' : 'text-[var(--pass)]'
                    }`}
                  >
                    {shareNotice.text}
                  </p>
                )}
              </div>

              {/* 3-Scene Recap */}
              <div className="space-y-2.5 border-t border-[var(--border)] pt-5">
                <div className="text-[12px] font-semibold text-[var(--muted)]">오늘 내가 고른 3가지 순간 돌아보기</div>
                {chosenRecords.map(({ scene, choice }) => (
                  <div key={scene.id} className="border-b border-[var(--border)] pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[var(--muted)]">
                      <span>
                        <span className="tabular-nums font-semibold">{scene.timeLabel}</span> · {scene.title}
                      </span>
                      <span className="font-semibold text-[var(--charcoal)]">{choice.styleTag}</span>
                    </div>
                    <div className="mt-1 text-[13.5px] font-semibold text-[var(--charcoal)]">
                      선택: {choice.title}
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--graphite)]">{choice.roleTakeaway}</p>
                  </div>
                ))}
              </div>

              {/* Real 60-minute IGNIUM Certificate Sample */}
              <IgniumSampleCard sample={scenario.igniumSample} />
            </div>

            {/* Right Column: Fit Points + Clear No-Signup Next Action */}
            <div className="ws-card ws-card--tint min-w-0 space-y-5 p-6 sm:p-7 lg:sticky lg:top-24 lg:col-span-5">
              <div>
                <h3 className="font-serif-editorial text-[19px] font-bold text-[var(--charcoal)]">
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

              <div className="space-y-3 border-t border-[var(--border)] pt-4">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pass-border)] bg-[var(--pass-bg)] px-3 py-1 text-[12px] font-medium text-[var(--pass)]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>회원가입 불필요 · 비회원 바로 시작</span>
                </div>

                <button
                  type="button"
                  onClick={() => onProceedToSimulation(roleId)}
                  className="igno-btn igno-btn--primary w-full"
                >
                  <span>이름 적고 실제 과제 시작하기</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <p className="text-[12px] leading-relaxed text-[var(--muted)]">
                  회원가입이나 이메일 입력 없이, 다음 화면에서 사원증 이름(닉네임 가능)만 적으면 바로 시작합니다. 계정
                  가입은 기록을 다른 기기에도 남기고 싶을 때만 선택할 수 있어요.
                </p>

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
