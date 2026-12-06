import { ArrowUpRight, Home, KeyRound, RotateCcw } from 'lucide-react'
import { IgnoLockup } from '@/workstation/components/IgnoBrand'
import type { AiProvider, ApiMode } from '@/workstation/services/api'
import type { AppView, SimulationSession } from '@/workstation/types/simulation'

interface HeaderProps {
  view: AppView
  session: SimulationSession | null
  allTasksPassed: boolean
  apiMode: ApiMode
  aiProvider: AiProvider
  hasBrowserKey: boolean
  onNavigate: (view: AppView) => void
  onReset: () => void
  onOpenIgnium: () => void
  onExitToIntro: () => void
  onOpenApiKeyModal: () => void
}

/**
 * Strict 3-Zone Single-Row Architectural Header (IGNO Design System Vol. 01)
 * Left: IGNO Lockup + Live Workday Time
 * Center: Single-row text tabs (Workspace & Process Logs only — no internal guidebook)
 * Right: Single Primary Action
 */
const TRACK_SHORT_LABELS: Record<string, string> = {
  uiux: 'UI/UX 트랙',
  brand: '브랜드 트랙',
  'sales-b2b': 'B2B 영업 트랙',
  'sales-retail': '유통 영업관리 트랙',
}

export function Header({
  view,
  session,
  allTasksPassed,
  apiMode,
  aiProvider,
  hasBrowserKey,
  onNavigate,
  onReset,
  onOpenIgnium,
  onExitToIntro,
  onOpenApiKeyModal,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--ivory)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between gap-3 px-4 md:px-8 lg:px-10">
        {/* Left: IGNO Brand + Active Session One-Line Meta */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate(session ? 'workspace' : 'onboarding')}
            className="flex shrink-0 items-center focus-visible:outline-offset-4"
            aria-label="IGNO 워크스페이스 홈으로 이동"
          >
            <IgnoLockup size="sm" />
          </button>

          {session ? (
            <div className="hidden items-center gap-2 border-l border-[var(--border)] pl-3 text-xs text-[var(--muted)] sm:flex">
              <span className="truncate font-medium text-[var(--charcoal)]">
                {TRACK_SHORT_LABELS[session.trackId] ?? '실무 트랙'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{session.candidateName}</span>
            </div>
          ) : view === 'experience' ? (
            <div className="hidden items-center border-l border-[var(--border)] pl-3 text-xs sm:flex">
              <span className="border border-[var(--charcoal)] bg-[var(--sand)] px-2 py-0.5 font-semibold text-[var(--charcoal)]">
                직군 가볍게 체험
              </span>
            </div>
          ) : null}
        </div>

        {/* Zone 3: Single Primary Action (+ BYOK Key button on static Pages only) */}
        <div className="flex shrink-0 items-center gap-2">
          {apiMode === 'static-byok' && (
            <button
              type="button"
              onClick={onOpenApiKeyModal}
              className="igno-btn igno-btn--secondary igno-btn--sm whitespace-nowrap"
              title="GitHub Pages 정적 배포 환경용 Gemini / Claude API 키 설정"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  hasBrowserKey ? 'bg-[var(--pass)]' : 'bg-[var(--pending)]'
                }`}
                aria-hidden="true"
              />
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {hasBrowserKey ? (aiProvider === 'claude' ? 'Claude 연결됨' : 'Gemini 연결됨') : 'API 키 설정'}
              </span>
            </button>
          )}
          {session ? (
            allTasksPassed ? (
              <button
                type="button"
                onClick={onOpenIgnium}
                className="igno-btn igno-btn--primary igno-btn--sm whitespace-nowrap"
              >
                <span className="sm:hidden">IGNIUM 인증서</span>
                <span className="hidden sm:inline">18:00 IGNIUM 인증서</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onReset}
                className="igno-btn igno-btn--secondary igno-btn--sm whitespace-nowrap"
                title="현재 모의근무 세션을 초기화하고 트랙 선택 화면으로 돌아갑니다"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>초기화</span>
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={onExitToIntro}
              className="igno-btn igno-btn--secondary igno-btn--sm whitespace-nowrap"
            >
              <Home className="h-3.5 w-3.5" />
              <span>IGNO 소개 홈</span>
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
