import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { IgnoLockup } from '@/workstation/components/IgnoBrand'
import { FamilyCategoryGrid, JOB_FAMILIES, ServerNotice, tracksOf } from '@/workstation/components/JobFamilyView'
import { CardSlider } from '@/workstation/components/CardSlider'
import { DESIGNER_TRACKS, TRACK_LIST } from '@/workstation/data/scenarios'
import { TrackBreakdown, TrackFacts } from '@/workstation/components/TrackGuide'
import { TRACK_GUIDES } from '@/workstation/data/trackGuide'
import { AccountDialog } from '@/workstation/components/AccountDialog'
import { isAuthAvailable } from '@/workstation/services/auth'
import { useAccount } from '@/workstation/services/useAccount'
import type { DifficultyMode, TrackCategory, TrackId } from '@/workstation/types/simulation'
import { DifficultyChoice } from '@/workstation/components/SkipAndDifficulty'
import { SplitText } from '@/workstation/components/SplitText'

interface OnboardingViewProps {
  /** The workday server's health: null while it is being asked. */
  serverStatus: { ok: boolean; ai: boolean } | null
  /** A clock-in request is on its way: the start buttons wait for it. */
  isStarting: boolean
  /** Currently expanded job category, or null when only the full-width family rows are shown. */
  family: TrackCategory | null
  onSelectFamily: (next: TrackCategory | null) => void
  initialTrackId?: TrackId
  onStartExam: (candidateName: string, trackId: TrackId, difficulty: DifficultyMode) => void
  onSkipExamStart: (candidateName: string, trackId: TrackId, difficulty: DifficultyMode) => void
  onStartExperience: (role: TrackCategory) => void
  onRequestSignOut: () => void
}

const NAME_ERROR = '이름을 두 글자 이상 적어 주세요. 사원증과 퇴근 보고서에 들어가요.'
const DIFFICULTY_ERROR = '채점 난이도를 골라 주세요. 출근한 뒤에는 바꿀 수 없어요.'

