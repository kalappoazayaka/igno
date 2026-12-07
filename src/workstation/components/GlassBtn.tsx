import type { ComponentProps } from 'react'
import { GlassButton } from '@/components/liquid-glass'

type GlassBtnProps = Omit<ComponentProps<typeof GlassButton>, 'material' | 'size'>

/**
 * The workstation's buttons as Liquid Glass. It reads the IGNO button classes it replaces
 * (`igno-btn--primary`, `--secondary`, `--reverse`, `--sm`) and maps them onto the kit:
 *
 * - primary: tinted glass in charcoal (ivory in dark mode, since the tokens flip)
 * - reverse: tinted glass in ivory, for dark panels
 * - secondary: clear glass that bends the page behind it
 *
 * `igno-btn--sm` (36 px) becomes the kit's 40 px row, the others its 48 px row. Every other
 * class (width, margins) is passed on.
 */
export function GlassBtn({ className = '', ...rest }: GlassBtnProps) {
  const classes = className.split(/\s+/).filter(Boolean)
  const has = (c: string) => classes.includes(c)
  const extra = classes.filter((c) => !c.startsWith('igno-btn')).join(' ')
  const size = has('igno-btn--sm') ? 'md' : 'lg'

  if (has('igno-btn--primary')) {
    return (
      <GlassButton
        material="tinted"
        size={size}
        className={`igno-glass-btn bg-[var(--charcoal)] text-[var(--ivory)] ${extra}`}
        {...rest}
      />
    )
  }
  if (has('igno-btn--reverse')) {
    return (
      <GlassButton
        material="tinted"
        size={size}
        className={`igno-glass-btn bg-[var(--ivory)] text-[var(--charcoal)] ${extra}`}
        {...rest}
      />
    )
  }
  return <GlassButton size={size} className={`igno-glass-btn ${extra}`} {...rest} />
}

export default GlassBtn
