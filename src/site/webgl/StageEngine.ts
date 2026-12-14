import * as THREE from 'three'
import type { JobFamilyItem } from '../data/families'
import { createEditorialFallbackCanvas } from './fallbackTextures'
import {
  CARD_FRAGMENT_SHADER,
  CARD_VERTEX_SHADER,
  SHADOW_FRAGMENT_SHADER,
  SHADOW_VERTEX_SHADER,
  SHARD_FRAGMENT_SHADER,
  SHARD_VERTEX_SHADER,
} from './shaders'

export type StagePhase = 'carousel' | 'entering' | 'detail' | 'exiting'

export interface StageCallbacks {
  onActiveChange: (index: number) => void
  onPhaseChange: (phase: StagePhase, index: number) => void
  onInteract?: () => void
  onWebGLUnsupported?: () => void
}

type AnyTexture = THREE.Texture<any>

type CardUniforms = {
  [uniform: string]: THREE.IUniform<any>
  uTexture: THREE.IUniform<AnyTexture>
  uFallbackTex: THREE.IUniform<AnyTexture>
  uTexLoaded: THREE.IUniform<number>
  uImageAspect: THREE.IUniform<number>
  uPlaneAspect: THREE.IUniform<number>
  uVelocity: THREE.IUniform<number>
  uCurve: THREE.IUniform<number>
  uHover: THREE.IUniform<number>
  uOpacity: THREE.IUniform<number>
  uDarkMode: THREE.IUniform<number>
  uTime: THREE.IUniform<number>
  uFocusAmount: THREE.IUniform<number>
  uAccentColor: THREE.IUniform<THREE.Color>
}

type ShadowUniforms = {
  [uniform: string]: THREE.IUniform<any>
  uOpacity: THREE.IUniform<number>
  uDarkMode: THREE.IUniform<number>
}

type ShardUniforms = {
  [uniform: string]: THREE.IUniform<any>
  uTexture: THREE.IUniform<AnyTexture>
  uFallbackTex: THREE.IUniform<AnyTexture>
  uTexLoaded: THREE.IUniform<number>
  uImageAspect: THREE.IUniform<number>
  uPlaneAspect: THREE.IUniform<number>
  uShatter: THREE.IUniform<number>
  uClickUV: THREE.IUniform<THREE.Vector2>
  uCurve: THREE.IUniform<number>
  uDarkMode: THREE.IUniform<number>
  uTime: THREE.IUniform<number>
  uAccentColor: THREE.IUniform<THREE.Color>
}

interface CardRecord {
  index: number
  family: JobFamilyItem
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  uniforms: CardUniforms
  shadowUniforms: ShadowUniforms
  hoverTarget: number
  hoverCurrent: number
  loadedTarget: number
  loadedCurrent: number
}

const CARD_BASE_WIDTH = 3.32
const CARD_BASE_HEIGHT = 2.32
const CARD_ASPECT = CARD_BASE_WIDTH / CARD_BASE_HEIGHT

