import {
  ACESFilmicToneMapping,
  AmbientLight,
  Box3,
  CanvasTexture,
  Clock,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * Hero scene: the IGNO mark built in 3D. Three steps climb toward the portal,
 * a round disc with a thin ring standing behind the top landing, as in the logo.
 * The risers carry the logo's filled faces (ink), the treads stay paper; dark mode
 * flips the two, and the portal glows warm.
 */

type SceneHandle = { destroy: () => void }

export interface SceneLayout {
  /** Element inside `hero` the object stands behind. null places it at `at`. */
  anchor?: string | null
  /** Object width in px. Default: 26% of the canvas, at most 380. */
  width?: number
  /** Fit the object to the anchor box (width and height) when an anchor element is present. */
  fitAnchor?: boolean
  /** Object centre as fractions of the canvas when there is no anchor (default 0.7, 0.4). */
  at?: [number, number]
  /** Object centre as fractions of the anchor's box. Without it the object sits up and to the right of the anchor. */
  anchorAt?: [number, number]
}

/* Mark proportions, taken from the logo: rise 27.5, tread 33, disc r 57.8, ring r 70.5 */
const RISE = 0.36
const TREAD = 0.43
const WIDTH = 1.5
const LANDING = 1.0
const PLINTH = 0.07
const DISC_R = RISE * 2.1
const RING_R = RISE * 2.56
const YAW = -0.98
const PITCH = 0.36

const PALETTE = {
  light: { paper: '#ece6dc', ink: '#1d1b19', disc: '#171614', ring: '#1d1b19', glow: '#000000' },
  dark: { paper: '#2d2a26', ink: '#efe8dc', disc: '#f6ecda', ring: '#e9e1d4', glow: '#ffcf8f' },
}

function radialTexture(stops: [number, string][]) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  stops.forEach(([stop, color]) => g.addColorStop(stop, color))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)
}

/**
 * @param host   element the canvas fills
 * @param hero   section that drives pointer and scroll
 */
