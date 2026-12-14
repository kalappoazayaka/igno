import type { TrackCategory } from '@/workstation/types/simulation'

const fallbackDataUrlCache = new Map<TrackCategory, string>()

/**
 * Generates an editorial minimalist architectural light-and-shadow CanvasTexture
 * matching the mood of the curated Unsplash gallery photos. Used while remote
 * images stream in or if external hosts are unavailable offline.
 */
export function createEditorialFallbackCanvas(
  familyId: TrackCategory,
  width = 1200,
  height = 840,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  // Base cool architectural stone / daylight backdrop
  const baseGrad = ctx.createLinearGradient(0, 0, width, height)
  if (familyId === 'design') {
    baseGrad.addColorStop(0, '#eae9e4')
    baseGrad.addColorStop(0.55, '#dcdad3')
    baseGrad.addColorStop(1, '#c9c7bf')
  } else if (familyId === 'sales') {
    baseGrad.addColorStop(0, '#dfe4e8')
    baseGrad.addColorStop(0.5, '#cbd3da')
    baseGrad.addColorStop(1, '#a9b4be')
  } else if (familyId === 'admin') {
    baseGrad.addColorStop(0, '#e3e5e8')
    baseGrad.addColorStop(0.55, '#cfd3da')
    baseGrad.addColorStop(1, '#b6bcc6')
  } else {
    baseGrad.addColorStop(0, '#ececef')
    baseGrad.addColorStop(0.5, '#dcdde2')
    baseGrad.addColorStop(1, '#c3c5cd')
  }
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, width, height)

  ctx.save()

  if (familyId === 'design') {
    // Minimalist sunlit studio planes and warm skylight beam
    ctx.fillStyle = 'rgba(255, 255, 252, 0.55)'
    ctx.beginPath()
    ctx.moveTo(width * 0.12, 0)
    ctx.lineTo(width * 0.58, 0)
    ctx.lineTo(width * 0.78, height)
    ctx.lineTo(width * 0.28, height)
    ctx.closePath()
    ctx.fill()

    // Architectural concrete divider column + soft shadow
    ctx.fillStyle = 'rgba(28, 28, 30, 0.14)'
    ctx.fillRect(width * 0.62, height * 0.08, width * 0.26, height * 0.84)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)'
    ctx.fillRect(width * 0.62, height * 0.08, 2, height * 0.84)

    // Framed sunlit floor perspective
    ctx.strokeStyle = 'rgba(28, 28, 30, 0.16)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(width * 0.14, height * 0.16, width * 0.4, height * 0.64)
  } else if (familyId === 'sales') {
    // Monolith glass skyscraper upward diagonal grid
    ctx.translate(width * 0.5, height * 0.52)
    ctx.rotate(-0.32)
    const cols = 7
    const rows = 9
    const cellW = width * 0.16
    const cellH = height * 0.14
    for (let r = -rows; r <= rows; r++) {
      for (let c = -cols; c <= cols; c++) {
        const shade = ((r * 7 + c * 11) & 3) * 0.035 + 0.04
        ctx.fillStyle = `rgba(34, 48, 62, ${shade})`
        ctx.fillRect(c * cellW, r * cellH, cellW - 3, cellH - 3)
      }
    }
    // Crisp glass sky highlight band
    const beam = ctx.createLinearGradient(-width * 0.5, -height * 0.5, width * 0.5, height * 0.5)
    beam.addColorStop(0, 'rgba(255, 255, 255, 0.36)')
    beam.addColorStop(0.45, 'rgba(255, 255, 255, 0.04)')
    beam.addColorStop(1, 'rgba(20, 28, 36, 0.28)')
    ctx.fillStyle = beam
    ctx.fillRect(-width, -height, width * 2, height * 2)
  } else if (familyId === 'admin') {
    // Modern glass-walled architectural corridor bays
    const bays = [0.08, 0.32, 0.56, 0.78]
    bays.forEach((xPct, idx) => {
      const bayW = width * 0.18
      ctx.fillStyle = `rgba(255, 255, 255, ${0.34 - idx * 0.05})`
      ctx.fillRect(width * xPct, height * 0.12, bayW, height * 0.76)
      ctx.strokeStyle = 'rgba(29, 29, 31, 0.18)'
      ctx.lineWidth = 2
      ctx.strokeRect(width * xPct, height * 0.12, bayW, height * 0.76)
    })
    // Horizontal horizon datum shadow
    const horizon = ctx.createLinearGradient(0, height * 0.65, 0, height)
    horizon.addColorStop(0, 'rgba(29, 29, 31, 0.06)')
    horizon.addColorStop(1, 'rgba(29, 29, 31, 0.24)')
    ctx.fillStyle = horizon
    ctx.fillRect(0, height * 0.65, width, height * 0.35)
  } else {
    // Sculptural white geometric facade with crisp directional shadows
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
    ctx.beginPath()
    ctx.moveTo(width * 0.08, height * 0.88)
    ctx.lineTo(width * 0.44, height * 0.1)
    ctx.lineTo(width * 0.92, height * 0.22)
    ctx.lineTo(width * 0.92, height * 0.88)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = 'rgba(24, 24, 28, 0.2)'
    ctx.beginPath()
    ctx.moveTo(width * 0.44, height * 0.1)
    ctx.lineTo(width * 0.66, height * 0.88)
    ctx.lineTo(width * 0.08, height * 0.88)
    ctx.closePath()
    ctx.fill()

    // Crisp architectural shadow slash
    ctx.fillStyle = 'rgba(24, 24, 28, 0.12)'
    ctx.beginPath()
    ctx.moveTo(width * 0.44, height * 0.1)
    ctx.lineTo(width * 0.92, height * 0.22)
    ctx.lineTo(width * 0.56, height * 0.58)
    ctx.closePath()
    ctx.fill()
  }

  ctx.restore()

  // Subtle photographic grain across surface
  ctx.fillStyle = 'rgba(29, 29, 31, 0.025)'
  for (let y = 0; y < height; y += 4) {
    if ((y / 4) % 2 === 0) {
      ctx.fillRect(0, y, width, 1)
    }
  }

  return canvas
}

export function getFallbackDataUrl(familyId: TrackCategory): string {
  const cached = fallbackDataUrlCache.get(familyId)
  if (cached) return cached
  const canvas = createEditorialFallbackCanvas(familyId, 960, 672)
  const url = canvas.toDataURL('image/jpeg', 0.86)
  fallbackDataUrlCache.set(familyId, url)
  return url
}
