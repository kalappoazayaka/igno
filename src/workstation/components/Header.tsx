import { ArrowRight, ArrowUpRight, LogOut, RotateCcw } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'
import { IgnoLockup } from '@/workstation/components/IgnoBrand'
import type { AiProvider, ApiMode } from '@/workstation/services/api'
import type { AuthSession } from '@/workstation/services/auth'
import type { AppView, SimulationSession } from '@/workstation/types/simulation'
import { GlassBtn } from '@/workstation/components/GlassBtn'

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
  /** Inline preview on the intro page: the intro button opens the full-screen view instead */
  embedded?: boolean
  account?: AuthSession | null
  onRequestSignOut?: () => void
}

/**
 * Header: brand on the left, the day's four stages in the middle (so the
 * candidate always knows where they are), and one action on the right.
 */
const JOURNEY = [
  { no: '01', label: '직무 고르기' },
  { no: '02', label: '입사시험' },
  { no: '03', label: '실무 과제' },
  { no: '04', label: '퇴근 보고' },
] as const

function getJourneyIndex(view: AppView, hasSession: boolean): number {
  if (view === 'exam') return 1
  if (view === 'ignium') return 3
  if (hasSession && (view === 'workspace' || view === 'logs')) return 2
  return 0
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
  embedded = false,
  account = null,
  onRequestSignOut,
}: HeaderProps) {
  const isExperience = view === 'experience'
  const current = getJourneyIndex(view, Boolean(session))

  return (
    <header className="ws-header no-print sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--ivory)]/92 backdrop-blur-md">
      <div className="ws-shell flex h-16 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate(session ? 'workspace' : 'onboarding')}
            className="flex shrink-0 items-center focus-visible:outline-offset-4"
            aria-label={session ? '진행 중인 업무로 돌아가기' : '직무 선택으로 돌아가기'}
          >
            <IgnoLockup size="sm" />
          </button>
          {session && (
            <span className="hidden min-w-0 truncate border-l border-[var(--border)] pl-4 text-[12.5px] text-[var(--muted)] xl:inline">
              {session.candidateName} 사원
            </span>
          )}
        </div>

        {isExperience ? (
          <span className="ws-caption hidden md:inline">
            <span className="ws-italic text-[15px] text-[var(--charcoal)]">Preview</span> · 이름 없이 둘러보는 2분 체험
          </span>
        ) : (
          <nav aria-label="오늘의 진행 단계" className="hidden md:block">
            <ol className="ws-journey">
              {JOURNEY.map((step, idx) => (
                <li key={step.no} className="flex items-center gap-1.5">
                  {idx > 0 && <span className="ws-journey-sep" data-done={idx <= current} aria-hidden="true" />}
                  <span
                    className="ws-journey-step"
                    data-state={idx < current ? 'done' : idx === current ? 'current' : 'todo'}
                    aria-current={idx === current ? 'step' : undefined}
                  >
                    <span className="ws-num">{step.no}</span>
                    <span className={idx === current ? '' : 'hidden lg:inline'}>{step.label}</span>
                  </span>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-3">
          {account && onRequestSignOut && (
            <button
              type="button"
              onClick={onRequestSignOut}
              className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--muted)] transition-colors hover:text-[var(--charcoal)]"
              title={`${account.user.email} 로그아웃`}
              aria-label={`${account.user.email} 계정 로그아웃`}
            >
              <span className="hidden lg:inline">로그아웃</span>
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
          {apiMode === 'static-byok' && (
            <button
              type="button"
              onClick={onOpenApiKeyModal}
              className="inline-flex items-center gap-2 text-[12.5px] text-[var(--muted)] transition-colors hover:text-[var(--charcoal)]"
              title="AI 팀장 피드백에 쓰는 Gemini / Claude API 키"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${hasBrowserKey ? 'bg-[var(--pass)]' : 'bg-[var(--pending)]'}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">
                {hasBrowserKey ? `${aiProvider === 'claude' ? 'Claude' : 'Gemini'} 연결됨` : 'AI 키 연결'}
              </span>
              <span className="sm:hidden">AI 키</span>
            </button>
          )}

          <ThemeToggle label="다크" compact />

          {session && view !== 'onboarding' && view !== 'exam' && view !== 'experience' ? (
            allTasksPassed ? (
              <GlassBtn
                type="button"
                onClick={onOpenIgnium}
                className="igno-btn igno-btn--primary igno-btn--sm whitespace-nowrap"
              >
                <span>퇴근 보고서</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </GlassBtn>
            ) : (
              <GlassBtn
                type="button"
                onClick={onReset}
                className="igno-btn igno-btn--secondary igno-btn--sm whitespace-nowrap"
                title="지금 세션을 지우고 직무 선택부터 다시 시작합니다"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">처음부터</span>
              </GlassBtn>
            )
          ) : (
            <GlassBtn
              type="button"
              onClick={onExitToIntro}
              className="igno-btn igno-btn--secondary igno-btn--sm whitespace-nowrap"
            >
              <span>{embedded ? '크게 보기' : 'IGNO 소개'}</span>
              {embedded ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
            </GlassBtn>
          )}
        </div>
      </div>

      {/* Mobile: one-line position readout */}
      {!isExperience && (
        <div className="ws-shell flex items-center justify-between border-t border-[var(--border)] py-2 text-[12px] md:hidden">
          <span className="inline-flex items-baseline gap-2 text-[var(--charcoal)]">
            <span className="ws-num text-[15px]">{JOURNEY[current].no}</span>
            <span className="font-medium">{JOURNEY[current].label}</span>
          </span>
          <span className="tabular-nums text-[var(--stone)]">
            {current + 1} / {JOURNEY.length}
          </span>
        </div>
      )}
    </header>
  )
}