export function mountHeroScene(host: HTMLElement, hero: HTMLElement, layout: SceneLayout = {}): SceneHandle | null {
  const { anchor: anchorSelector = null, width: fixedWidth, fitAnchor = false, at = [0.7, 0.4], anchorAt } = layout
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const small = window.matchMedia('(max-width: 800px)').matches

  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    return null
  }
  if (!renderer.getContext()) return null
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.domElement.setAttribute('aria-hidden', 'true')
  host.appendChild(renderer.domElement)

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = envMap

  const camera = new PerspectiveCamera(30, 1, 0.1, 100)
  camera.position.set(0, 0, 11.5)

  /* ---------- Lighting: soft key from the upper left so treads, risers and side read apart ---------- */
  const ambient = new AmbientLight(0xffffff, 0.4)
  scene.add(ambient)
  const hemi = new HemisphereLight(0xf6efe4, 0x4e4237, 0.7)
  scene.add(hemi)
  const sun = new DirectionalLight('#fff4e2', 2.2)
  sun.position.set(-3, 6, 6)
  scene.add(sun)
  const rimLight = new DirectionalLight('#ffe4bd', 0.5)
  rimLight.position.set(5, -2, -4)
  scene.add(rimLight)

  const world = new Group() // placed and scaled by frame()
  scene.add(world)
  const body = new Group() // gentle float & pointer tilt
  world.add(body)
  const view = new Group() // the logo's three-quarter view from above
  view.rotation.x = PITCH
  body.add(view)
  const mark = new Group() // stairs climb along -z, toward the portal
  mark.rotation.y = YAW
  view.add(mark)

  /* ---------- Materials ---------- */
  const paperMat = new MeshStandardMaterial({ roughness: 0.62, metalness: 0, envMapIntensity: 0.35 })
  const inkMat = new MeshStandardMaterial({ roughness: 0.42, metalness: 0.05, envMapIntensity: 0.5 })
  const discMat = new MeshStandardMaterial({ roughness: 0.28, metalness: 0.1, envMapIntensity: 0.8 })
  const ringMat = new MeshStandardMaterial({ roughness: 0.35, metalness: 0.2, envMapIntensity: 0.7 })

  /* ---------- Stairs: a plinth, three steps and the long top landing ---------- */
  const geometries: BufferGeometry[] = []
  const bevel = 0.018
  // BoxGeometry face order: +x, -x, +y, -y, +z (riser), -z
  const stepFaces = [paperMat, paperMat, paperMat, paperMat, inkMat, paperMat]
  const addBlock = (u0: number, u1: number, y0: number, y1: number, faces = stepFaces) => {
    const geo = new RoundedBoxGeometry(WIDTH, y1 - y0, u1 - u0, 2, bevel)
    geometries.push(geo)
    const m = new Mesh(geo, faces)
    m.position.set(0, (y0 + y1) / 2, -(u0 + u1) / 2)
    mark.add(m)
  }
  const end = TREAD * 2 + LANDING
  addBlock(-TREAD, end, 0, PLINTH, [paperMat, paperMat, paperMat, paperMat, paperMat, paperMat])
  addBlock(0, TREAD, PLINTH, PLINTH + RISE)
  addBlock(TREAD, TREAD * 2, PLINTH, PLINTH + RISE * 2)
  addBlock(TREAD * 2, end, PLINTH, PLINTH + RISE * 3)

  /* ---------- Portal: disc and ring behind the top landing, facing the viewer ---------- */
  const portal = new Group()
  portal.position.set(WIDTH * 0.12, PLINTH + RISE * 3 + DISC_R * 0.3, -end - 0.16)
  portal.rotation.y = -YAW
  mark.add(portal)

  const discGeo = new CylinderGeometry(DISC_R, DISC_R, 0.09, small ? 64 : 96, 1)
  geometries.push(discGeo)
  const disc = new Mesh(discGeo, discMat)
  disc.rotation.x = Math.PI / 2
  portal.add(disc)

  const ringGeo = new TorusGeometry(RING_R, 0.022, 16, small ? 96 : 160)
  geometries.push(ringGeo)
  const ring = new Mesh(ringGeo, ringMat)
  portal.add(ring)

  /* ---------- Warm glow behind the portal (dark mode) ---------- */
  const haloTex = radialTexture([
    [0, 'rgba(255, 214, 160, 0.55)'],
    [0.45, 'rgba(255, 222, 180, 0.16)'],
    [1, 'rgba(255, 236, 214, 0)'],
  ])
  const haloMat = new SpriteMaterial({ map: haloTex, depthWrite: false, transparent: true, opacity: 0 })
  const halo = new Sprite(haloMat)
  halo.scale.setScalar(RING_R * 4.2)
  halo.position.z = -0.3
  portal.add(halo)

  /* ---------- Framing: the mark's own box, measured once at rest ---------- */
  const markBox = new Box3().setFromObject(view)
  const markSize = markBox.getSize(new Vector3())
  const markCenter = markBox.getCenter(new Vector3())
  view.position.set(-markCenter.x, -markCenter.y, -markCenter.z)
  const OBJ_W = markSize.x * 1.04
  const OBJ_H = markSize.y * 1.04
  const anchorEl = anchorSelector ? hero.querySelector<HTMLElement>(anchorSelector) : null

  function frame() {
    const w = host.clientWidth || 1
    const h = host.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()

    const hr = host.getBoundingClientRect()
    const ar = anchorEl?.getBoundingClientRect()
    const wide = w > 1080
    const targetPxW =
      ar && fitAnchor
        ? Math.min(ar.width, ar.height * (OBJ_W / OBJ_H))
        : fixedWidth ?? (wide ? Math.min(380, w * 0.26) : Math.min(240, w * 0.6))
    const objHpx = targetPxW * (OBJ_H / OBJ_W)

    let ax = w * at[0]
    let ay = h * at[1]
    if (ar && anchorAt) {
      ax = ar.left - hr.left + ar.width * anchorAt[0]
      ay = ar.top - hr.top + ar.height * anchorAt[1]
    } else if (ar) {
      ax = wide ? ar.left - hr.left + ar.width * 0.74 : w * 0.5
      ay = ar.top - hr.top - objHpx * 0.16
    }

    const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z
    const worldPerPx = (halfH * 2) / h
    world.scale.setScalar((targetPxW * worldPerPx) / OBJ_W)
    world.position.set((ax - w / 2) * worldPerPx, -(ay - h / 2) * worldPerPx, 0)
  }
  frame()

  /* ---------- Interaction ---------- */
  const pointer = new Vector2(0, 0)
  const target = new Vector2(0, 0)
  let hovered = false
  let pulse = 0
  let scrollP = 0

  const onPointerMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect()
    const nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1
    const ny = -(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1)
    hovered = Math.hypot(nx, ny) < 0.75
    target.set(Math.max(-1, Math.min(1, nx)), Math.max(-1, Math.min(1, ny)))
  }
  const onPointerLeave = () => {
    target.set(0, 0)
    hovered = false
  }
  const onPointerDown = () => {
    if (hovered) pulse = 1
  }
  const onScroll = () => {
    const r = hero.getBoundingClientRect()
    scrollP = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)))
  }
  const finePointer = window.matchMedia('(hover: hover)').matches
  if (finePointer && !reduceMotion) {
    hero.addEventListener('pointermove', onPointerMove)
    hero.addEventListener('pointerleave', onPointerLeave)
    hero.addEventListener('pointerdown', onPointerDown)
  }
  if (!reduceMotion) window.addEventListener('scroll', onScroll, { passive: true })

  /* ---------- Animation loop (paused offscreen) ---------- */
  const clock = new Clock()
  const startAt = performance.now()
  let raf = 0
  let visible = true
  let hoverScale = 1
  let isDarkTheme = false

  function render() {
    raf = 0
    const t = reduceMotion ? 2 : (performance.now() - startAt) / 1000
    const dt = Math.min(0.05, clock.getDelta())
    const k = (rate: number) => Math.min(1, dt * rate)

    const grow = reduceMotion ? 1 : easeOutCubic((t - 0.08) / 1.05)
    hoverScale += ((hovered ? 1.03 : 1) + pulse * 0.025 - hoverScale) * k(3.5)
    body.scale.setScalar(Math.max(0.001, grow * hoverScale))

    pointer.lerp(target, k(3))
    pulse = Math.max(0, pulse - dt * 1.4)

    // Slow sway around the logo's angle, a lean toward the pointer, the ring breathing in its plane
    const sway = reduceMotion ? 0 : Math.sin(t * 0.32) * 0.12
    body.position.y = Math.sin(t * 0.65) * 0.045
    body.rotation.y = sway + pointer.x * 0.22
    body.rotation.x = -pointer.y * 0.12
    ring.rotation.x = reduceMotion ? 0 : Math.sin(t * 0.5) * 0.08
    ring.rotation.y = reduceMotion ? 0 : Math.cos(t * 0.42) * 0.08

    // Key light follows the pointer a little
    sun.position.set(-3 + pointer.x * 2.2, 6 + pointer.y * 1.5, 6)

    // Scroll drift
    camera.position.y = -scrollP * 1.2
    const baseExposure = isDarkTheme ? 1.08 : 1.02
    renderer.toneMappingExposure = baseExposure * (1 - scrollP * 0.25) + 0.08

    renderer.render(scene, camera)
    if (visible && !reduceMotion) raf = requestAnimationFrame(render)
  }

  function wake() {
    if (!raf && visible) {
      clock.getDelta()
      raf = requestAnimationFrame(render)
    }
  }

  const ro = new ResizeObserver(() => {
    frame()
    if (reduceMotion) wake()
  })
  ro.observe(host)

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) wake()
    else if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
  })
  io.observe(host)

  /* ---------- Theme sync: the mark inverts with the page, like the logo ---------- */
  function applyTheme() {
    isDarkTheme = document.documentElement.getAttribute('data-theme') === 'dark'
    const c = isDarkTheme ? PALETTE.dark : PALETTE.light
    paperMat.color.set(c.paper)
    inkMat.color.set(c.ink)
    discMat.color.set(c.disc)
    ringMat.color.set(c.ring)
    discMat.emissive.set(c.glow)
    discMat.emissiveIntensity = isDarkTheme ? 0.32 : 0
    inkMat.emissive.set(c.glow)
    inkMat.emissiveIntensity = isDarkTheme ? 0.06 : 0

    ambient.intensity = isDarkTheme ? 0.34 : 0.42
    hemi.intensity = isDarkTheme ? 0.62 : 0.72
    sun.intensity = isDarkTheme ? 2.4 : 2.2
    rimLight.intensity = isDarkTheme ? 0.6 : 0.4
    haloMat.opacity = isDarkTheme ? 0.5 : 0
    wake()
  }
  const themeObserver = new MutationObserver(applyTheme)
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  applyTheme()

  return {
    destroy() {
      if (raf) cancelAnimationFrame(raf)
      themeObserver.disconnect()
      io.disconnect()
      ro.disconnect()
      hero.removeEventListener('pointermove', onPointerMove)
      hero.removeEventListener('pointerleave', onPointerLeave)
      hero.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('scroll', onScroll)
      geometries.forEach((g) => g.dispose())
      ;[paperMat, inkMat, discMat, ringMat, haloMat].forEach((m) => m.dispose())
      haloTex.dispose()
      envMap.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
