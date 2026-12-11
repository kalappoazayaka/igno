import { setTheme, useTheme } from '@/theme'
import './theme-toggle.css'

/**
 * The one dark-mode switch every IGNO view shows (intro floating dock, workstation top bar).
 * Flipping it changes the theme at once, everywhere. The switch looks the same in both
 * themes: off is a frosted grey track, on fills it with the amber of the morning key light.
 * `compact` hides the word on phones; it stays the switch's accessible name.
 */
export default function ThemeToggle({
  size = 'sm',
  label = '다크 모드',
  compact = false,
}: {
  size?: 'sm' | 'md'
  label?: string
  compact?: boolean
}) {
  const dark = useTheme() === 'dark'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      className={`igno-theme-toggle igno-theme-toggle--${size}${compact ? ' igno-theme-toggle--compact' : ''}`}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      <span className="igno-theme-toggle__label">{label}</span>
      <span className="igno-theme-toggle__track" aria-hidden="true">
        <span className="igno-theme-toggle__thumb" />
      </span>
    </button>
  )
}
