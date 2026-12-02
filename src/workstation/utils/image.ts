import type { AttachedImage } from '@/workstation/types/simulation'

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_FILE_BYTES = 4 * 1024 * 1024
const MAX_DIMENSION = 1400

export async function processUploadedImage(file: File): Promise<AttachedImage> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('PNG, JPG, WebP 형식의 이미지 파일만 첨부할 수 있습니다. 파일을 변환한 뒤 다시 올려 주세요.')
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new Error('이미지 용량은 4MB 이하만 업로드할 수 있습니다. 해상도를 낮추거나 WebP/JPG로 저장해 주세요.')
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('이미지 파일을 읽는 중 오류가 발생했습니다. 다시 선택해 주세요.'))
    reader.readAsDataURL(file)
  })

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('손상되었거나 열 수 없는 이미지입니다. 다른 시안 이미지를 선택해 주세요.'))
    el.src = rawDataUrl
  })

  let targetWidth = img.naturalWidth
  let targetHeight = img.naturalHeight
  if (targetWidth > MAX_DIMENSION || targetHeight > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / Math.max(targetWidth, targetHeight)
    targetWidth = Math.round(targetWidth * scale)
    targetHeight = Math.round(targetHeight * scale)
  }

  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('브라우저 캔버스 초기화에 실패했습니다. 페이지를 새로고침해 주세요.')
  }

  ctx.fillStyle = '#FDFBF7'
  ctx.fillRect(0, 0, targetWidth, targetHeight)
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

  const outputMime = file.type === 'image/png' && file.size < 900 * 1024 ? 'image/png' : 'image/jpeg'
  const compressedDataUrl = canvas.toDataURL(outputMime, 0.86)
  const base64 = compressedDataUrl.split(',')[1] ?? ''
  const sizeKb = Math.max(1, Math.round((base64.length * 3) / 4 / 1024))

  return {
    dataUrl: compressedDataUrl,
    base64,
    mimeType: outputMime,
    fileName: file.name,
    width: targetWidth,
    height: targetHeight,
    sizeKb,
  }
}

export function formatVirtualTime(minutesFromNine: number): string {
  const clamped = Math.max(0, Math.min(540, Math.floor(minutesFromNine)))
  const totalMinutes = 9 * 60 + clamped
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0')
  const mm = String(totalMinutes % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export function formatClockTimestamp(iso: string): string {
  const date = new Date(iso)
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  const ss = String(date.getSeconds()).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}
