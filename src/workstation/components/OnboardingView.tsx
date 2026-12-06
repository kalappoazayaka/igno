import { useEffect, useState, type FormEvent } from 'react'
import { AlertTriangle, ArrowRight, Check, KeyRound } from 'lucide-react'
import type { ApiMode } from '@/workstation/services/api'
import { DESIGNER_TRACKS, TRACK_LIST } from '@/workstation/data/scenarios'
import type { TrackCategory, TrackId } from '@/workstation/types/simulation'

interface OnboardingViewProps {
  apiMode: ApiMode
  geminiConfigured: boolean | null
  initialTrackId?: TrackId
  onStartExam: (candidateName: string, trackId: TrackId) => void
  onSkipExamStart: (candidateName: string, trackId: TrackId) => void
  onStartExperience: (role: TrackCategory) => void
  onOpenApiKeyModal: () => void
}

export function OnboardingView({
  apiMode,
  geminiConfigured,
  initialTrackId,
  onStartExam,
  onSkipExamStart,
  onStartExperience,
  onOpenApiKeyModal,
}: OnboardingViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | TrackCategory>(() => {
    if (initialTrackId && DESIGNER_TRACKS[initialTrackId]?.category === 'sales') return 'sales'
    return 'all'
  })
  const [selectedTrack, setSelectedTrack] = useState<TrackId>(() =>
    initialTrackId && DESIGNER_TRACKS[initialTrackId] ? initialTrackId : 'uiux',
  )
  const [candidateName, setCandidateName] = useState('')
  const [nameError, setNameError] = useState('')

  useEffect(() => {
    if (initialTrackId && DESIGNER_TRACKS[initialTrackId]) {
      setSelectedTrack(initialTrackId)
      const cat = DESIGNER_TRACKS[initialTrackId].category ?? 'design'
      if (cat === 'sales') setCategoryFilter('sales')
    }
  }, [initialTrackId])

  const filteredTracks = TRACK_LIST.filter((track) => {
    if (categoryFilter === 'all') return true
    return (track.category ?? 'design') === categoryFilter
  })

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

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = candidateName.trim()
    if (trimmed.length < 2) {
      setNameError('사원증과 IGNIUM 인증서에 표기될 성함을 2자 이상 입력해 주세요.')
      return
    }
    setNameError('')
    onStartExam(trimmed, selectedTrack)
  }

  const handleSkipExam = () => {
    const trimmed = candidateName.trim()
    if (trimmed.length < 2) {
      setNameError('사원증과 IGNIUM 인증서에 표기될 성함을 2자 이상 입력해 주세요.')
      return
    }
    setNameError('')
    onSkipExamStart(trimmed, selectedTrack)
  }

  return (
    <div className="igno-enter mx-auto w-full max-w-[1600px] px-4 pb-20 pt-6 md:px-8 md:pb-24 md:pt-10 lg:px-10">
      {/* Server / Static BYOK AI API status notice if unconfigured */}
      {geminiConfigured === false && apiMode === 'static-byok' && (
        <div className="mt-0 mb-6 flex flex-col justify-between gap-3 border border-[var(--pending-border)] bg-[var(--pending-bg)] px-4 py-3.5 text-sm text-[var(--charcoal)] sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pending)]" />
            <div>
              <p className="font-medium text-[var(--pending)]">
                정적 호스팅(GitHub Pages) 모드 — Gemini 또는 Claude API 키를 연결해 주세요
              </p>
              <p className="mt-0.5 text-[13px] text-[var(--graphite)]">
                입력한 키는 현재 브라우저에만 저장되며, AI 팀장 리뷰·실시간 질문·IGNIUM 총평에 바로 사용됩니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenApiKeyModal}
            className="igno-btn igno-btn--secondary igno-btn--sm shrink-0 bg-[var(--ivory)]"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>API 키 설정</span>
          </button>
        </div>
      )}

      {geminiConfigured === false && apiMode === 'supabase' && (
        <div className="mb-6 flex items-start gap-3 border border-[var(--pending-border)] bg-[var(--pending-bg)] px-4 py-3.5 text-sm text-[var(--charcoal)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pending)]" />
          <div>
            <p className="font-medium text-[var(--pending)]">
              Supabase AI 백엔드(igno-ai)에 API 키 시크릿이 아직 등록되지 않았습니다.
            </p>
            <p className="mt-0.5 text-[13px] text-[var(--graphite)]">
              출근 및 워크스페이스 체험은 즉시 가능하지만, AI 팀장 리뷰·질의·IGNIUM 총평 생성을 사용하려면 Supabase
              Edge Function Secrets에{' '}
              <code className="bg-[var(--ivory)] px-1.5 py-0.5 text-xs">GEMINI_API_KEY</code> 또는{' '}
              <code className="bg-[var(--ivory)] px-1.5 py-0.5 text-xs">ANTHROPIC_API_KEY</code>를 등록해 주세요.
            </p>
          </div>
        </div>
      )}

      {geminiConfigured === false && apiMode === 'server' && (
        <div className="mb-6 flex items-start gap-3 border border-[var(--pending-border)] bg-[var(--pending-bg)] px-4 py-3.5 text-sm text-[var(--charcoal)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pending)]" />
          <div>
            <p className="font-medium text-[var(--pending)]">
              서버 환경변수 AI API 키가 아직 설정되지 않았습니다.
            </p>
            <p className="mt-0.5 text-[13px] text-[var(--graphite)]">
              출근 및 워크스페이스 체험은 즉시 가능하지만, AI 팀장 리뷰·질의·IGNIUM 총평 생성을 사용하려면{' '}
              <code className="bg-[var(--ivory)] px-1.5 py-0.5 text-xs">IGNO_final_ver/.env</code> 파일에{' '}
              <code className="bg-[var(--ivory)] px-1.5 py-0.5 text-xs">GEMINI_API_KEY</code> 또는{' '}
              <code className="bg-[var(--ivory)] px-1.5 py-0.5 text-xs">ANTHROPIC_API_KEY</code>를 설정해 주세요.
            </p>
          </div>
        </div>
      )}

      {/* Compact 2-Minute Role Experience Banner */}
      <div className="mb-7 flex flex-col justify-between gap-3 border border-[var(--charcoal)] bg-[var(--sand)]/65 px-5 py-4 lg:flex-row lg:items-center">
        <div>
          <div className="text-[11px] font-semibold text-[var(--muted)]">가볍게 직군 체험하기 · 이름 입력 없음</div>
          <p className="mt-0.5 text-[13.5px] text-[var(--charcoal)]">
            <strong className="font-semibold">직무가 아직 낯선가요?</strong> · 어려운 데이터나 전문 용어 없이, 2분 만에 하루 업무를 가볍게 체험해 보세요.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onStartExperience('design')}
            className="igno-btn igno-btn--secondary igno-btn--sm bg-[var(--ivory)] whitespace-nowrap"
          >
            <span>디자인 2분 체험</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onStartExperience('sales')}
            className="igno-btn igno-btn--secondary igno-btn--sm bg-[var(--ivory)] whitespace-nowrap"
          >
            <span>영업 · 영업관리 2분 체험</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Mock-Work Setup Form */}
      <form onSubmit={handleSubmit} className="grid gap-10 lg:grid-cols-12">
        {/* Left 8 Cols: Track Selection */}
        <div className="lg:col-span-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-3">
            <div>
              <span className="igno-overline">STEP 01 · SELECT TRACK</span>
              <h1 className="igno-heading mt-1">직무 트랙 선택</h1>
            </div>

            {/* Category Filter Tabs (All / Design / Sales) */}
            <div className="flex flex-wrap border border-[var(--charcoal)] bg-[var(--ivory)]" role="tablist" aria-label="직무군 필터">
              {[
                { id: 'all' as const, label: `전체 (${TRACK_LIST.length})` },
                { id: 'design' as const, label: '디자인 (2)' },
                { id: 'sales' as const, label: '영업 · 영업관리 (2)' },
              ].map((tab, idx) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={categoryFilter === tab.id}
                  onClick={() => handleCategoryChange(tab.id)}
                  className={`px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    idx > 0 ? 'border-l border-[var(--charcoal)]' : ''
                  } ${
                    categoryFilter === tab.id
                      ? 'bg-[var(--charcoal)] text-[var(--ivory)]'
                      : 'text-[var(--charcoal)] hover:bg-[var(--sand)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredTracks.map((track) => {
              const isSelected = track.id === selectedTrack
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => setSelectedTrack(track.id)}
                  className={`group flex flex-col text-left transition-all duration-200 ${
                    isSelected
                      ? 'border-2 border-[var(--charcoal)] bg-[var(--sand)]'
                      : 'border border-[var(--border)] bg-[var(--ivory)] hover:border-[var(--graphite)]'
                  }`}
                >
                  <div className="relative h-36 w-full overflow-hidden border-b border-[var(--border)] bg-[var(--stone-surface)]">
                    <img
                      src={track.heroImage}
                      alt={track.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#141414]/80 via-[#141414]/30 to-transparent px-3.5 py-2.5 text-[11px] text-[var(--ivory)]">
                      <span className="font-semibold">{track.company}</span>
                      <span className="opacity-80">{track.leadName} 팀장</span>
                    </div>
                    {isSelected && (
                      <div className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center bg-[var(--charcoal)] text-[var(--ivory)]">
                        <Check className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="font-serif-editorial text-[20px] font-bold leading-snug text-[var(--charcoal)]">
                      {track.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[var(--graphite)]">
                      {track.summary}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Right 4 Cols: Focused Clock-In Card */}
        <div className="lg:col-span-4">
          <div className="border border-[var(--charcoal)] bg-[var(--ivory)] p-5 sm:p-6 lg:sticky lg:top-24">
            <div className="border-b border-[var(--border)] pb-3.5">
              <div className="text-[11px] font-semibold text-[var(--muted)]">{activeTrack.company}</div>
              <h2 className="font-serif-editorial mt-0.5 text-[21px] font-bold text-[var(--charcoal)]">
                {activeTrack.title}
              </h2>
            </div>

            <div className="mt-5">
              <label htmlFor="candidate-name" className="block text-[12.5px] font-semibold text-[var(--charcoal)]">
                지원자 성함 <span className="text-[var(--revise)]">*</span>
              </label>
              <input
                id="candidate-name"
                type="text"
                value={candidateName}
                onChange={(e) => {
                  setCandidateName(e.target.value)
                  if (nameError) setNameError('')
                }}
                placeholder="예: 김서아"
                maxLength={24}
                className={`igno-input mt-2 ${nameError ? 'igno-input--error' : ''}`}
              />
              {nameError && <p className="mt-1.5 text-[12px] text-[var(--revise)]">{nameError}</p>}
            </div>

            <p className="mt-4 bg-[var(--sand)]/65 px-3.5 py-2.5 text-[12px] leading-relaxed text-[var(--graphite)]">
              5문항 직무 입사시험(약 2분) 결과에 따라 <strong className="text-[var(--charcoal)]">LV.1~4 직급</strong>이 배정되며, 총 4단계 실무 과제를 진행합니다.
            </p>

            <button type="submit" className="igno-btn igno-btn--primary mt-5 w-full">
              <span>입사시험 시작하기</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleSkipExam}
              className="mt-2.5 w-full py-1.5 text-center text-[12px] text-[var(--muted)] underline underline-offset-4 hover:text-[var(--charcoal)]"
            >
              시험 건너뛰기 · LV.1 바로 출근
            </button>

            <div className="mt-4 border-t border-[var(--border)] pt-3.5">
              <button
                type="button"
                onClick={() => onStartExperience(activeTrack.category ?? 'design')}
                className="w-full border border-[var(--border)] bg-[var(--sand)]/55 px-3 py-2 text-center text-[12px] font-medium text-[var(--charcoal)] transition-colors hover:border-[var(--charcoal)]"
              >
                이름 없이 · {activeTrack.category === 'sales' ? '영업 · 영업관리' : '디자인'} 2분 가볍게 체험하기
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
