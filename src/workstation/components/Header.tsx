import { useCallback, useEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { LogoMark } from '@/components/brand'
import ThemeToggle from '@/components/ThemeToggle'
import { DESIGNER_TRACKS } from '@/workstation/data/scenarios'
import type { ApiMode, AiProvider } from '@/workstation/services/api'
import type { AuthSession } from '@/workstation/services/auth'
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
  embedded?: boolean
  account?: AuthSession | null
  onRequestSignOut?: () => void
}

interface JourneyItem {
  num: string
  label: string
  sub: string
  target: AppView | 'ignium'
  activeViews: AppView[]
}

const JOURNEY: JourneyItem[] = [
  { num: '01', label: '지원 · 직무 선택', sub: '트랙 고르기 및 체험', target: 'onboarding', activeViews: ['onboarding', 'experience'] },
  { num: '02', label: '입사 테스트', sub: '기초 역량 5문항', target: 'exam', activeViews: ['exam'] },
  { num: '03', label: '모의 출근실', sub: '실무 과제 4단계', target: 'workspace', activeViews: ['workspace', 'logs'] },
  { num: '04', label: 'IGNIUM 인증', sub: '수료 인증서 발급', target: 'ignium', activeViews: ['ignium'] },
]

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
  account,
  onRequestSignOut,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuBtnRef = useRef<HTMLButtonElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const prevOpenRef = useRef(false)

  const closeMenu = useCallback(() => {
    setMenuOpen(false)
  }, [])

  useEffect(() => {
    if (menuOpen) {
      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      closeBtnRef.current?.focus({ preventScroll: true })
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          setMenuOpen(false)
        }
      }
      document.addEventListener('keydown', onKeyDown)
      prevOpenRef.current = true
      return () => {
        document.body.style.overflow = prevOverflow
        document.removeEventListener('keydown', onKeyDown)
      }
    }

    if (prevOpenRef.current) {
      prevOpenRef.current = false
      menuBtnRef.current?.focus({ preventScroll: true })
    }
  }, [menuOpen])

  const floatingCta = (() => {
    if (!session) {
      return { label: '메인으로 →', onClick: onExitToIntro }
    }
    if (allTasksPassed && view !== 'ignium') {
      return { label: 'IGNIUM 인증 →', onClick: onOpenIgnium }
    }
    if (view === 'logs' || view === 'ignium' || view === 'exam') {
      return { label: '출근실 →', onClick: () => onNavigate('workspace') }
    }
    return { label: '기록 보기 →', onClick: () => onNavigate('logs') }
  })()

  const aiLabel =
    apiMode === 'static-byok'
      ? hasBrowserKey
        ? `AI 키 · ${aiProvider === 'claude' ? 'Claude' : 'Gemini'} 연결됨`
        : 'AI 키 연결'
      : 'AI 설정'

  const newTabHref =
    typeof window !== 'undefined'
      ? `${window.location.pathname}?workstation${session?.trackId ? `&track=${encodeURIComponent(session.trackId)}` : ''}`
      : '?workstation'

  return (
    <>
      <header className="ws-topbar no-print">
        {/* Always in view once a day has started, next to the menu */}
        {session && (
          <button
            type="button"
            className="ws-topbar-reset"
            onClick={onReset}
            title="지금 세션을 지우고 직무 선택부터 다시 시작합니다"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>처음부터 다시</span>
          </button>
        )}
        <button
          ref={menuBtnRef}
          type="button"
          className="ws-topbar-menu"
          aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'}
          aria-expanded={menuOpen}
          aria-controls="ws-menu-overlay"
          onClick={() => setMenuOpen(true)}
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
      </header>

      <div className="ws-floating-dock no-print" role="region" aria-label="화면 설정 및 빠른 이동">
        <div className="ws-floating-theme-pill">
          <ThemeToggle label="다크" compact />
        </div>
        <button type="button" className="ws-floating-cta" onClick={floatingCta.onClick}>
          {floatingCta.label}
        </button>
      </div>

      <div
        id="ws-menu-overlay"
        className={menuOpen ? 'ws-menu-overlay is-dark open no-print' : 'ws-menu-overlay is-dark no-print'}
        role="dialog"
        aria-modal="true"
        aria-label="IGNO 워크스테이션 메뉴"
        aria-hidden={!menuOpen}
      >
        <div className="ws-menu-top">
          <div className="ws-menu-brand">
            <LogoMark className="ws-menu-mark" />
            <span>IGNO Workstation</span>
          </div>
          <button ref={closeBtnRef} type="button" className="ws-menu-close" onClick={closeMenu}>
            닫기
          </button>
        </div>

        <nav className="ws-menu-links" aria-label="근무 단계 이동">
          {JOURNEY.map((step) => {
            const enabled =
              step.target === 'onboarding' ||
              (step.target === 'ignium' ? Boolean(session && allTasksPassed) : Boolean(session))
            const isActive = step.activeViews.includes(view)

            return (
              <button
                key={step.num}
                type="button"
                disabled={!enabled}
                className={isActive ? 'ws-menu-link is-active' : 'ws-menu-link'}
                onClick={() => {
                  closeMenu()
                  if (step.target === 'ignium') {
                    onOpenIgnium()
                  } else {
                    onNavigate(step.target)
                  }
                }}
              >
                <span className="ws-menu-link-num">{step.num}</span>
                <span className="ws-menu-link-title">{step.label}</span>
                <span className="ws-menu-link-sub">{step.sub}</span>
              </button>
            )
          })}

          {session && (
            <button
              type="button"
              className={view === 'logs' ? 'ws-menu-link is-active' : 'ws-menu-link'}
              onClick={() => {
                closeMenu()
                onNavigate('logs')
              }}
            >
              <span className="ws-menu-link-num">LOG</span>
              <span className="ws-menu-link-title">과정 기록</span>
              <span className="ws-menu-link-sub">제출·피드백 이력</span>
            </button>
          )}
        </nav>

        <div className="ws-menu-bottom">
          <div className="ws-menu-meta">
            {session ? (
              <span>
                {session.candidateName} · {DESIGNER_TRACKS[session.trackId]?.title ?? session.trackId}
              </span>
            ) : (
              <span>IGNO Real-World Simulation</span>
            )}
            {account?.user.email && <span>{account.user.email}</span>}
          </div>

          <div className="ws-menu-actions">
            <button
              type="button"
              className="ws-menu-action"
              onClick={() => {
                closeMenu()
                onOpenApiKeyModal()
              }}
            >
              {aiLabel}
            </button>

            {account && onRequestSignOut && (
              <button
                type="button"
                className="ws-menu-action"
                onClick={() => {
                  closeMenu()
                  onRequestSignOut()
                }}
              >
                로그아웃
              </button>
            )}

            {session && (
              <button
                type="button"
                className="ws-menu-action"
                onClick={() => {
                  closeMenu()
                  onReset()
                }}
              >
                처음부터 다시
              </button>
            )}

            {embedded && (
              <a
                href={newTabHref}
                target="_blank"
                rel="noopener noreferrer"
                className="ws-menu-action"
                onClick={closeMenu}
              >
                새 탭 ↗
              </a>
            )}

            <button
              type="button"
              className="ws-menu-action ws-menu-action--primary"
              onClick={() => {
                closeMenu()
                onExitToIntro()
              }}
            >
              메인으로 →
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
