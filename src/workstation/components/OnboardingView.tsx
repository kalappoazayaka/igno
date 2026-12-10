import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { IgnoLockup } from '@/workstation/components/IgnoBrand'
import { JOB_FAMILIES, ServerNotice, tracksOf } from '@/workstation/components/JobFamilyView'
import { DESIGNER_TRACKS, TRACK_LIST } from '@/workstation/data/scenarios'
import { AccountDialog } from '@/workstation/components/AccountDialog'
import { isAuthAvailable } from '@/workstation/services/auth'
import { useAccount } from '@/workstation/services/useAccount'
import type { TrackCategory, TrackId } from '@/workstation/types/simulation'

interface OnboardingViewProps {
  /** The workday server's health: null while it is being asked. */
  serverStatus: { ok: boolean; ai: boolean } | null
  /** A clock-in request is on its way: the start buttons wait for it. */
  isStarting: boolean
  /** The job family picked on the first step; only its sub-roles are offered here. */
  family: TrackCategory
  onChangeFamily: () => void
  initialTrackId?: TrackId
  onStartExam: (candidateName: string, trackId: TrackId) => void
  onSkipExamStart: (candidateName: string, trackId: TrackId) => void
  onStartExperience: (role: TrackCategory) => void
  onRequestSignOut: () => void
}

const NAME_ERROR = '이름을 두 글자 이상 적어 주세요. 사원증과 퇴근 보고서에 들어가요.'

export function OnboardingView({
  serverStatus,
  isStarting,
  family,
  onChangeFamily,
  initialTrackId,
  onStartExam,
  onSkipExamStart,
  onStartExperience,
  onRequestSignOut,
}: OnboardingViewProps) {
  const account = useAccount()
  const [accountDialog, setAccountDialog] = useState<'login' | 'signup' | null>(null)
  const closeAccountDialog = useCallback(() => setAccountDialog(null), [])
  const familyTracks = tracksOf(family)
  const familyLabel = JOB_FAMILIES.find((f) => f.id === family)?.label ?? ''
  const [selectedTrack, setSelectedTrack] = useState<TrackId>(() =>
    initialTrackId && familyTracks.some((t) => t.id === initialTrackId) ? initialTrackId : familyTracks[0].id,
  )
  const [candidateName, setCandidateName] = useState('')
  const [nameError, setNameError] = useState('')
  const nameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (initialTrackId && DESIGNER_TRACKS[initialTrackId]?.category === family) setSelectedTrack(initialTrackId)
  }, [initialTrackId, family])

  const activeTrack = familyTracks.find((t) => t.id === selectedTrack) ?? familyTracks[0]
  const trimmedName = candidateName.trim()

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
    const order = familyTracks.findIndex((t) => t.id === track.id) + 1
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
          <p className="mt-3 line-clamp-2 text-[13.5px] leading-relaxed text-[var(--graphite)]">{track.summary}</p>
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
      <ServerNotice serverStatus={serverStatus} />

      <section className="grid gap-6 border-b border-[var(--border)] pb-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <button
            type="button"
            onClick={onChangeFamily}
            className="igno-btn igno-btn--ghost inline-flex text-[12.5px] text-[var(--muted)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            직무군 다시 고르기
          </button>
          <h1 className="ws-display mt-5">
            어느 회사로
            <br />
            출근할까요?
          </h1>
        </div>
        <div className="lg:col-span-4">
          <p className="ws-prose">출근하면 아침 9시에 첫 업무 메일이 와요.</p>
          <button
            type="button"
            onClick={() => onStartExperience(family)}
            className="igno-btn igno-btn--ghost mt-3 inline-flex text-[13px]"
          >
            이름 없이 2분 둘러보기
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-10">
        <section className="min-w-0 lg:col-span-8" aria-labelledby="track-heading">
          <div className="mb-6 flex items-baseline justify-between gap-4">
            <h2 id="track-heading" className="font-serif-editorial text-[20px] font-bold tracking-[-0.02em]">
              {familyLabel}
            </h2>
            <span className="text-[12px] tabular-nums text-[var(--stone)]">세부 직무 {familyTracks.length}개</span>
          </div>
          <div className="grid gap-5 md:grid-cols-2">{familyTracks.map(renderTrackCard)}</div>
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
                      <p className="mt-1.5 text-[12.5px] leading-snug text-[var(--muted)]">비회원도 바로 출근 가능</p>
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
                    aria-describedby={nameError ? 'candidate-name-error' : undefined}
                    className={`font-serif-editorial mt-2 w-full rounded-none border-0 border-b-2 bg-transparent px-0 pb-3 pt-1 text-[28px] font-bold leading-none tracking-[-0.03em] text-[var(--charcoal)] placeholder:font-normal placeholder:text-[var(--stone)]/60 transition-colors focus:outline-none sm:text-[30px] ${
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

                <>
                  <ol className="mt-6 space-y-2.5 border-t border-[var(--border)] pt-5 text-[13px] text-[var(--graphite)]">
                    <li className="flex items-baseline gap-3">
                      <span className="ws-num w-5 shrink-0 text-[15px] text-[var(--charcoal)]">i</span>
                      <span>입사시험 5문항 (2분)</span>
                    </li>
                    <li className="flex items-baseline gap-3">
                      <span className="ws-num w-5 shrink-0 text-[15px] text-[var(--charcoal)]">ii</span>
                      <span>점수별 LV.1–4 배정</span>
                    </li>
                    <li className="flex items-baseline gap-3">
                      <span className="ws-num w-5 shrink-0 text-[15px] text-[var(--charcoal)]">iii</span>
                      <span>
                        {activeTrack.leadName} 팀장 과제 {activeTrack.tasks.length}개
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
                      disabled={isStarting}
                      aria-busy={isStarting}
                      className="igno-btn igno-btn--ghost inline-flex text-[12.5px] text-[var(--muted)]"
                    >
                      {isStarting ? '출근 기록을 만드는 중…' : '시험 없이 LV.1로 바로 출근'}
                    </button>
                  </div>
                </>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {accountDialog && <AccountDialog initialTab={accountDialog} onClose={closeAccountDialog} />}
    </div>
  )
}
