import { ArrowUpRight, Home, KeyRound, RotateCcw } from 'lucide-react'
import { IgnoLockup } from '@/workstation/components/IgnoBrand'
import { getLevelProfile } from '@/workstation/data/entranceExam'
import type { AiProvider, ApiMode } from '@/workstation/services/api'
import type { AppView, SimulationSession } from '@/workstation/types/simulation'
import { formatVirtualTime } from '@/workstation/utils/image'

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
  const navItems: Array<{ id: AppView; label: string }> = session
    ? [
        { id: 'workspace', label: '워크스페이스' },
        { id: 'logs', label: `과정 로그 (${session.logs.length})` },
      ]
    : []

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--ivory)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1520px] items-center justify-between gap-3 px-4 md:h-16 md:gap-4 md:px-10">
        {/* Zone 1: Brand Lockup & Workday Clock */}
        <div className="flex min-w-0 items-center gap-3 md:gap-4">
          <button
            type="button"
            onClick={() => onNavigate(session ? 'workspace' : 'onboarding')}
            className="flex shrink-0 items-center focus-visible:outline-offset-4"
            aria-label="IGNO 워크스페이스 홈으로 이동"
          >
            <IgnoLockup size="sm" />
          </button>

          {session && (
            <div className="hidden items-center gap-2.5 border-l border-[var(--border)] pl-4 text-xs text-[var(--muted)] lg:flex">
              <span className="tabular-nums font-medium text-[var(--charcoal)]">
                {formatVirtualTime(session.virtualMinutesFromNine)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{TRACK_SHORT_LABELS[session.trackId] ?? '실무 트랙'}</span>
              <span aria-hidden="true">·</span>
              <span>{session.candidateName}</span>
              {session.gamification && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums border border-[var(--charcoal)] bg-[var(--sand)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--charcoal)]">
                    {getLevelProfile(session.gamification.currentLevel).code}{' '}
                    {getLevelProfile(session.gamification.currentLevel).title} · {session.gamification.xp} XP
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Zone 2: Desktop Single-Row Text Tabs */}
        {session ? (
          <nav className="hidden items-center gap-6 md:flex" aria-label="주요 화면 이동">
            {navItems.map((item) => {
              const active = view === item.id || (view === 'ignium' && item.id === 'logs')
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative whitespace-nowrap py-5 text-[13.5px] font-medium transition-colors ${
                    active ? 'text-[var(--charcoal)]' : 'text-[var(--muted)] hover:text-[var(--charcoal)]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[var(--charcoal)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              )
            })}
          </nav>
        ) : (
          <div className="hidden text-[12px] tracking-[0.14em] text-[var(--muted)] md:block">
            직무 실무 모의근무
          </div>
        )}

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

      {/* Mobile Navigation Sub-Bar (<md, only when clocked in) */}
      {session && (
        <div className="border-t border-[var(--border)] bg-[var(--ivory)] md:hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--sand)]/70 px-4 py-1.5 text-[11.5px] text-[var(--muted)]">
            <div className="flex items-center gap-2">
              <span className="tabular-nums font-semibold text-[var(--charcoal)]">
                {formatVirtualTime(session.virtualMinutesFromNine)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{TRACK_SHORT_LABELS[session.trackId] ?? '실무 트랙'}</span>
            </div>
            <span className="truncate font-medium text-[var(--charcoal)]">{session.candidateName} 사원</span>
          </div>
          <nav className="grid grid-cols-2" aria-label="모바일 화면 이동">
            {navItems.map((item) => {
              const active = view === item.id || (view === 'ignium' && item.id === 'logs')
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-2.5 text-center text-[12.5px] font-medium transition-colors ${
                    active ? 'text-[var(--charcoal)]' : 'text-[var(--muted)]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--charcoal)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              )
            })}
          </nav>
        </div>
      )}
    </header>
  )
}
