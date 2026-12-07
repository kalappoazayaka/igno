import { Switch } from '@/components/liquid-glass/controls/Switch'
import { setTheme, useTheme } from '@/theme'

/**
 * The one dark-mode switch every IGNO view shows (intro top bar, guidebook, workstation).
 * It is the Liquid Glass kit's Switch: flipping it changes the theme at once, everywhere.
 * `compact` hides the word on phones; it stays the switch's accessible name.
 *
 * The switch is drawn the same way in both themes (always the kit's light glass): off is the
 * kit's grey track, on fills the track with the amber of the morning key light, so the state
 * reads at a glance on either page.
 */
const ON = '#c9873a'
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
    <span className={compact ? 'igno-theme-toggle max-sm:[&_label>span:first-child]:sr-only' : 'igno-theme-toggle'}>
      <Switch
        label={label}
        labelSide="left"
        size={size}
        theme="light"
        color={ON}
        checked={dark}
        onChange={(on) => setTheme(on ? 'dark' : 'light')}
      />
    </span>
  )
}
