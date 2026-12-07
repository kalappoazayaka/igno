import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { IgnoLockup } from '@/workstation/components/IgnoBrand'
import type { ApiMode } from '@/workstation/services/api'
import { DESIGNER_TRACKS, TRACK_LIST } from '@/workstation/data/scenarios'
import { AccountDialog } from '@/workstation/components/AccountDialog'
import { isAuthAvailable } from '@/workstation/services/auth'
import { useAccount } from '@/workstation/services/useAccount'
import type { TrackCategory, TrackId } from '@/workstation/types/simulation'

interface OnboardingViewProps {
  apiMode: ApiMode
  geminiConfigured: boolean | null
  initialTrackId?: TrackId
  onStartExam: (candidateName: string, trackId: TrackId) => void
  onSkipExamStart: (candidateName: string, trackId: TrackId) => void
  onStartExperience: (role: TrackCategory) => void
  onOpenApiKeyModal: () => void
  onRequestSignOut: () => void
}

const NAME_ERROR = '이름을 두 글자 이상 적어 주세요. 사원증과 퇴근 보고서에 그대로 들어갑니다.'

const FILTERS: Array<{ id: 'all' | TrackCategory; label: string }> = [
  { id: 'all', label: '전체' },
  { id: 'design', label: '디자인' },
  { id: 'sales', label: '영업 · 영업관리' },
]

