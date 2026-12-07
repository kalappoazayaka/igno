import { Switch } from '@/components/liquid-glass/controls/Switch'
import { setTheme, useTheme } from '@/theme'

/**
 * The one dark-mode switch every IGNO view shows (intro top bar, guidebook, workstation).
 * It is the Liquid Glass kit's Switch: flipping it changes the theme at once, everywhere.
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
    <span className={compact ? 'igno-theme-toggle max-sm:[&_label>span:first-child]:sr-only' : 'igno-theme-toggle'}>
      <Switch
        label={label}
        labelSide="left"
        size={size}
        color="#c9873a"
        checked={dark}
        onChange={(on) => setTheme(on ? 'dark' : 'light')}
      />
    </span>
  )
}
