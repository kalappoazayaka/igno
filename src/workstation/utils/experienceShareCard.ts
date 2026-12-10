import type { ExperienceRoleId, ExperienceStyleGuide } from '@/workstation/data/experienceMode'

export interface ExperienceShareMoment {
  timeLabel: string
  sceneTitle: string
  choiceTitle: string
  styleTag: string
  takeaway: string
}

export interface ExperienceShareCardData {
  roleId: ExperienceRoleId
  roleLabel: string
  headline: string
  description: string
  tagGuides: ExperienceStyleGuide[]
  moments: ExperienceShareMoment[]
  dateLabel?: string
  siteLabel?: string
}

const CARD_WIDTH = 1080
const MIN_HEIGHT = 1350
const PAD_X = 72
const CONTENT_W = CARD_WIDTH - PAD_X * 2

const FONT_SERIF = '"Noto Serif KR", "Newsreader", Georgia, serif'
const FONT_SANS = '"Noto Sans KR", "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif'
const FONT_LOCKUP = '"Newsreader", Georgia, serif'

const PALETTE = {
  ivory: '#FDFBF7',
  charcoal: '#141414',
  sand: '#F3EFE7',
  border: '#D8D5CE',
  line: 'rgba(20, 20, 20, 0.12)',
  muted: '#5C5A55',
  graphite: '#3A3936',
  pass: '#2F5D46',
  passBg: 'rgba(47, 93, 70, 0.09)',
  passBorder: 'rgba(47, 93, 70, 0.42)',
}

const STAIR_SILHOUETTE =
  'M12.5 196L45.5 186V158.5L78.5 148.5V121L111.5 111V83.5L191.5 59.3V185.4L105.5 211.5L72.5 221.5Z'
const STAIR_EDGES =
  'M45.5 186L105.5 211.5M45.5 158.5L105.5 184M78.5 148.5L138.5 174M78.5 121L138.5 146.5M111.5 111L171.5 136.5M111.5 83.5L171.5 109M105.5 211.5V184L138.5 174V146.5L171.5 136.5V109L191.5 102.9'

function formatCardDate(date = new Date()): string {
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

function buildFileName(roleId: ExperienceRoleId, date = new Date()): string {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `igno-2min-${roleId}-${yyyy}${mm}${dd}.png`
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  const paragraphs = text.split('\n')

  for (const para of paragraphs) {
    const trimmed = para.trim()
    if (!trimmed) {
      lines.push('')
      continue
    }

    const words = trimmed.split(/\s+/)
    let current = ''

    const pushCurrent = () => {
      if (current) {
        lines.push(current)
        current = ''
      }
    }

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate
        continue
      }

      if (ctx.measureText(word).width <= maxWidth) {
        pushCurrent()
        current = word
        continue
      }

      // Token wider than maxWidth: wrap cleanly by character
      for (const ch of word) {
        const next = current + ch
        if (ctx.measureText(next).width <= maxWidth || !current) {
          current = next
        } else {
          lines.push(current)
          current = ch
        }
      }
    }

    pushCurrent()
  }

  return lines.length > 0 ? lines : ['']
}

