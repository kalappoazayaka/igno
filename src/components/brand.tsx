import { useId } from 'react'
import type { CSSProperties } from 'react'

// Supplied IGNO geometry (260 × 260 grid), split into silhouette, faces and edges.
const STAIR_OUTLINE =
  'M12.5 196L45.5 186V158.5L78.5 148.5V121L111.5 111V83.5L191.5 59.3V185.4L105.5 211.5L72.5 221.5Z'
const RISERS = [
  '45.5,186 45.5,158.5 105.5,184 105.5,211.5',
  '78.5,148.5 78.5,121 138.5,146.5 138.5,174',
  '111.5,111 111.5,83.5 171.5,109 171.5,136.5',
]
const TREAD_EDGES =
  'M45.5 186L105.5 211.5M45.5 158.5L105.5 184M78.5 148.5L138.5 174M78.5 121L138.5 146.5M111.5 111L171.5 136.5M111.5 83.5L171.5 109'
const WALL_PROFILE = 'M105.5 211.5V184L138.5 174V146.5L171.5 136.5V109L191.5 102.9'

/**
 * IGNO symbol. Every staircase line is clipped inside the silhouette and the
 * portal is trimmed by the same silhouette, so no stroke overshoots a corner.
 * Colours follow `currentColor`.
 */
export function MarkArtwork() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const clipId = `igno-stair-${uid}`
  const maskId = `igno-portal-${uid}`

  return (
    <g transform="translate(0 12)">
      <defs>
        <clipPath id={clipId}>
          <path d={STAIR_OUTLINE} />
        </clipPath>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="-20" y="-20" width="300" height="300">
          <rect x="-20" y="-20" width="300" height="300" fill="#fff" />
          {/* Hide the portal behind the stairs; the thin white edge tucks it under the outline. */}
          <path d={STAIR_OUTLINE} fill="#000" stroke="#fff" strokeWidth="1.2" strokeMiterlimit={10} />
        </mask>
      </defs>

      <g mask={`url(#${maskId})`}>
        <circle cx="178" cy="84.3" r="70.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <circle cx="178" cy="84.3" r="57.8" fill="currentColor" />
      </g>

      <g clipPath={`url(#${clipId})`}>
        {RISERS.map((points) => (
          <polygon key={points} points={points} fill="currentColor" />
        ))}
        <path
          d={`${TREAD_EDGES}${WALL_PROFILE}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="miter"
          strokeMiterlimit={10}
        />
        {/* Double width, clipped to the silhouette = a 2.4 inside-aligned outline with sharp corners. */}
        <path
          d={STAIR_OUTLINE}
          fill="none"
          stroke="currentColor"
          strokeWidth="4.8"
          strokeLinejoin="miter"
          strokeMiterlimit={10}
        />
      </g>
    </g>
  )
}

export function LogoMark({ className = '', title }: { className?: string; title?: string }) {
  return (
    <svg
      className={className}
      viewBox="8 22 244 216"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <MarkArtwork />
    </svg>
  )
}

type LockupProps = {
  size?: number | string
  reverse?: boolean
  className?: string
  style?: CSSProperties
}

/** Two-cell lockup: symbol and wordmark sit on inverted grounds. */
export function Lockup({ size = 80, reverse = false, className = '', style }: LockupProps) {
  const classes = ['lockup', reverse ? 'lockup--reverse' : '', className].filter(Boolean).join(' ')
  return (
    <div className={classes} style={{ fontSize: size, ...style }} role="img" aria-label="IGNO logo">
      <span className="lockup-mark">
        <LogoMark />
      </span>
      <span className="lockup-word">IGNO</span>
    </div>
  )
}

export function AppIcon({ dark = false, className = '' }: { dark?: boolean; className?: string }) {
  const ground = dark ? '#141414' : '#FDFBF7'
  const ink = dark ? '#FDFBF7' : '#141414'
  return (
    <svg
      className={className}
      viewBox="0 0 512 512"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={dark ? 'IGNO dark app icon' : 'IGNO app icon'}
    >
      <rect
        x="16"
        y="16"
        width="480"
        height="480"
        rx="112"
        fill={ground}
        stroke={dark ? '#3A3936' : '#D8D5CE'}
        strokeWidth="3"
      />
      <rect x="28" y="28" width="456" height="456" rx="101" fill="none" stroke={ink} strokeWidth="1" opacity=".12" />
      <g transform="translate(40 40) scale(1.66)" color={ink}>
        <MarkArtwork />
      </g>
    </svg>
  )
}

/** Symbol drawn over its construction geometry. */
export function ConstructionMark({ className = '' }: { className?: string }) {
  const gridLines = Array.from({ length: 12 }, (_, i) => 20 + i * 20)
  return (
    <svg
      className={className}
      viewBox="0 0 260 260"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="IGNO symbol construction"
    >
      <g stroke="#141414" strokeWidth=".4" opacity=".08">
        {gridLines.map((v) => (
          <g key={v}>
            <line x1={v} y1="0" x2={v} y2="260" />
            <line x1="0" y1={v} x2="260" y2={v} />
          </g>
        ))}
      </g>
      <g color="#141414">
        <MarkArtwork />
      </g>
      <g fill="none" stroke="#8D8A84" strokeWidth=".7" strokeDasharray="3 3">
        <circle cx="178" cy="96.3" r="70.5" />
        <circle cx="178" cy="96.3" r="57.8" />
        <line x1="4" y1="217.7" x2="150" y2="51.8" />
        <line x1="191.5" y1="6" x2="191.5" y2="254" />
        <line x1="4" y1="96.3" x2="256" y2="96.3" />
      </g>
      <g stroke="#FDFBF7" strokeWidth=".9">
        <line x1="172" y1="96.3" x2="184" y2="96.3" />
        <line x1="178" y1="90.3" x2="178" y2="102.3" />
      </g>
      <g fill="#8D8A84" fontFamily="DM Sans, sans-serif" fontSize="7" letterSpacing=".4">
        <text x="216" y="22">r 70.5</text>
        <text x="6" y="91">centre axis</text>
        <text x="20" y="182">48.7°</text>
        <text x="195" y="250">x 191.5</text>
      </g>
    </svg>
  )
}
