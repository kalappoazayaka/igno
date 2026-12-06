import { useId } from 'react'

/**
 * Exact IGNO Staircase-Portal Symbol SVG Geometry
 * Extracted verbatim from IGNO Design System Vol. 01
 * ViewBox: 8 22 244 216 · Portal ring r=70.5, core r=57.8 · 3 isometric risers
 */
export function IgnoSymbol({
  className = 'h-6 w-auto',
  showGrid = false,
  height,
}: {
  className?: string
  showGrid?: boolean
  height?: string | number
}) {
  const uid = useId().replace(/:/g, '')
  const maskId = `igno-portal-mask-${uid}`
  const clipId = `igno-stair-clip-${uid}`

  const silhouette =
    'M12.5 196L45.5 186V158.5L78.5 148.5V121L111.5 111V83.5L191.5 59.3V185.4L105.5 211.5L72.5 221.5Z'

  return (
    <svg
      viewBox={showGrid ? '0 0 260 260' : '8 22 244 216'}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={height ? { height } : undefined}
      aria-hidden="true"
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="-20" y="-20" width="300" height="300">
          <rect x="-20" y="-20" width="300" height="300" fill="#ffffff" />
          <path d={silhouette} fill="#000000" stroke="#ffffff" strokeWidth="1.2" strokeMiterlimit="10" />
        </mask>
        <clipPath id={clipId}>
          <path d={silhouette} />
        </clipPath>
      </defs>

      {showGrid && (
        <g stroke="currentColor" strokeWidth="0.5" opacity="0.12">
          {Array.from({ length: 14 }, (_, i) => i * 20).map((pos) => (
            <g key={pos}>
              <line x1={pos} y1="0" x2={pos} y2="260" />
              <line x1="0" y1={pos} x2="260" y2={pos} />
            </g>
          ))}
          <line x1="4" y1="217.7" x2="150" y2="51.8" strokeDasharray="4 4" opacity="0.7" />
          <line x1="191.5" y1="16" x2="191.5" y2="244" strokeDasharray="4 4" opacity="0.7" />
        </g>
      )}

      <g transform="translate(0 12)">
        {/* Portal ring + core masked cleanly by staircase silhouette */}
        <g mask={`url(#${maskId})`}>
          <circle cx="178" cy="84.3" r="70.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <circle cx="178" cy="84.3" r="57.8" fill="currentColor" />
        </g>

        {/* Isometric risers, inner step linework, and clipped outer contour */}
        <g clipPath={`url(#${clipId})`}>
          <polygon points="45.5,186 45.5,158.5 105.5,184 105.5,211.5" fill="currentColor" />
          <polygon points="78.5,148.5 78.5,121 138.5,146.5 138.5,174" fill="currentColor" />
          <polygon points="111.5,111 111.5,83.5 171.5,109 171.5,136.5" fill="currentColor" />

          <path
            d="M45.5 186L105.5 211.5M45.5 158.5L105.5 184M78.5 148.5L138.5 174M78.5 121L138.5 146.5M111.5 111L171.5 136.5M111.5 83.5L171.5 109M105.5 211.5V184L138.5 174V146.5L171.5 136.5V109L191.5 102.9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="miter"
            strokeMiterlimit="10"
          />

          <path
            d={silhouette}
            fill="none"
            stroke="currentColor"
            strokeWidth="4.8"
            strokeLinejoin="miter"
            strokeMiterlimit="10"
          />
        </g>
      </g>
    </svg>
  )
}

export function IgnoLockup({
  reverse = false,
  size = 'md',
}: {
  reverse?: boolean
  size?: 'sm' | 'md' | 'lg'
}) {
  const fontSize = size === 'sm' ? '18px' : size === 'lg' ? '32px' : '22px'
  const symbolHeight = size === 'sm' ? '15px' : size === 'lg' ? '26px' : '18px'

  return (
    <span
      className={`igno-lockup ${reverse ? 'igno-lockup--reverse' : ''}`}
      style={{ fontSize }}
      aria-label="IGNO"
    >
      <span className="igno-lockup-mark">
        <IgnoSymbol className="w-auto" height={symbolHeight} />
      </span>
      <span className="igno-lockup-word">IGNO</span>
    </span>
  )
}

export function StatusChip({
  status,
  label,
  dark = false,
}: {
  status: 'PASS' | 'PENDING' | 'REVISE' | 'NEUTRAL'
  label: string
  dark?: boolean
}) {
  const variant =
    status === 'PASS'
      ? dark
        ? 'igno-chip--pass-dark'
        : 'igno-chip--pass'
      : status === 'PENDING'
        ? dark
          ? 'igno-chip--pending-dark'
          : 'igno-chip--pending'
        : status === 'REVISE'
          ? dark
            ? 'igno-chip--revise-dark'
            : 'igno-chip--revise'
          : 'igno-chip--neutral'

  return (
    <span className={`igno-chip ${variant}`}>
      {status !== 'NEUTRAL' && <span className="igno-chip-dot" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  )
}

export interface StairStepItem {
  code: string
  label: string
  state: 'done' | 'current' | 'revise' | 'todo'
}

/**
 * IGNO Signature Rising Stair Progress (.stairs)
 */
export function StairProgress({ steps, compact = false }: { steps: StairStepItem[]; compact?: boolean }) {
  const baseH = compact ? 16 : 24
  const stepInc = compact ? 11 : 18

  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((step, index) => {
        const height = baseH + index * stepInc
        const barClass =
          step.state === 'done'
            ? 'igno-stair-done'
            : step.state === 'revise'
              ? 'igno-stair-revise'
              : step.state === 'current'
                ? 'igno-stair-current'
                : 'igno-stair-todo'

        return (
          <div key={step.code} className="flex flex-col justify-end gap-1.5">
            <div className="flex items-end" style={{ height: `${baseH + (steps.length - 1) * stepInc}px` }}>
              <div
                className={`w-full transition-colors duration-300 ${barClass}`}
                style={{ height: `${height}px` }}
                title={`${step.code} ${step.label}`}
              />
            </div>
            <div className="border-t border-[var(--border)] pt-1">
              <div className="tabular-nums text-[9.5px] font-medium tracking-[0.12em] text-[var(--muted)]">
                {step.code}
              </div>
              <div
                className={`truncate text-[10.5px] ${
                  step.state === 'todo' ? 'text-[var(--stone)]' : 'font-medium text-[var(--charcoal)]'
                }`}
              >
                {step.label}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