export function OnboardingView({
  serverStatus,
  isStarting,
  family,
  onSelectFamily,
  initialTrackId,
  onStartExam,
  onSkipExamStart,
  onStartExperience,
  onRequestSignOut,
}: OnboardingViewProps) {
  const account = useAccount()
  const [accountDialog, setAccountDialog] = useState<'login' | 'signup' | null>(null)
  const closeAccountDialog = useCallback(() => setAccountDialog(null), [])

  const openingRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const subtracksRef = useRef<HTMLDivElement>(null)

  // Keep the closing family mounted while the split drawer fades & collapses smoothly
  const [renderedFamily, setRenderedFamily] = useState<TrackCategory | null>(family)
  useEffect(() => {
    if (family) {
      setRenderedFamily(family)
      return
    }
    const timer = window.setTimeout(() => setRenderedFamily(null), 390)
    return () => window.clearTimeout(timer)
  }, [family])

  useEffect(() => {
    if (!family || accountDialog) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onSelectFamily(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [family, accountDialog, onSelectFamily])

  const familyTracks = renderedFamily ? tracksOf(renderedFamily) : []
  const familyLabel = renderedFamily ? (JOB_FAMILIES.find((f) => f.id === renderedFamily)?.label ?? '') : ''

  const [selectedTrack, setSelectedTrack] = useState<TrackId | null>(() => {
    if (!family) return null
    const list = tracksOf(family)
    if (initialTrackId && list.some((t) => t.id === initialTrackId)) return initialTrackId
    return list[0]?.id ?? null
  })
  const [candidateName, setCandidateName] = useState('')
  const [nameError, setNameError] = useState('')
  // Chosen here and nowhere else: the day is graded on it and the certificate states it
  const [difficulty, setDifficulty] = useState<DifficultyMode | null>(null)
  const [difficultyError, setDifficultyError] = useState('')
  const nameInputRef = useRef<HTMLInputElement>(null)

  // 3D planet only where the opening has room for it (desktop); loaded after first paint.
  useEffect(() => {
    const opening = openingRef.current
    const stage = stageRef.current
    if (!opening || !stage || !window.matchMedia('(min-width: 1024px)').matches) return
    let handle: { destroy(): void } | null = null
    let cancelled = false
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200))
    idle(() => {
      void import('@/site/scene/heroScene').then(({ mountHeroScene }) => {
        if (cancelled) return
        handle = mountHeroScene(stage, opening, { anchor: null, width: 240, at: [0.53, 0.5] })
        if (handle) opening.classList.add('has-stage')
      })
    })
    return () => {
      cancelled = true
      handle?.destroy()
    }
  }, [])

  // Keep selectedTrack in sync when family or URL track changes (preserve during close animation).
  useEffect(() => {
    if (!renderedFamily) {
      setSelectedTrack(null)
      return
    }
    const list = tracksOf(renderedFamily)
    if (initialTrackId && (DESIGNER_TRACKS[initialTrackId]?.category ?? 'design') === renderedFamily) {
      setSelectedTrack(initialTrackId)
    } else {
      setSelectedTrack((prev) => (prev && list.some((t) => t.id === prev) ? prev : (list[0]?.id ?? null)))
    }
  }, [renderedFamily, initialTrackId])

  const activeTrack = renderedFamily
    ? (familyTracks.find((t) => t.id === selectedTrack) ?? familyTracks[0] ?? null)
    : null
  const trimmedName = candidateName.trim()
  const isOpen = Boolean(family)

  const validateName = (): string | null => {
    if (trimmedName.length < 2) {
      setNameError(NAME_ERROR)
      nameInputRef.current?.focus()
      return null
    }
    setNameError('')
    return trimmedName
  }

  /** Name and difficulty both set, or the first one missing is pointed out. */
  const validatePass = (): { name: string; difficulty: DifficultyMode } | null => {
    const name = validateName()
    if (!name) return null
    if (!difficulty) {
      setDifficultyError(DIFFICULTY_ERROR)
      return null
    }
    return { name, difficulty }
  }

  const handleSubmit = (event?: FormEvent) => {
    event?.preventDefault()
    if (!activeTrack) return
    const pass = validatePass()
    if (pass) onStartExam(pass.name, activeTrack.id, pass.difficulty)
  }

  const handleSkipExam = () => {
    if (!activeTrack) return
    const pass = validatePass()
    if (pass) onSkipExamStart(pass.name, activeTrack.id, pass.difficulty)
  }

  const handleSelectFamily = (next: TrackCategory | null) => {
    onSelectFamily(next)
    setNameError('')
    if (next && window.matchMedia('(max-width: 860px)').matches) {
      window.requestAnimationFrame(() =>
        subtracksRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      )
    }
  }

  const handlePickTrack = (trackId: TrackId) => {
    setSelectedTrack(trackId)
    if (window.matchMedia('(max-width: 860px)').matches) {
      window.requestAnimationFrame(() =>
        document.getElementById('clock-in')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      )
    }
  }

  const renderTrackCard = (track: (typeof TRACK_LIST)[number], index: number) => {
    if (!renderedFamily) return null
    const isSelected = track.id === activeTrack?.id
    const guide = TRACK_GUIDES[track.id]
    return (
      <button
        key={track.id}
        type="button"
        aria-pressed={isSelected}
        onClick={() => handlePickTrack(track.id)}
        className="ws-track group w-full"
        data-family={renderedFamily}
      >
        <div className="flex flex-1 flex-col p-5 pt-6 sm:p-6 sm:pt-7">
          <div className="flex min-h-7 items-center justify-between gap-3">
            <span className="igno-overline truncate">{track.company}</span>
            {isSelected ? (
              <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-[var(--charcoal)] px-3 text-[12px] font-medium text-[var(--ivory)]">
                <Check className="h-3 w-3" />
                선택됨
              </span>
            ) : (
              <span className="ws-num shrink-0 text-[16px] text-[var(--stone)]">0{index + 1}</span>
            )}
          </div>

          <h3 className="font-serif-editorial mt-2.5 text-[20px] font-bold leading-snug tracking-[-0.02em] text-[var(--charcoal)]">
            {track.title}
          </h3>
          <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--graphite)]">{guide.about}</p>

          <TrackFacts guide={guide} />

          <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-[12px] text-[var(--muted)]">
            <span className="truncate">
              {track.leadName} · {track.leadTitle}
            </span>
            <span className="shrink-0 tabular-nums">과제 {track.tasks.length}개</span>
          </div>
        </div>
      </button>
    )
  }

  return (
    <div className="igno-enter ws-shell pb-24 pt-10 md:pt-16">
      <ServerNotice serverStatus={serverStatus} />

      <section
        ref={openingRef}
        className="ws-opening grid gap-8 border-b border-[var(--border)] pb-10 lg:grid-cols-12 lg:items-end"
      >
        <div ref={stageRef} className="ws-stage" aria-hidden="true" />
        <div className="lg:col-span-8">
          <span className="igno-overline">첫 출근</span>
          <h1 className="ws-display mt-4">
            <SplitText text={'어떤 일로\n출근할까요?'} />
          </h1>
        </div>
        <p className="ws-prose lg:col-span-4">
          직무군을 누르면 세부 직무 카드가 옆으로 펼쳐져요. 원하는 직무를 고르고 바로 출근해 보세요.
        </p>
      </section>

      <section className="mt-10" aria-label="직무 선택">
        {/* Under 400px the hint only fits on one line in the fallback font, not in Noto Sans KR,
            so the swap used to drop the whole job list 22px (CLS 0.09 on an iPhone 14). Stacked
            below that width it is two lines either way — the same two lines the webfont settles on. */}
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 max-[399px]:flex-col max-[399px]:items-start">
          <span className="igno-overline">직무군 4개 · 세부 직무 13개</span>
          <span className="text-[12px] text-[var(--stone)]">
            {isOpen ? '왼쪽에서 다른 직무군을 바로 고를 수 있어요' : '직무군을 누르면 세부 직무 카드가 펼쳐져요'}
          </span>
        </div>

        <div className="ws-family-split" data-open={isOpen ? 'true' : 'false'}>
          <FamilyCategoryGrid activeFamily={family} onSelect={handleSelectFamily} controlsId="ws-subtracks" />

          <div id="ws-subtracks" ref={subtracksRef} className="ws-family-detail scroll-mt-24">
            <div className="ws-family-detail-inner">
              {renderedFamily && activeTrack && (
                <div key={renderedFamily} className="space-y-8">
                  <section className="min-w-0" aria-labelledby="track-heading">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[var(--border)] pb-4">
                      <div className="flex items-baseline gap-3">
                        <h2
                          id="track-heading"
                          data-family={renderedFamily}
                          className="ws-family-title font-serif-editorial text-[20px] font-bold tracking-[-0.02em]"
                        >
                          {familyLabel}
                        </h2>
                        <span className="text-[12px] tabular-nums text-[var(--stone)]">
                          세부 직무 {familyTracks.length}개
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onStartExperience(renderedFamily)}
                          className="igno-btn igno-btn--ghost inline-flex text-[13px] text-[var(--muted)]"
                        >
                          2분 둘러보기
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectFamily(null)}
                          className="rounded-full border border-[var(--border)] px-3 py-1 text-[12px] text-[var(--muted)] transition-colors hover:border-[var(--charcoal)] hover:text-[var(--charcoal)]"
                        >
                          닫기
                        </button>
                      </div>
                    </div>

                    <CardSlider
                      label={`${familyLabel} 세부 직무`}
                      focusIndex={familyTracks.findIndex((t) => t.id === activeTrack.id)}
                    >
                      {familyTracks.map((track, i) => renderTrackCard(track, i))}
                    </CardSlider>
                  </section>

                  {/* Account bar + horizontal temporary employee pass beneath the slider.
                      A <section>, not an <aside>: it sits inside the "직무 선택" region, and a
                      complementary landmark nested in another landmark is reported by axe
                      (landmark-complementary-is-top-level). It is also the truer element —
                      the pass and the start buttons are the job-picking flow, not an aside to it. */}
                  <section id="clock-in" className="scroll-mt-24 space-y-4" aria-labelledby="pass-heading">
                    <div className="ws-pass">
                      <div className="ws-pass-head">
                        <IgnoLockup size="sm" reverse />
                        <span id="pass-heading" className="text-[12px] font-medium tracking-normal text-[var(--ivory)]/60">
                          임시 사원증 · 출근 준비
                        </span>
                      </div>

                      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8">
                        <div className="min-w-0">
                          <div className="text-[12px] text-[var(--muted)]">{activeTrack.company}</div>
                          <div className="font-serif-editorial mt-1 text-[22px] font-bold leading-snug tracking-[-0.02em]">
                            {activeTrack.title}
                          </div>
                          {TRACK_GUIDES[activeTrack.id].example && (
                            <p className="ws-track-example mt-3 text-[13px] leading-relaxed text-[var(--graphite)]">
                              <span className="mr-1.5 font-medium text-[var(--charcoal)]">예를 들면</span>
                              {TRACK_GUIDES[activeTrack.id].example}
                            </p>
                          )}
                          <TrackBreakdown guide={TRACK_GUIDES[activeTrack.id]} leadName={activeTrack.leadName} />
                        </div>

                        <div className="flex flex-col justify-between border-t border-[var(--border)] pt-5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
                          <div>
                            <form onSubmit={handleSubmit} noValidate>
                              <label htmlFor="candidate-name" className="ws-label block text-[12px] text-[var(--muted)]">
                                사원증 이름
                              </label>
                              <input
                                ref={nameInputRef}
                                id="candidate-name"
                                type="text"
                                value={candidateName}
                                onChange={(e) => {
                                  setCandidateName(e.target.value)
                                  if (nameError) setNameError('')
                                }}
                                placeholder="이름 입력 (예: 김서아)"
                                maxLength={24}
                                autoComplete="name"
                                aria-invalid={Boolean(nameError)}
                                aria-describedby={nameError ? 'candidate-name-error' : undefined}
                                className={`font-serif-editorial mt-2 w-full rounded-none border-0 border-b-2 bg-transparent px-0 pb-3 pt-1 text-[26px] font-bold leading-none tracking-[-0.03em] text-[var(--charcoal)] placeholder:font-normal placeholder:text-[var(--stone)]/60 transition-colors focus:outline-none sm:text-[28px] ${
                                  nameError
                                    ? 'border-[var(--revise)] focus:border-[var(--revise)]'
                                    : 'border-[var(--border)] hover:border-[var(--graphite)] focus:border-[var(--charcoal)]'
                                }`}
                              />
                              {nameError && (
                                <p id="candidate-name-error" className="mt-2 text-[12px] text-[var(--revise)]">
                                  {nameError}
                                </p>
                              )}
                            </form>

                            <div className="mt-6">
                              <DifficultyChoice
                                value={difficulty}
                                error={difficultyError}
                                onChange={(mode) => {
                                  setDifficulty(mode)
                                  setDifficultyError('')
                                }}
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => handleSubmit()}
                              className="igno-btn igno-btn--primary mt-6 w-full"
                            >
                              <span>입사시험 보기</span>
                              <ArrowRight className="h-4 w-4" />
                            </button>
                            <div className="mt-3 text-center">
                              <button
                                type="button"
                                onClick={handleSkipExam}
                                disabled={isStarting}
                                aria-busy={isStarting}
                                className="igno-btn igno-btn--ghost inline-flex text-[13px] text-[var(--muted)]"
                              >
                                {isStarting ? '출근 기록을 만드는 중…' : '시험 없이 LV.1로 바로 출근'}
                              </button>
                            </div>
                          </div>

                          {isAuthAvailable && (
                            <div className="mt-6 border-t border-[var(--border)] pt-4">
                              {account ? (
                                <div className="flex items-center justify-between gap-3">
                                  <div className="min-w-0">
                                    <span className="igno-overline inline-flex items-center gap-1.5">
                                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--pass)]" aria-hidden="true" />
                                      계정
                                    </span>
                                    <div className="mt-1 truncate text-[13px] text-[var(--charcoal)]">
                                      {account.user.email}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={onRequestSignOut}
                                    className="shrink-0 text-[12px] text-[var(--muted)] underline underline-offset-4 hover:text-[var(--charcoal)]"
                                  >
                                    로그아웃
                                  </button>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[12px] text-[var(--muted)]">비회원도 바로 출근 가능</span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setAccountDialog('login')}
                                      className="igno-btn igno-btn--secondary igno-btn--sm"
                                    >
                                      로그인
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setAccountDialog('signup')}
                                      className="igno-btn igno-btn--secondary igno-btn--sm"
                                    >
                                      회원가입
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {accountDialog && <AccountDialog initialTab={accountDialog} onClose={closeAccountDialog} />}
    </div>
  )
}