export function OnboardingView({
  apiMode,
  geminiConfigured,
  initialTrackId,
  onStartExam,
  onSkipExamStart,
  onStartExperience,
  onOpenApiKeyModal,
  onRequestSignOut,
}: OnboardingViewProps) {
  const account = useAccount()
  const [accountDialog, setAccountDialog] = useState<'login' | 'signup' | null>(null)
  const closeAccountDialog = useCallback(() => setAccountDialog(null), [])
  const [categoryFilter, setCategoryFilter] = useState<'all' | TrackCategory>(() => {
    if (initialTrackId && DESIGNER_TRACKS[initialTrackId]?.category === 'sales') return 'sales'
    return 'all'
  })
  const [selectedTrack, setSelectedTrack] = useState<TrackId>(() =>
    initialTrackId && DESIGNER_TRACKS[initialTrackId] ? initialTrackId : 'uiux',
  )
  const [candidateName, setCandidateName] = useState('')
  const [nameError, setNameError] = useState('')
  const nameInputRef = useRef<HTMLInputElement>(null)
  const openingRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  // 3D scene only where the opening has room for it (desktop layout); loaded after first paint.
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

  useEffect(() => {
    if (initialTrackId && DESIGNER_TRACKS[initialTrackId]) {
      setSelectedTrack(initialTrackId)
      const cat = DESIGNER_TRACKS[initialTrackId].category ?? 'design'
      if (cat === 'sales') setCategoryFilter('sales')
      else setCategoryFilter((prev) => (prev === 'sales' ? 'all' : prev))
    }
  }, [initialTrackId])

  const filteredTracks = TRACK_LIST.filter((track) => {
    if (categoryFilter === 'all') return true
    return (track.category ?? 'design') === categoryFilter
  })

  const designTracks = TRACK_LIST.filter((track) => (track.category ?? 'design') === 'design')
  const salesTracks = TRACK_LIST.filter((track) => track.category === 'sales')

  const countFor = (id: 'all' | TrackCategory) =>
    id === 'all' ? TRACK_LIST.length : TRACK_LIST.filter((t) => (t.category ?? 'design') === id).length

  const handleCategoryChange = (nextCategory: 'all' | TrackCategory) => {
    setCategoryFilter(nextCategory)
    const nextList = TRACK_LIST.filter((t) =>
      nextCategory === 'all' ? true : (t.category ?? 'design') === nextCategory,
    )
    if (nextList.length > 0 && !nextList.some((t) => t.id === selectedTrack)) {
      setSelectedTrack(nextList[0].id)
    }
  }

  const activeTrack = TRACK_LIST.find((t) => t.id === selectedTrack) ?? TRACK_LIST[0]
  const trimmedName = candidateName.trim()
  const activeCategory = activeTrack.category ?? 'design'

  const validateName = (): string | null => {
    if (trimmedName.length < 2) {
      setNameError(NAME_ERROR)
      nameInputRef.current?.focus()
      return null
    }
    setNameError('')
    return trimmedName
  }

  const handleSubmit = (event?: FormEvent) => {
    event?.preventDefault()
    const name = validateName()
    if (name) onStartExam(name, selectedTrack)
  }

  const handleSkipExam = () => {
    const name = validateName()
    if (name) onSkipExamStart(name, selectedTrack)
  }

  const handlePickTrack = (trackId: TrackId) => {
    setSelectedTrack(trackId)
    // On small screens the pass sits below the list; bring it into view after a pick.
    if (window.matchMedia('(max-width: 1023px)').matches) {
      window.requestAnimationFrame(() =>
        document.getElementById('clock-in')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      )
    }
  }

  const renderTrackCard = (track: (typeof TRACK_LIST)[number]) => {
    const isSelected = track.id === selectedTrack
    const order = TRACK_LIST.findIndex((t) => t.id === track.id) + 1
    return (
      <button
        key={track.id}
        type="button"
        aria-pressed={isSelected}
        onClick={() => handlePickTrack(track.id)}
        className="ws-track group"
      >
        <div className="ws-track-media">
          <img src={track.heroImage} alt="" loading="lazy" />
          {isSelected && (
            <span className="absolute right-3 top-3 inline-flex h-7 items-center gap-1.5 rounded-full bg-[var(--charcoal)] px-3 text-[11.5px] font-medium text-[var(--ivory)]">
              <Check className="h-3 w-3" />
              선택됨
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <span className="igno-overline truncate">{track.company}</span>
            <span className="ws-num shrink-0 text-[18px] text-[var(--stone)]">0{order}</span>
          </div>
          <h3 className="font-serif-editorial mt-3 text-[21px] font-bold leading-snug tracking-[-0.02em] text-[var(--charcoal)]">
            {track.title}
          </h3>
          <p className="ws-italic mt-1 text-[14px] text-[var(--muted)]">{track.englishTitle}</p>
          <p className="mt-3 line-clamp-2 text-[13.5px] leading-relaxed text-[var(--graphite)]">
            {track.summary}
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-[12px] text-[var(--muted)]">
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
      {/* Developer-facing setup notices stay quiet and out of the main flow */}
      {geminiConfigured === false && apiMode !== 'static-byok' && (
        <p className="ws-note ws-note--pending mb-10">
          {apiMode === 'supabase' ? (
            <span>
              AI 백엔드(igno-ai)에 API 키가 아직 없습니다. 과제는 그대로 진행되지만 팀장 피드백은 Supabase Edge Function
              Secrets에 <code className="text-[12px]">GEMINI_API_KEY</code> 또는{' '}
              <code className="text-[12px]">ANTHROPIC_API_KEY</code>를 넣은 뒤부터 받을 수 있어요.
            </span>
          ) : (
            <span>
              서버에 AI API 키가 아직 없습니다. 과제는 그대로 진행되지만 팀장 피드백은{' '}
              <code className="text-[12px]">.env</code>에 <code className="text-[12px]">GEMINI_API_KEY</code> 또는{' '}
              <code className="text-[12px]">ANTHROPIC_API_KEY</code>를 넣은 뒤부터 받을 수 있어요.
            </span>
          )}
        </p>
      )}

      {/* Opening: the glass light orb from the intro page stands between the title and the note */}
      <section
        ref={openingRef}
        className="ws-opening grid gap-8 border-b border-[var(--border)] pb-12 lg:grid-cols-12 lg:items-end"
      >
        <div ref={stageRef} className="ws-stage" aria-hidden="true" />
        <div className="lg:col-span-8">
          <span className="igno-overline">첫 출근</span>
          <h1 className="ws-display mt-4">
            오늘, 어느 회사로
            <br />
            출근할까요?
          </h1>
        </div>
        <div className="lg:col-span-4">
          <p className="ws-prose">
            다섯 곳의 팀이 신입 한 명을 기다리고 있습니다. 직무를 고르고 이름을 적으면, 짧은 입사시험을 거쳐 아침 9시에 첫
            업무 메일이 도착합니다.
          </p>
          <p className="mt-4 text-[13px] text-[var(--muted)]">
            직무가 아직 낯설다면{' '}
            <button
              type="button"
              onClick={() => onStartExperience(activeCategory)}
              className="igno-btn igno-btn--ghost inline-flex text-[13px]"
            >
              이름 없이 2분만 둘러보기
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </p>
        </div>
      </section>

      <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Track list */}
        <section className="min-w-0 lg:col-span-8" aria-labelledby="track-heading">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h2 id="track-heading" className="flex items-baseline gap-3">
              <span className="font-serif-editorial text-[20px] font-bold tracking-[-0.02em]">어떤 일을 해볼까요</span>
            </h2>

            <div className="ws-filter" role="tablist" aria-label="직군으로 좁히기">
              {FILTERS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={categoryFilter === tab.id}
                  onClick={() => handleCategoryChange(tab.id)}
                >
                  {tab.label}
                  <span className="ml-1.5 tabular-nums opacity-60">{countFor(tab.id)}</span>
                </button>
              ))}
            </div>
          </div>

          {categoryFilter === 'all' ? (
            <div>
              <div>
                <div className="mb-4 flex items-baseline justify-between gap-2">
                  <h3 className="igno-overline">디자인</h3>
                  <span className="text-[12px] tabular-nums text-[var(--stone)]">세부 직군 {designTracks.length}</span>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  {designTracks.map(renderTrackCard)}
                </div>
              </div>

              <div className="mt-10 border-t border-[var(--border)] pt-8">
                <div className="mb-4 flex items-baseline justify-between gap-2">
                  <h3 className="igno-overline">영업 · 영업관리</h3>
                  <span className="text-[12px] tabular-nums text-[var(--stone)]">세부 직군 {salesTracks.length}</span>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  {salesTracks.map(renderTrackCard)}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {filteredTracks.map(renderTrackCard)}
            </div>
          )}
        </section>

        {/* Account card + temporary employee pass */}
        <aside id="clock-in" className="scroll-mt-24 lg:col-span-4" aria-labelledby="pass-heading">
          <h2 id="pass-heading" className="mb-6 flex items-baseline gap-3">
            <span className="font-serif-editorial text-[20px] font-bold tracking-[-0.02em]">출근 준비</span>
          </h2>

          <div className="space-y-4 lg:sticky lg:top-24">
            {isAuthAvailable && (
              <section
                aria-label="계정"
                className="rounded-[var(--radius-card)] border border-[var(--border)] px-5 py-4 sm:px-6"
              >
                {account ? (
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <span className="igno-overline inline-flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--pass)]" aria-hidden="true" />
                        계정
                      </span>
                      <div className="mt-1.5 truncate text-[13px] text-[var(--charcoal)]">{account.user.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={onRequestSignOut}
                      className="shrink-0 text-[12.5px] text-[var(--muted)] underline underline-offset-4 hover:text-[var(--charcoal)]"
                    >
                      로그아웃
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                    <div className="min-w-0">
                      <span className="igno-overline">계정</span>
                      <p className="mt-1.5 text-[12.5px] leading-snug text-[var(--muted)]">
                        가입하지 않아도 바로 출근할 수 있어요.
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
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
              </section>
            )}

            <div className="ws-pass">
              <div className="ws-pass-head">
                <IgnoLockup size="sm" reverse />
                <span className="text-[12px] font-medium tracking-normal text-[var(--ivory)]/60">Temporary pass</span>
              </div>

              <div className="p-5 sm:p-6">
                <div className="text-[12px] text-[var(--muted)]">{activeTrack.company}</div>
                <div className="font-serif-editorial mt-1 text-[19px] font-bold leading-snug tracking-[-0.02em]">
                  {activeTrack.title}
                </div>

                <form onSubmit={handleSubmit} noValidate className="mt-5">
                  <label htmlFor="candidate-name" className="ws-label block text-[11.5px] text-[var(--muted)]">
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
                    aria-describedby={nameError ? 'candidate-name-error' : 'candidate-name-hint'}
                    className={`font-serif-editorial mt-2 w-full rounded-none border-0 border-b-2 bg-transparent px-0 pb-3 pt-1 text-[28px] font-bold leading-none tracking-[-0.03em] text-[var(--charcoal)] placeholder:font-normal placeholder:text-[var(--stone)]/60 transition-colors focus:outline-none sm:text-[30px] ${
                      nameError
                        ? 'border-[var(--revise)] focus:border-[var(--revise)]'
                        : 'border-[var(--border)] hover:border-[var(--graphite)] focus:border-[var(--charcoal)]'
                    }`}
                  />
                  {nameError ? (
                    <p id="candidate-name-error" className="mt-2 text-[12px] text-[var(--revise)]">
                      {nameError}
                    </p>
                  ) : (
                    <p id="candidate-name-hint" className="ws-caption mt-2">
                      사원증과 퇴근 보고서에 들어갈 이름이에요.
                    </p>
                  )}
                </form>

                <>
                  <ol className="mt-6 space-y-2.5 border-t border-[var(--border)] pt-5 text-[13px] text-[var(--graphite)]">
                    <li className="flex items-baseline gap-3">
                      <span className="ws-num w-5 shrink-0 text-[15px] text-[var(--charcoal)]">i</span>
                      <span>입사시험 5문항, 2분이면 끝나요</span>
                    </li>
                    <li className="flex items-baseline gap-3">
                      <span className="ws-num w-5 shrink-0 text-[15px] text-[var(--charcoal)]">ii</span>
                      <span>점수에 맞춰 LV.1–4 직급을 받아요</span>
                    </li>
                    <li className="flex items-baseline gap-3">
                      <span className="ws-num w-5 shrink-0 text-[15px] text-[var(--charcoal)]">iii</span>
                      <span>
                        {activeTrack.leadName} 님이 맡긴 과제 {activeTrack.tasks.length}개를 18시까지 처리해요
                      </span>
                    </li>
                  </ol>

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
                      className="igno-btn igno-btn--ghost inline-flex text-[12.5px] text-[var(--muted)]"
                    >
                      시험 없이 LV.1로 바로 출근
                    </button>
                  </div>
                </>
              </div>

              {apiMode === 'static-byok' && geminiConfigured === false && (
                <button
                  type="button"
                  onClick={onOpenApiKeyModal}
                  className="flex w-full items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--sand)] px-5 py-3.5 text-left text-[12.5px] text-[var(--graphite)] transition-colors hover:text-[var(--charcoal)] sm:px-6"
                >
                  <span className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--pending)]" aria-hidden="true" />
                    팀장 피드백을 받으려면 AI 키가 필요해요
                  </span>
                  <span className="shrink-0 font-medium text-[var(--charcoal)] underline underline-offset-4">연결</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>

      {accountDialog && <AccountDialog initialTab={accountDialog} onClose={closeAccountDialog} />}
    </div>
  )
}