function drawIgnoLockup(ctx: CanvasRenderingContext2D, x: number, y: number, blockHeight = 46) {
  const markW = Math.round(blockHeight * 1.08)
  const wordFont = `italic 400 ${Math.round(blockHeight * 0.62)}px ${FONT_LOCKUP}`
  ctx.save()
  ctx.font = wordFont
  const wordMeasure = ctx.measureText('IGNO').width
  const wordPadX = Math.round(blockHeight * 0.34)
  const wordW = Math.ceil(wordMeasure + wordPadX * 1.8)

  // Left block: charcoal mark box
  ctx.fillStyle = PALETTE.charcoal
  ctx.fillRect(x, y, markW, blockHeight)
  ctx.strokeStyle = PALETTE.charcoal
  ctx.lineWidth = 1.5
  ctx.strokeRect(x, y, markW, blockHeight)

  // Draw exact IGNO Staircase-Portal Symbol inside left block
  const iconH = blockHeight * 0.6
  const iconW = iconH * (244 / 216)
  const iconX = x + (markW - iconW) / 2
  const iconY = y + (blockHeight - iconH) / 2
  const scale = iconH / 216

  ctx.save()
  ctx.translate(iconX, iconY)
  ctx.scale(scale, scale)
  ctx.translate(-8, -22 + 12)

  // Portal ring and core
  ctx.strokeStyle = PALETTE.ivory
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.arc(178, 84.3, 70.5, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = PALETTE.ivory
  ctx.beginPath()
  ctx.arc(178, 84.3, 57.8, 0, Math.PI * 2)
  ctx.fill()

  // Mask portal cleanly under the staircase silhouette
  const silPath = new Path2D(STAIR_SILHOUETTE)
  ctx.fillStyle = PALETTE.charcoal
  ctx.fill(silPath)
  ctx.strokeStyle = PALETTE.charcoal
  ctx.lineWidth = 1.6
  ctx.stroke(silPath)

  // Clipped staircase risers, step edges, and outer outline
  ctx.save()
  ctx.clip(silPath)
  ctx.fillStyle = PALETTE.ivory
  for (const pts of [
    [
      [45.5, 186],
      [45.5, 158.5],
      [105.5, 184],
      [105.5, 211.5],
    ],
    [
      [78.5, 148.5],
      [78.5, 121],
      [138.5, 146.5],
      [138.5, 174],
    ],
    [
      [111.5, 111],
      [111.5, 83.5],
      [171.5, 109],
      [171.5, 136.5],
    ],
  ]) {
    ctx.beginPath()
    ctx.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
    ctx.closePath()
    ctx.fill()
  }

  ctx.strokeStyle = PALETTE.ivory
  ctx.lineJoin = 'miter'
  ctx.miterLimit = 10
  ctx.lineWidth = 2.4
  ctx.stroke(new Path2D(STAIR_EDGES))
  ctx.lineWidth = 4.8
  ctx.stroke(silPath)
  ctx.restore()
  ctx.restore()

  // Right block: ivory word box
  const wordBoxX = x + markW
  ctx.fillStyle = PALETTE.ivory
  ctx.fillRect(wordBoxX, y, wordW, blockHeight)
  ctx.strokeStyle = PALETTE.charcoal
  ctx.lineWidth = 1.5
  ctx.strokeRect(wordBoxX, y, wordW, blockHeight)

  ctx.fillStyle = PALETTE.charcoal
  ctx.font = wordFont
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.fillText('IGNO', wordBoxX + wordW / 2, y + blockHeight / 2 + 2)
  ctx.restore()
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  options: {
    bg: string
    border: string
    color: string
    dotColor?: string
    font?: string
    height?: number
    padX?: number
    draw: boolean
  },
): number {
  const height = options.height ?? 36
  const padX = options.padX ?? 16
  const font = options.font ?? `600 17px ${FONT_SANS}`
  ctx.save()
  ctx.font = font
  const textW = ctx.measureText(label).width
  const dotSpace = options.dotColor ? 16 : 0
  const width = Math.ceil(padX * 2 + dotSpace + textW)

  if (options.draw) {
    drawRoundedRect(ctx, x, y, width, height, height / 2)
    ctx.fillStyle = options.bg
    ctx.fill()
    ctx.strokeStyle = options.border
    ctx.lineWidth = 1.5
    ctx.stroke()

    let textX = x + padX
    if (options.dotColor) {
      ctx.fillStyle = options.dotColor
      ctx.beginPath()
      ctx.arc(x + padX + 4, y + height / 2, 4.5, 0, Math.PI * 2)
      ctx.fill()
      textX += dotSpace
    }

    ctx.fillStyle = options.color
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.fillText(label, textX, y + height / 2 + 1)
  }

  ctx.restore()
  return width
}

function layoutAndDraw(
  ctx: CanvasRenderingContext2D,
  data: ExperienceShareCardData,
  dateLabel: string,
  draw: boolean,
  canvasHeight?: number,
): number {
  const siteLabel = data.siteLabel ?? 'IGNO · 입사 전, 미리 겪어 보는 첫 출근'
  let y = 60

  // 1. Header row: IGNO lockup + role & date
  if (draw) {
    drawIgnoLockup(ctx, PAD_X, y, 46)
    ctx.save()
    ctx.textAlign = 'right'
    ctx.textBaseline = 'top'
    ctx.fillStyle = PALETTE.charcoal
    ctx.font = `600 19px ${FONT_SANS}`
    ctx.fillText(data.roleLabel, CARD_WIDTH - PAD_X, y + 3)
    ctx.fillStyle = PALETTE.muted
    ctx.font = `500 16px ${FONT_SANS}`
    ctx.fillText(`체험 기록 · ${dateLabel}`, CARD_WIDTH - PAD_X, y + 27)
    ctx.restore()

    ctx.strokeStyle = PALETTE.line
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(PAD_X, y + 68)
    ctx.lineTo(CARD_WIDTH - PAD_X, y + 68)
    ctx.stroke()
  }
  y += 98

  // 2. Completion chip + Headline + Description
  drawPill(ctx, PAD_X, y, `${data.roleLabel} 2분 체험 완료`, {
    bg: PALETTE.passBg,
    border: PALETTE.passBorder,
    color: PALETTE.pass,
    dotColor: PALETTE.pass,
    font: `600 17px ${FONT_SANS}`,
    height: 36,
    padX: 16,
    draw,
  })
  y += 58

  ctx.font = `700 42px ${FONT_SERIF}`
  const headlineLines = wrapText(ctx, data.headline, CONTENT_W)
  const headlineLH = 56
  if (draw) {
    ctx.save()
    ctx.fillStyle = PALETTE.charcoal
    ctx.font = `700 42px ${FONT_SERIF}`
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    headlineLines.forEach((line, i) => ctx.fillText(line, PAD_X, y + i * headlineLH))
    ctx.restore()
  }
  y += headlineLines.length * headlineLH + 16

  ctx.font = `400 22px ${FONT_SANS}`
  const descLines = wrapText(ctx, data.description, CONTENT_W)
  const descLH = 35
  if (draw) {
    ctx.save()
    ctx.fillStyle = PALETTE.graphite
    ctx.font = `400 22px ${FONT_SANS}`
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    descLines.forEach((line, i) => ctx.fillText(line, PAD_X, y + i * descLH))
    ctx.restore()
  }
  y += descLines.length * descLH + 34

  // 3. Style tags explanation panel
  const innerPad = 32
  const innerW = CONTENT_W - innerPad * 2
  const overlineStep = 32
  const pillStep = 42
  const meaningLH = 30
  const dividerStep = 24
  const guides = data.tagGuides.slice(0, 3)

  ctx.font = `400 20px ${FONT_SANS}`
  const guideLayouts = guides.map((g) => ({
    guide: g,
    meaningLines: wrapText(ctx, g.meaning, innerW),
  }))

  let tagPanelH = innerPad + overlineStep
  guideLayouts.forEach((item, idx) => {
    tagPanelH += pillStep + item.meaningLines.length * meaningLH
    if (idx < guideLayouts.length - 1) tagPanelH += dividerStep
  })
  tagPanelH += innerPad

  if (draw) {
    drawRoundedRect(ctx, PAD_X, y, CONTENT_W, tagPanelH, 20)
    ctx.fillStyle = PALETTE.sand
    ctx.fill()
    ctx.strokeStyle = PALETTE.border
    ctx.lineWidth = 1.5
    ctx.stroke()

    let ty = y + innerPad
    ctx.save()
    ctx.fillStyle = PALETTE.muted
    ctx.font = `600 17px ${FONT_SANS}`
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    ctx.fillText('내 판단 성향 해석', PAD_X + innerPad, ty)
    ctx.restore()
    ty += overlineStep

    guideLayouts.forEach((item, idx) => {
      drawPill(ctx, PAD_X + innerPad, ty, item.guide.tag, {
        bg: PALETTE.charcoal,
        border: PALETTE.charcoal,
        color: PALETTE.ivory,
        font: `600 16px ${FONT_SANS}`,
        height: 32,
        padX: 15,
        draw: true,
      })
      ty += pillStep

      ctx.save()
      ctx.fillStyle = PALETTE.graphite
      ctx.font = `400 20px ${FONT_SANS}`
      ctx.textBaseline = 'top'
      ctx.textAlign = 'left'
      item.meaningLines.forEach((line, li) => {
        ctx.fillText(line, PAD_X + innerPad, ty + li * meaningLH)
      })
      ctx.restore()
      ty += item.meaningLines.length * meaningLH

      if (idx < guideLayouts.length - 1) {
        ty += dividerStep / 2
        ctx.strokeStyle = PALETTE.line
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(PAD_X + innerPad, ty)
        ctx.lineTo(PAD_X + CONTENT_W - innerPad, ty)
        ctx.stroke()
        ty += dividerStep / 2
      }
    })
  }
  y += tagPanelH + 26

  // 4. Three moments panel
  const moments = data.moments.slice(0, 3)
  const momentLayouts = moments.map((m) => {
    ctx.font = `600 21px ${FONT_SANS}`
    const choiceLines = wrapText(ctx, `선택: ${m.choiceTitle}`, innerW)
    ctx.font = `400 18.5px ${FONT_SANS}`
    const takeawayLines = wrapText(ctx, m.takeaway, innerW)
    return { m, choiceLines, takeawayLines }
  })

  let momentPanelH = innerPad + overlineStep
  momentLayouts.forEach((item, idx) => {
    momentPanelH += 28 + item.choiceLines.length * 30 + 6 + item.takeawayLines.length * 27
    if (idx < momentLayouts.length - 1) momentPanelH += dividerStep
  })
  momentPanelH += innerPad

  if (draw) {
    drawRoundedRect(ctx, PAD_X, y, CONTENT_W, momentPanelH, 20)
    ctx.fillStyle = PALETTE.ivory
    ctx.fill()
    ctx.strokeStyle = PALETTE.border
    ctx.lineWidth = 1.5
    ctx.stroke()

    let my = y + innerPad
    ctx.save()
    ctx.fillStyle = PALETTE.muted
    ctx.font = `600 17px ${FONT_SANS}`
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    ctx.fillText('오늘 고른 3가지 순간', PAD_X + innerPad, my)
    ctx.restore()
    my += overlineStep

    momentLayouts.forEach((item, idx) => {
      ctx.save()
      ctx.textBaseline = 'top'
      ctx.fillStyle = PALETTE.muted
      ctx.font = `500 17px ${FONT_SANS}`
      ctx.textAlign = 'left'
      ctx.fillText(`${item.m.timeLabel} · ${item.m.sceneTitle}`, PAD_X + innerPad, my, innerW - 140)

      ctx.fillStyle = PALETTE.charcoal
      ctx.font = `600 17px ${FONT_SANS}`
      ctx.textAlign = 'right'
      ctx.fillText(item.m.styleTag, PAD_X + CONTENT_W - innerPad, my)
      ctx.restore()
      my += 28

      ctx.save()
      ctx.fillStyle = PALETTE.charcoal
      ctx.font = `600 21px ${FONT_SANS}`
      ctx.textBaseline = 'top'
      ctx.textAlign = 'left'
      item.choiceLines.forEach((line, li) => ctx.fillText(line, PAD_X + innerPad, my + li * 30))
      ctx.restore()
      my += item.choiceLines.length * 30 + 6

      ctx.save()
      ctx.fillStyle = PALETTE.muted
      ctx.font = `400 18.5px ${FONT_SANS}`
      ctx.textBaseline = 'top'
      ctx.textAlign = 'left'
      item.takeawayLines.forEach((line, li) => ctx.fillText(line, PAD_X + innerPad, my + li * 27))
      ctx.restore()
      my += item.takeawayLines.length * 27

      if (idx < momentLayouts.length - 1) {
        my += dividerStep / 2
        ctx.strokeStyle = PALETTE.line
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(PAD_X + innerPad, my)
        ctx.lineTo(PAD_X + CONTENT_W - innerPad, my)
        ctx.stroke()
        my += dividerStep / 2
      }
    })
  }
  y += momentPanelH + 28

  // 5. Bottom dark Charcoal IGNO banner (pinned to bottom margin if finalHeight > measuredHeight)
  const footerH = 148
  const footerY = draw && canvasHeight !== undefined ? Math.max(y, canvasHeight - footerH - 56) : y
  if (draw) {
    drawRoundedRect(ctx, PAD_X, footerY, CONTENT_W, footerH, 20)
    ctx.fillStyle = PALETTE.charcoal
    ctx.fill()

    const footerMaxW = CONTENT_W - 68
    ctx.save()
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    ctx.fillStyle = 'rgba(253, 251, 247, 0.65)'
    ctx.font = `500 17px ${FONT_SANS}`
    ctx.fillText(siteLabel, PAD_X + 34, footerY + 30, footerMaxW)

    ctx.fillStyle = PALETTE.ivory
    ctx.font = `700 26px ${FONT_SERIF}`
    ctx.fillText(
      '실제 60분 모의근무 완주 시 IGNIUM 과정 인증서를 발급합니다.',
      PAD_X + 34,
      footerY + 62,
      footerMaxW,
    )

    ctx.fillStyle = 'rgba(253, 251, 247, 0.72)'
    ctx.font = `400 17px ${FONT_SANS}`
    ctx.fillText('회원가입 없이 사원증 이름만으로 바로 출근 가능', PAD_X + 34, footerY + 102, footerMaxW)
    ctx.restore()
  }

  return Math.max(y, footerY) + footerH + 56
}

export async function renderExperienceShareCard(data: ExperienceShareCardData): Promise<Blob> {
  if (typeof document === 'undefined') {
    throw new Error('브라우저 환경에서만 결과 이미지를 만들 수 있습니다.')
  }

  try {
    await document.fonts?.ready
  } catch {
    // Proceed with system fonts if FontFaceSet check fails
  }

  const dateLabel = data.dateLabel ?? formatCardDate()
  const measureCanvas = document.createElement('canvas')
  measureCanvas.width = CARD_WIDTH
  measureCanvas.height = 100
  const measureCtx = measureCanvas.getContext('2d')
  if (!measureCtx) {
    throw new Error('이미지 캔버스를 초기화하지 못했습니다.')
  }

  const measuredHeight = layoutAndDraw(measureCtx, data, dateLabel, false)
  const finalHeight = Math.max(MIN_HEIGHT, measuredHeight)

  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH
  canvas.height = finalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('이미지 캔버스를 초기화하지 못했습니다.')
  }

  // Background paper + subtle warm/cool studio light matching IGNO aesthetic
  ctx.fillStyle = PALETTE.ivory
  ctx.fillRect(0, 0, CARD_WIDTH, finalHeight)

  const warmGlow = ctx.createRadialGradient(CARD_WIDTH * 0.9, 60, 20, CARD_WIDTH * 0.9, 60, 620)
  warmGlow.addColorStop(0, 'rgba(255, 217, 163, 0.34)')
  warmGlow.addColorStop(1, 'rgba(255, 217, 163, 0)')
  ctx.fillStyle = warmGlow
  ctx.fillRect(0, 0, CARD_WIDTH, finalHeight)

  const coolGlow = ctx.createRadialGradient(
    CARD_WIDTH * 0.08,
    finalHeight * 0.92,
    20,
    CARD_WIDTH * 0.08,
    finalHeight * 0.92,
    600,
  )
  coolGlow.addColorStop(0, 'rgba(227, 232, 238, 0.55)')
  coolGlow.addColorStop(1, 'rgba(227, 232, 238, 0)')
  ctx.fillStyle = coolGlow
  ctx.fillRect(0, 0, CARD_WIDTH, finalHeight)

  layoutAndDraw(ctx, data, dateLabel, true, finalHeight)

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('PNG 이미지를 생성하지 못했습니다.'))
        else resolve(blob)
      },
      'image/png',
      1,
    )
  })
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export async function downloadExperienceShareCard(data: ExperienceShareCardData): Promise<string> {
  const fileName = buildFileName(data.roleId)
  const blob = await renderExperienceShareCard(data)
  triggerBlobDownload(blob, fileName)
  return fileName
}

export function canNativeShareImage(): boolean {
  if (typeof navigator === 'undefined') return false
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return false
  if (typeof File === 'undefined') return false
  try {
    const probe = new File([new Uint8Array(1)], 'igno-share.png', { type: 'image/png' })
    return navigator.canShare({ files: [probe] })
  } catch {
    return false
  }
}

export async function shareExperienceShareCard(
  data: ExperienceShareCardData,
): Promise<'shared' | 'cancelled' | 'downloaded'> {
  const fileName = buildFileName(data.roleId)
  const blob = await renderExperienceShareCard(data)

  if (canNativeShareImage()) {
    try {
      const file = new File([blob], fileName, { type: 'image/png' })
      await navigator.share({
        files: [file],
        title: `IGNO ${data.roleLabel} 2분 체험 결과`,
        text: `${data.headline} — 입사 전 미리 겪어 보는 첫 출근, IGNO`,
      })
      return 'shared'
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled'
      }
      // Fall through to download when native share fails for non-abort reasons
    }
  }

  triggerBlobDownload(blob, fileName)
  return 'downloaded'
}
