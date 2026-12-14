import { ArrowLeft } from 'lucide-react'
import type { JobFamilyItem } from '../data/families'
import type { StagePhase } from '../webgl/StageEngine'
import MorphThemeButton from './MorphThemeButton'

interface DockProps {
  families: JobFamilyItem[]
  activeIndex: number
  phase: StagePhase
  onSelectFamily: (index: number) => void
  onOpenFamily: (index: number) => void
  onBack: () => void
}

/**
 * Floating bottom frosted-glass dock holding:
 * - Family navigation tabs (or "이전" reassembly button when in detail view)
 * - Morphing dark-mode icon button
 * - Primary "출근하기" workstation CTA
 */
export default function Dock({
  families,
  activeIndex,
  phase,
  onSelectFamily,
  onOpenFamily,
  onBack,
}: DockProps) {
  const isDetailMode = phase === 'detail' || phase === 'entering'
  const activeFamily = families[activeIndex] ?? families[0]

  return (
    <aside className="igno-dock" aria-label="메인 컨트롤 독">
      <div className="dock-nav-slot">
        {isDetailMode ? (
          <button
            type="button"
            className="dock-back-btn"
            onClick={onBack}
            aria-label="이전 메인 화면으로 돌아가기"
          >
            <ArrowLeft className="dock-back-icon" size={15} strokeWidth={2} aria-hidden="true" />
            <span>이전</span>
            <span className="dock-back-sep" aria-hidden="true">·</span>
            <span className="dock-back-code">{activeFamily.shortTitle}</span>
          </button>
        ) : (
          <nav className="dock-tabs" aria-label="직군 섹션 전환">
            {families.map((family, idx) => {
              const isActive = idx === activeIndex
              return (
                <button
                  key={family.id}
                  type="button"
                  data-family={family.id}
                  aria-current={isActive ? 'true' : undefined}
                  className={`dock-tab${isActive ? ' is-active' : ''}`}
                  onClick={() => (isActive ? onOpenFamily(idx) : onSelectFamily(idx))}
                >
                  <span className="dock-tab-dot" aria-hidden="true" />
                  <span>{family.shortTitle}</span>
                </button>
              )
            })}
          </nav>
        )}
      </div>

      <span className="dock-divider" aria-hidden="true" />

      <div className="dock-actions">
        <MorphThemeButton />
        <a href="#workstation" className="dock-cta">
          출근하기
        </a>
      </div>
    </aside>
  )
}
