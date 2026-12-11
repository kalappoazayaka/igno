import { useId } from 'react'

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
