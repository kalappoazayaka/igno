import { useId } from 'react'
import { setTheme, useTheme } from '@/theme'

/**
 * Icon-morphing theme button inside the floating dock (no toggle switch track).
 * Smoothly morphs a radiant sun into a tilted crescent moon via SVG mask & beam retraction.
 */
export default function MorphThemeButton() {
  const isDark = useTheme() === 'dark'
  const maskId = useId().replace(/[^a-zA-Z0-9_-]/g, '')

  return (
    <button
      type="button"
      className={`dock-theme-btn${isDark ? ' is-dark' : ''}`}
      aria-pressed={isDark}
      aria-label={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
      title={isDark ? '라이트 모드' : '다크 모드'}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      <svg
        className="morph-theme-svg"
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
            <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
            <circle className="morph-mask-cut" cx="16.5" cy="7.5" r="6.2" fill="#000000" />
          </mask>
        </defs>

        <g mask={`url(#${maskId})`}>
          <circle
            className="morph-core"
            cx="12"
            cy="12"
            r="4.8"
            fill="currentColor"
          />
        </g>

        <g className="morph-rays" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <line x1="12" y1="2.2" x2="12" y2="4.2" />
          <line x1="12" y1="19.8" x2="12" y2="21.8" />
          <line x1="2.2" y1="12" x2="4.2" y2="12" />
          <line x1="19.8" y1="12" x2="21.8" y2="12" />
          <line x1="5.07" y1="5.07" x2="6.49" y2="6.49" />
          <line x1="17.51" y1="17.51" x2="18.93" y2="18.93" />
          <line x1="5.07" y1="18.93" x2="6.49" y2="17.51" />
          <line x1="17.51" y1="6.49" x2="18.93" y2="5.07" />
        </g>
      </svg>
    </button>
  )
}
