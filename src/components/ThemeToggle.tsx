import { Switch } from '@/components/liquid-glass/controls/Switch'
import { setTheme, useTheme } from '@/theme'

/**
 * The one dark-mode switch every IGNO view shows (intro top bar, guidebook, workstation).
 * It is the Liquid Glass kit's Switch: flipping it changes the theme at once, everywhere.
 * `compact` hides the word on phones; it stays the switch's accessible name.
 *
 * The switch looks the same in both themes: always the kit's light glass, and the track keeps
 * one neutral grey whether it is on or off (dark mode is on, so a coloured "on" track would
 * make the control change colour with the page). Only the knob's side tells the state.
 */
const TRACK = '#c6c5c9' // the kit's light-theme track (glass/tokens.ts)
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
        color={TRACK}
        checked={dark}
        onChange={(on) => setTheme(on ? 'dark' : 'light')}
      />
    </span>
  )
}