function wrapDiff(targetIndex: number, currentPos: number, count: number): number {
  const mod = (((targetIndex - currentPos) % count) + count) % count
  return mod > count * 0.5 ? mod - count : mod
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function deterministicHash(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return s - Math.floor(s)
}

/**
 * Builds 48 staggered architectural glass-tile shards covering [-w/2, w/2] x [-h/2, h/2]
 * with 3x3 vertex subdivisions per pane so the cylindrical card curve matches 1:1 at t=0.
 */
function buildGlassShardGeometry(width: number, height: number): THREE.BufferGeometry {
  const rows = 6
  const cols = 8
  const sub = 3

  // Staggered row heights
  const vBreaks: number[] = [0]
  for (let r = 1; r < rows; r++) {
    const base = r / rows
    const jitter = (deterministicHash(r * 19.3) - 0.5) * (0.34 / rows)
    vBreaks.push(base + jitter)
  }
  vBreaks.push(1)

  const positions: number[] = []
  const centers: number[] = []
  const sizes: number[] = []
  const uvRects: number[] = []
  const localUVs: number[] = []
  const rands: number[] = []
  const indices: number[] = []

  let vertexOffset = 0
  let paneIdx = 0

  for (let r = 0; r < rows; r++) {
    const v0 = vBreaks[r]
    const v1 = vBreaks[r + 1]

    // Each row has subtly varied vertical seam splits for organic glass paneling
    const uBreaks: number[] = [0]
    for (let c = 1; c < cols; c++) {
      const base = c / cols
      const rowShift = r % 2 === 0 ? 0.14 / cols : -0.14 / cols
      const jitter = (deterministicHash(r * 41.7 + c * 13.1) - 0.5) * (0.32 / cols) + rowShift
      const clamped = Math.max(uBreaks[c - 1] + 0.04, Math.min(0.96, base + jitter))
      uBreaks.push(clamped)
    }
    uBreaks.push(1)

    for (let c = 0; c < cols; c++) {
      const u0 = uBreaks[c]
      const u1 = uBreaks[c + 1]

      const x0 = (u0 - 0.5) * width
      const x1 = (u1 - 0.5) * width
      const y0 = (v0 - 0.5) * height
      const y1 = (v1 - 0.5) * height

      const cx = (x0 + x1) * 0.5
      const cy = (y0 + y1) * 0.5
      const pw = x1 - x0
      const ph = y1 - y0

      const rand0 = deterministicHash(paneIdx * 3.1 + 1.7)
      const rand1 = deterministicHash(paneIdx * 7.3 + 2.9)
      const rand2 = deterministicHash(paneIdx * 11.9 + 5.1)
      const rand3 = deterministicHash(paneIdx * 17.7 + 8.3)

      for (let sy = 0; sy <= sub; sy++) {
        const ty = sy / sub
        const y = y0 + (y1 - y0) * ty
        for (let sx = 0; sx <= sub; sx++) {
          const tx = sx / sub
          const x = x0 + (x1 - x0) * tx

          positions.push(x, y, 0)
          centers.push(cx, cy)
          sizes.push(pw, ph)
          uvRects.push(u0, v0, u1, v1)
          localUVs.push(tx, ty)
          rands.push(rand0, rand1, rand2, rand3)
        }
      }

      const rowStride = sub + 1
      for (let sy = 0; sy < sub; sy++) {
        for (let sx = 0; sx < sub; sx++) {
          const a = vertexOffset + sy * rowStride + sx
          const b = a + 1
          const cIdx = a + rowStride
          const d = cIdx + 1
          indices.push(a, b, d, a, d, cIdx)
        }
      }

      vertexOffset += rowStride * rowStride
      paneIdx++
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aShardCenter', new THREE.Float32BufferAttribute(centers, 2))
  geometry.setAttribute('aShardSize', new THREE.Float32BufferAttribute(sizes, 2))
  geometry.setAttribute('aShardUVRect', new THREE.Float32BufferAttribute(uvRects, 4))
  geometry.setAttribute('aLocalUV', new THREE.Float32BufferAttribute(localUVs, 2))
  geometry.setAttribute('aRand', new THREE.Float32BufferAttribute(rands, 4))
  geometry.setIndex(indices)
  return geometry
}

export class StageEngine {
  private canvas: HTMLCanvasElement
  private families: JobFamilyItem[]
  private callbacks: StageCallbacks

  private renderer: THREE.WebGLRenderer | null = null
  private scene: THREE.Scene | null = null
  private camera: THREE.PerspectiveCamera | null = null
  private cards: CardRecord[] = []
  private cardGeometry: THREE.PlaneGeometry | null = null
  private shadowGeometry: THREE.PlaneGeometry | null = null
  private shardGeometry: THREE.BufferGeometry | null = null
  private shardMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null
  private shardUniforms: ShardUniforms | null = null

  private raycaster = new THREE.Raycaster()
  private pointerNDC = new THREE.Vector2(99, 99)

  private phase: StagePhase = 'carousel'
  private activeDetailIndex = 0
  private lastReportedIndex = 0

  private targetPos = 0
  private currentPos = 0
  private velocity = 0
  private snapTimer: number | null = null

  private isDragging = false
  private dragStartX = 0
  private dragStartY = 0
  private dragLastX = 0
  private dragTravel = 0
  private activePointerId: number | null = null

  private mouseX = 0
  private mouseY = 0
  private smoothMouseX = 0
  private smoothMouseY = 0

  private isDark = false
  private darkValue = 0
  private isPaused = false
  private reducedMotion = false
  private disposed = false
  private cardRestY = 0.22

  // Transition state
  private preAlignTarget: number | null = null
  private preAlignIndex: number | null = null
  private preAlignClickUV = new THREE.Vector2(0.5, 0.5)

  private transitionStart = 0
  private transitionDuration = 1040
  private transitionDetailNotified = false
  private exitStartShatter = 1
  private otherCardsOpacity = 1

  private rafId = 0
  private lastFrameTime = 0
  private elapsed = 0

  private texturesToDispose: AnyTexture[] = []

  constructor(
    canvas: HTMLCanvasElement,
    families: JobFamilyItem[],
    callbacks: StageCallbacks,
    initialDark = false,
  ) {
    this.canvas = canvas
    this.families = families
    this.callbacks = callbacks
    this.isDark = initialDark
    this.darkValue = initialDark ? 1 : 0
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    this.initWebGL()
  }

  private initWebGL() {
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      this.callbacks.onWebGLUnsupported?.()
      return
    }

    const gl = renderer.getContext()
    if (!gl) {
      renderer.dispose()
      this.callbacks.onWebGLUnsupported?.()
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(0x000000, 0)
    this.renderer = renderer

    const scene = new THREE.Scene()
    this.scene = scene

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40)
    this.camera = camera

    const cardGeometry = new THREE.PlaneGeometry(CARD_BASE_WIDTH, CARD_BASE_HEIGHT, 48, 32)
    const shadowGeometry = new THREE.PlaneGeometry(CARD_BASE_WIDTH * 1.15, 0.72, 1, 1)
    const shardGeometry = buildGlassShardGeometry(CARD_BASE_WIDTH, CARD_BASE_HEIGHT)
    this.cardGeometry = cardGeometry
    this.shadowGeometry = shadowGeometry
    this.shardGeometry = shardGeometry

    this.families.forEach((family, index) => {
      const fallbackCanvas = createEditorialFallbackCanvas(family.id)
      const fallbackTex = new THREE.CanvasTexture(fallbackCanvas)
      fallbackTex.colorSpace = THREE.SRGBColorSpace
      fallbackTex.minFilter = THREE.LinearFilter
      fallbackTex.magFilter = THREE.LinearFilter

      this.texturesToDispose.push(fallbackTex)

      const accent = new THREE.Color(this.isDark ? family.accentHexDark : family.accentHexLight)

      const uniforms: CardUniforms = {
        uTexture: { value: fallbackTex },
        uFallbackTex: { value: fallbackTex },
        uTexLoaded: { value: 0 },
        uImageAspect: { value: CARD_ASPECT },
        uPlaneAspect: { value: CARD_ASPECT },
        uVelocity: { value: 0 },
        uCurve: { value: 0.24 },
        uHover: { value: 0 },
        uOpacity: { value: 1 },
        uDarkMode: { value: this.darkValue },
        uTime: { value: 0 },
        uFocusAmount: { value: index === 0 ? 1 : 0 },
        uAccentColor: { value: accent },
      }

      const material = new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX_SHADER,
        fragmentShader: CARD_FRAGMENT_SHADER,
        uniforms,
        transparent: true,
        depthWrite: false,
      })

      const mesh = new THREE.Mesh(cardGeometry, material)
      mesh.userData = { familyIndex: index }
      scene.add(mesh)

      const shadowUniforms: ShadowUniforms = {
        uOpacity: { value: 1 },
        uDarkMode: { value: this.darkValue },
      }
      const shadowMat = new THREE.ShaderMaterial({
        vertexShader: SHADOW_VERTEX_SHADER,
        fragmentShader: SHADOW_FRAGMENT_SHADER,
        uniforms: shadowUniforms,
        transparent: true,
        depthWrite: false,
      })
      const shadow = new THREE.Mesh(shadowGeometry, shadowMat)
      shadow.rotation.x = -Math.PI * 0.44
      scene.add(shadow)

      const record: CardRecord = {
        index,
        family,
        mesh,
        shadow,
        uniforms,
        shadowUniforms,
        hoverTarget: 0,
        hoverCurrent: 0,
        loadedTarget: 0,
        loadedCurrent: 0,
      }
      this.cards.push(record)

      // Stream remote Unsplash texture with CORS enabled
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.decoding = 'async'
      img.onload = () => {
        if (this.disposed) return
        const loadedTex = new THREE.Texture(img)
        loadedTex.colorSpace = THREE.SRGBColorSpace
        loadedTex.minFilter = THREE.LinearFilter
        loadedTex.magFilter = THREE.LinearFilter
        loadedTex.needsUpdate = true
        this.texturesToDispose.push(loadedTex)

        uniforms.uTexture.value = loadedTex
        uniforms.uImageAspect.value = img.naturalWidth / Math.max(1, img.naturalHeight)
        record.loadedTarget = 1
        // Keep shard uniforms synced if this card is currently shattering/exiting
        if (this.activeDetailIndex === index && this.shardUniforms) {
          this.shardUniforms.uTexture.value = loadedTex
          this.shardUniforms.uImageAspect.value = uniforms.uImageAspect.value
        }
      }
      img.src = family.imageUrl
    })

    // Single reusable shard mesh initialized from card 0
    const firstCard = this.cards[0]
    const shardUniforms: ShardUniforms = {
      uTexture: { value: firstCard.uniforms.uTexture.value },
      uFallbackTex: { value: firstCard.uniforms.uFallbackTex.value },
      uTexLoaded: { value: 0 },
      uImageAspect: { value: firstCard.uniforms.uImageAspect.value },
      uPlaneAspect: { value: CARD_ASPECT },
      uShatter: { value: 0 },
      uClickUV: { value: new THREE.Vector2(0.5, 0.5) },
      uCurve: { value: 0.24 },
      uDarkMode: { value: this.darkValue },
      uTime: { value: 0 },
      uAccentColor: { value: firstCard.uniforms.uAccentColor.value.clone() },
    }
    this.shardUniforms = shardUniforms

    const shardMat = new THREE.ShaderMaterial({
      vertexShader: SHARD_VERTEX_SHADER,
      fragmentShader: SHARD_FRAGMENT_SHADER,
      uniforms: shardUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })

    this.shardMesh = new THREE.Mesh(shardGeometry, shardMat)
    this.shardMesh.visible = false
    this.shardMesh.renderOrder = 10
    scene.add(this.shardMesh)

    this.handleResize()
    this.bindEvents()

    this.lastFrameTime = performance.now()
    this.rafId = window.requestAnimationFrame(this.tick)
  }

  private handleResize = () => {
    if (!this.renderer || !this.camera) return
    const width = Math.max(1, this.canvas.clientWidth || window.innerWidth)
    const height = Math.max(1, this.canvas.clientHeight || window.innerHeight)
    const aspect = width / height

    this.renderer.setSize(width, height, false)
    this.camera.aspect = aspect
    this.camera.updateProjectionMatrix()

    // Pull camera back gracefully on narrow / portrait screens so cards never clip horizontally
    const baseZ = 5.45
    const responsiveScale = aspect < 1.15 ? Math.max(0.50, aspect * 0.88) : Math.min(1.06, aspect * 0.68)
    this.cardRestY = aspect < 0.85 ? 0.30 : 0.22
    this.camera.position.set(0, 0.02, baseZ / responsiveScale)
    this.camera.lookAt(0, -0.04, 0)
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize)
    window.addEventListener('wheel', this.handleWheel, { passive: false })
    this.canvas.addEventListener('pointerdown', this.handlePointerDown)
    window.addEventListener('pointermove', this.handlePointerMove)
    window.addEventListener('pointerup', this.handlePointerUp)
    window.addEventListener('pointercancel', this.handlePointerUp)
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.handleResize)
    window.removeEventListener('wheel', this.handleWheel)
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown)
    window.removeEventListener('pointermove', this.handlePointerMove)
    window.removeEventListener('pointerup', this.handlePointerUp)
    window.removeEventListener('pointercancel', this.handlePointerUp)
    if (this.snapTimer !== null) {
      window.clearTimeout(this.snapTimer)
      this.snapTimer = null
    }
  }

  private handleWheel = (e: WheelEvent) => {
    if (this.isPaused || this.phase !== 'carousel') return
    if (Math.abs(e.deltaX) + Math.abs(e.deltaY) < 0.5) return

    e.preventDefault()
    this.callbacks.onInteract?.()
    this.preAlignTarget = null
    this.preAlignIndex = null

    const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    this.targetPos += rawDelta * 0.0021
    this.scheduleSnap(170)
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (this.isPaused || this.phase !== 'carousel') return
    if (e.button !== 0 && e.pointerType === 'mouse') return

    this.isDragging = true
    this.activePointerId = e.pointerId
    this.dragStartX = e.clientX
    this.dragStartY = e.clientY
    this.dragLastX = e.clientX
    this.dragTravel = 0
    this.preAlignTarget = null
    this.preAlignIndex = null

    if (this.snapTimer !== null) {
      window.clearTimeout(this.snapTimer)
      this.snapTimer = null
    }
  }

  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect()
    const w = Math.max(1, rect.width)
    const h = Math.max(1, rect.height)
    const nx = ((e.clientX - rect.left) / w) * 2 - 1
    const ny = -(((e.clientY - rect.top) / h) * 2 - 1)

    this.mouseX = nx
    this.mouseY = ny
    this.pointerNDC.set(nx, ny)

    if (this.isDragging && e.pointerId === this.activePointerId && this.phase === 'carousel' && !this.isPaused) {
      const dx = e.clientX - this.dragLastX
      const totalDx = Math.abs(e.clientX - this.dragStartX)
      const totalDy = Math.abs(e.clientY - this.dragStartY)
      this.dragTravel = Math.max(this.dragTravel, totalDx + totalDy)
      this.dragLastX = e.clientX

      if (this.dragTravel > 5) {
        this.callbacks.onInteract?.()
      }
      const sensitivity = w < 720 ? 0.0046 : 0.0028
      this.targetPos -= dx * sensitivity
    }
  }

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.isDragging || (this.activePointerId !== null && e.pointerId !== this.activePointerId)) {
      return
    }
    this.isDragging = false
    this.activePointerId = null

    if (this.phase !== 'carousel' || this.isPaused) return

    if (this.dragTravel < 8) {
      // Treat as a click / tap: raycast against visible cards
      const rect = this.canvas.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
      const ny = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1)
      this.pointerNDC.set(nx, ny)

      if (this.camera) {
        this.raycaster.setFromCamera(this.pointerNDC, this.camera)
        const visibleMeshes = this.cards.filter((c) => c.mesh.visible).map((c) => c.mesh)
        const hits = this.raycaster.intersectObjects(visibleMeshes, false)
        if (hits.length > 0) {
          const hit = hits[0]
          const hitIndex = hit.object.userData.familyIndex as number
          const clickUV = hit.uv ? hit.uv.clone() : new THREE.Vector2(0.5, 0.5)
          this.callbacks.onInteract?.()
          this.enterSection(hitIndex, clickUV)
          return
        }
      }
    }

    this.scheduleSnap(100)
  }

  private scheduleSnap(delayMs: number) {
    if (this.snapTimer !== null) {
      window.clearTimeout(this.snapTimer)
    }
    this.snapTimer = window.setTimeout(() => {
      if (this.phase === 'carousel' && !this.isDragging && this.preAlignTarget === null) {
        this.targetPos = Math.round(this.targetPos)
      }
      this.snapTimer = null
    }, delayMs)
  }

  public focusIndex(index: number) {
    if (this.phase !== 'carousel') return
    this.callbacks.onInteract?.()
    this.preAlignTarget = null
    this.preAlignIndex = null
    if (this.snapTimer !== null) {
      window.clearTimeout(this.snapTimer)
      this.snapTimer = null
    }
    const diff = wrapDiff(index, this.currentPos, this.families.length)
    this.targetPos = this.currentPos + diff
  }

  public step(delta: number) {
    if (this.phase !== 'carousel') return
    this.callbacks.onInteract?.()
    this.preAlignTarget = null
    this.preAlignIndex = null
    this.targetPos = Math.round(this.targetPos) + delta
  }

  public enterSection(index: number, clickUV?: THREE.Vector2) {
    if (this.phase !== 'carousel') return
    const targetUV = clickUV ?? new THREE.Vector2(0.5, 0.5)

    // If user clicked a flanking side card, smoothly rotate it front-and-center before shattering
    const diff = wrapDiff(index, this.currentPos, this.families.length)
    if (Math.abs(diff) > 0.08 && !this.reducedMotion) {
      this.preAlignTarget = this.currentPos + diff
      this.preAlignIndex = index
      this.preAlignClickUV.copy(targetUV)
      this.targetPos = this.preAlignTarget
      return
    }

    this.beginShatter(index, targetUV)
  }

  private beginShatter(index: number, clickUV: THREE.Vector2) {
    this.preAlignTarget = null
    this.preAlignIndex = null
    this.activeDetailIndex = index
    this.phase = 'entering'
    this.transitionStart = performance.now()
    this.transitionDuration = this.reducedMotion ? 280 : 1040
    this.transitionDetailNotified = false

    const nearestCanonical = this.currentPos + wrapDiff(index, this.currentPos, this.families.length)
    this.currentPos = nearestCanonical
    this.targetPos = nearestCanonical
    this.velocity = 0

    this.syncShardToCard(index, clickUV, 0)
    const activeCard = this.cards[index]
    if (activeCard) {
      activeCard.mesh.visible = false
      activeCard.shadow.visible = false
    }
    if (this.shardMesh) {
      this.shardMesh.visible = true
      this.shardMesh.position.copy(activeCard ? activeCard.mesh.position : new THREE.Vector3(0, 0, 0))
      this.shardMesh.rotation.copy(activeCard ? activeCard.mesh.rotation : new THREE.Euler())
      this.shardMesh.scale.copy(activeCard ? activeCard.mesh.scale : new THREE.Vector3(1, 1, 1))
    }

    this.callbacks.onPhaseChange('entering', index)
  }

  public exitSection() {
    if (this.phase !== 'detail' && this.phase !== 'entering') return

    const index = this.activeDetailIndex
    const currentShatter = this.shardUniforms ? this.shardUniforms.uShatter.value : 1
    this.exitStartShatter = this.phase === 'detail' ? 1 : Math.max(0.1, currentShatter)

    this.phase = 'exiting'
    this.transitionStart = performance.now()
    this.transitionDuration = this.reducedMotion ? 260 : 940

    const activeCard = this.cards[index]
    if (activeCard) {
      activeCard.mesh.visible = false
      activeCard.shadow.visible = false
    }

    if (this.shardMesh && this.shardUniforms) {
      this.syncShardToCard(index, this.shardUniforms.uClickUV.value, this.exitStartShatter)
      this.shardMesh.visible = true
      this.shardMesh.position.set(0, this.cardRestY * 0.45, 0.28)
      this.shardMesh.rotation.set(0, 0, 0)
      this.shardMesh.scale.setScalar(1.06)
    }

    this.callbacks.onPhaseChange('exiting', index)
  }

  public setDetailFamily(index: number) {
    if (this.phase !== 'detail') return
    this.activeDetailIndex = index
    this.lastReportedIndex = index
    const nearestCanonical = this.currentPos + wrapDiff(index, this.currentPos, this.families.length)
    this.currentPos = nearestCanonical
    this.targetPos = nearestCanonical
    this.cards.forEach((c) => {
      c.mesh.visible = c.index !== index
      c.shadow.visible = c.index !== index
    })
    if (this.shardUniforms) {
      this.syncShardToCard(index, new THREE.Vector2(0.5, 0.5), 1)
    }
    this.callbacks.onActiveChange(index)
    this.callbacks.onPhaseChange('detail', index)
  }

  private syncShardToCard(index: number, clickUV: THREE.Vector2, shatter: number) {
    const card = this.cards[index]
    if (!card || !this.shardUniforms) return
    this.shardUniforms.uTexture.value = card.uniforms.uTexture.value
    this.shardUniforms.uFallbackTex.value = card.uniforms.uFallbackTex.value
    this.shardUniforms.uTexLoaded.value = card.loadedCurrent
    this.shardUniforms.uImageAspect.value = card.uniforms.uImageAspect.value
    this.shardUniforms.uPlaneAspect.value = CARD_ASPECT
    this.shardUniforms.uShatter.value = shatter
    this.shardUniforms.uClickUV.value.copy(clickUV)
    this.shardUniforms.uDarkMode.value = this.darkValue
    this.shardUniforms.uAccentColor.value.copy(card.uniforms.uAccentColor.value)
  }

  public setTheme(dark: boolean) {
    this.isDark = dark
    this.cards.forEach((card) => {
      card.uniforms.uAccentColor.value.set(dark ? card.family.accentHexDark : card.family.accentHexLight)
    })
    if (this.shardUniforms) {
      const activeFamily = this.families[this.activeDetailIndex]
      if (activeFamily) {
        this.shardUniforms.uAccentColor.value.set(
          dark ? activeFamily.accentHexDark : activeFamily.accentHexLight,
        )
      }
    }
  }

  public setPaused(paused: boolean) {
    this.isPaused = paused
    if (!paused) {
      this.lastFrameTime = performance.now()
    }
  }

  private tick = (now: number) => {
    if (this.disposed) return
    this.rafId = window.requestAnimationFrame(this.tick)

    if (this.isPaused) return

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000))
    this.lastFrameTime = now
    this.elapsed += dt

    // Smooth dark mode interpolation
    const darkTarget = this.isDark ? 1 : 0
    this.darkValue += (darkTarget - this.darkValue) * Math.min(1, dt * 8)

    // Smooth pointer parallax
    this.smoothMouseX += (this.mouseX - this.smoothMouseX) * Math.min(1, dt * 6)
    this.smoothMouseY += (this.mouseY - this.smoothMouseY) * Math.min(1, dt * 6)

    // Update orbital carousel kinematics when in carousel
    if (this.phase === 'carousel') {
      const prevPos = this.currentPos
      const stiffness = this.isDragging ? 14 : 7.5
      this.currentPos += (this.targetPos - this.currentPos) * Math.min(1, dt * stiffness)
      const instantVel = (this.currentPos - prevPos) / dt
      this.velocity += (Math.max(-2.2, Math.min(2.2, instantVel * 0.35)) - this.velocity) * Math.min(1, dt * 10)
      this.otherCardsOpacity += (1 - this.otherCardsOpacity) * Math.min(1, dt * 8)

      const count = this.families.length
      const nearest = ((Math.round(this.currentPos) % count) + count) % count
      if (nearest !== this.lastReportedIndex) {
        this.lastReportedIndex = nearest
        this.callbacks.onActiveChange(nearest)
      }

      // Launch shatter once pre-alignment reaches center
      if (this.preAlignTarget !== null && this.preAlignIndex !== null) {
        if (Math.abs(this.preAlignTarget - this.currentPos) < 0.035) {
          const idx = this.preAlignIndex
          const uv = this.preAlignClickUV.clone()
          this.beginShatter(idx, uv)
        }
      }
    } else if (this.phase === 'entering') {
      const t = Math.min(1, (now - this.transitionStart) / this.transitionDuration)
      const ease = easeOutCubic(t)

      if (this.shardMesh && this.shardUniforms) {
        this.shardUniforms.uShatter.value = this.reducedMotion ? 0.06 * t : ease
        this.shardUniforms.uTime.value = this.elapsed
        this.shardUniforms.uDarkMode.value = this.darkValue

        // Gently bring expanding plane right to center foreground
        this.shardMesh.position.lerp(new THREE.Vector3(0, this.cardRestY * 0.45, 0.28), Math.min(1, dt * 10))
        this.shardMesh.rotation.y *= Math.max(0, 1 - dt * 10)
        this.shardMesh.scale.setScalar(1 + 0.06 * ease)
      }

      this.otherCardsOpacity = Math.max(0, 1 - smoothstep(0, 0.42, t))

      if (!this.transitionDetailNotified && t >= 0.58) {
        this.transitionDetailNotified = true
        this.callbacks.onPhaseChange('detail', this.activeDetailIndex)
      }

      if (t >= 1) {
        this.phase = 'detail'
        if (this.shardMesh) {
          this.shardMesh.visible = false
        }
      }
    } else if (this.phase === 'exiting') {
      const t = Math.min(1, (now - this.transitionStart) / this.transitionDuration)
      const ease = easeInOutCubic(t)

      if (this.shardMesh && this.shardUniforms) {
        // Reassemble shards smoothly from startShatter -> 0.0
        const shatterVal = this.reducedMotion
          ? this.exitStartShatter * (1 - t)
          : this.exitStartShatter * (1 - ease)
        this.shardUniforms.uShatter.value = shatterVal
        this.shardUniforms.uTime.value = this.elapsed
        this.shardUniforms.uDarkMode.value = this.darkValue

        const parallaxFactor = this.reducedMotion ? 0 : 1
        const startY = this.cardRestY * 0.45
        const restX = this.smoothMouseX * 0.08 * parallaxFactor
        const restY =
          this.cardRestY +
          Math.sin(this.elapsed * 0.9 + this.activeDetailIndex * 1.4) * 0.025 * parallaxFactor +
          this.smoothMouseY * 0.05 * parallaxFactor
        const restRotX = this.smoothMouseY * 0.03 * parallaxFactor
        const restRotY = this.smoothMouseX * 0.04 * parallaxFactor

        this.shardMesh.position.set(
          restX * ease,
          startY + (restY - startY) * ease,
          0.28 * (1 - ease),
        )
        this.shardMesh.rotation.set(restRotX * ease, restRotY * ease, 0)
        this.shardMesh.scale.setScalar(1.06 - 0.06 * ease)
      }

      this.otherCardsOpacity = smoothstep(0.45, 1.0, t)

      if (t >= 1) {
        this.phase = 'carousel'
        if (this.shardMesh) {
          this.shardMesh.visible = false
        }
        const activeCard = this.cards[this.activeDetailIndex]
        if (activeCard) {
          activeCard.mesh.visible = true
          activeCard.shadow.visible = true
        }
        this.otherCardsOpacity = 1
        this.callbacks.onPhaseChange('carousel', this.activeDetailIndex)
      }
    } else {
      // 'detail' phase
      this.otherCardsOpacity = 0
    }

    this.updateCards(dt)
    this.renderScene()
  }

  private updateCards(dt: number) {
    const count = this.families.length
    const orbitRadius = 3.9
    const angleStep = (Math.PI * 2) / count // PI / 2 -> C-infinity continuous 360deg wrap

    // Hover raycast only while idle in carousel on pointer devices
    let hoveredIndex = -1
    if (this.phase === 'carousel' && !this.isDragging && this.camera && Math.abs(this.pointerNDC.x) <= 1) {
      this.raycaster.setFromCamera(this.pointerNDC, this.camera)
      const visibleMeshes = this.cards.filter((c) => c.mesh.visible).map((c) => c.mesh)
      const hits = this.raycaster.intersectObjects(visibleMeshes, false)
      if (hits.length > 0) {
        hoveredIndex = hits[0].object.userData.familyIndex as number
      }
    }
    this.canvas.style.cursor =
      this.phase === 'carousel'
        ? this.isDragging
          ? 'grabbing'
          : hoveredIndex !== -1
            ? 'pointer'
            : 'grab'
        : 'default'

    const parallaxFactor = this.reducedMotion || this.phase !== 'carousel' ? 0 : 1

    this.cards.forEach((card) => {
      // Smoothly blend in loaded Unsplash texture once ready
      card.loadedCurrent += (card.loadedTarget - card.loadedCurrent) * Math.min(1, dt * 6)
      card.uniforms.uTexLoaded.value = card.loadedCurrent
      if (this.shardMesh?.visible && this.activeDetailIndex === card.index && this.shardUniforms) {
        this.shardUniforms.uTexLoaded.value = card.loadedCurrent
      }

      card.hoverTarget = hoveredIndex === card.index && this.phase === 'carousel' ? 1 : 0
      card.hoverCurrent += (card.hoverTarget - card.hoverCurrent) * Math.min(1, dt * 9)

      const offset = wrapDiff(card.index, this.currentPos, count)
      const absOffset = Math.abs(offset)
      const theta = offset * angleStep

      const x = orbitRadius * Math.sin(theta) + this.smoothMouseX * 0.08 * parallaxFactor
      const z =
        orbitRadius * (Math.cos(theta) - 1) -
        (this.phase === 'entering' || this.phase === 'exiting' ? (1 - this.otherCardsOpacity) * 0.8 : 0)
      const y =
        this.cardRestY -
        absOffset * 0.04 +
        Math.sin(this.elapsed * 0.9 + card.index * 1.4) * 0.025 * (this.reducedMotion ? 0 : 1) +
        this.smoothMouseY * 0.05 * parallaxFactor

      card.mesh.position.set(x, y, z)
      card.mesh.rotation.set(
        this.smoothMouseY * 0.03 * parallaxFactor,
        -Math.sin(theta) * 0.72 + this.smoothMouseX * 0.04 * parallaxFactor,
        0,
      )

      const focusAmount = Math.max(0, 1 - absOffset * 0.92)
      const scale = 0.88 + focusAmount * 0.12
      card.mesh.scale.setScalar(scale)

      // Smooth fade out for far-back card (|offset| -> 2) so it wraps seamlessly behind center
      const ringOpacity = 1 - smoothstep(1.12, 1.58, absOffset)
      const isActiveCard = card.index === this.activeDetailIndex
      const cardOpacity =
        this.phase === 'carousel'
          ? ringOpacity
          : isActiveCard
            ? 0
            : ringOpacity * this.otherCardsOpacity

      if (this.phase === 'carousel') {
        card.mesh.visible = cardOpacity > 0.01
      } else if (!isActiveCard) {
        card.mesh.visible = cardOpacity > 0.01
      }

      card.uniforms.uOpacity.value = cardOpacity
      card.uniforms.uVelocity.value = this.velocity
      card.uniforms.uHover.value = card.hoverCurrent
      card.uniforms.uDarkMode.value = this.darkValue
      card.uniforms.uTime.value = this.elapsed
      card.uniforms.uFocusAmount.value = focusAmount

      // Position elliptical architectural shadow right beneath each card
      card.shadow.position.set(x, y - CARD_BASE_HEIGHT * 0.54 * scale - 0.12, z - 0.08)
      card.shadow.rotation.y = card.mesh.rotation.y * 0.7
      card.shadow.scale.setScalar(scale)
      card.shadowUniforms.uOpacity.value = cardOpacity * (0.55 + focusAmount * 0.45)
      card.shadowUniforms.uDarkMode.value = this.darkValue
      if (this.phase === 'carousel') {
        card.shadow.visible = cardOpacity > 0.02
      } else if (!isActiveCard) {
        card.shadow.visible = cardOpacity > 0.02
      }
    })
  }

  private renderScene() {
    if (!this.renderer || !this.scene || !this.camera) return
    this.renderer.render(this.scene, this.camera)
  }

  public dispose() {
    this.disposed = true
    window.cancelAnimationFrame(this.rafId)
    this.unbindEvents()

    this.cards.forEach((c) => {
      c.mesh.material.dispose()
      c.shadow.material.dispose()
    })
    this.cardGeometry?.dispose()
    this.shadowGeometry?.dispose()
    this.shardGeometry?.dispose()
    this.shardMesh?.material.dispose()
    this.texturesToDispose.forEach((t) => t.dispose())
    this.renderer?.dispose()

    this.cards = []
    this.renderer = null
    this.scene = null
    this.camera = null
  }
}
