import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * Hero scene: the IGNO planet, drawn from the logo rather than from astronomy.
 * The globe is the logo's portal disc (one smooth ink sphere, no bands), the ring is
 * the logo's thin portal ring, and three stair blocks, low to high like the logo's
 * steps, climb around it as it turns. Light mode is ink on paper; dark mode flips to
 * paper on ink and the globe glows with the site's warm morning light.
 * Used by the workstation's job-family picker (the intro page is the flat logo, animated
 * in CSS).
 */

const GLOBE_R = 1
const RING_R = 1.55 // the logo's ring stands clear of its disc
const RING_TUBE = 0.026
const STEP_W = 0.22
const STEP_HEIGHTS = [0.16, 0.3, 0.44] // the three steps, low to high
const STEP_GAP = 0.24 // radians between steps along the ring
/** Resting orbit turn: the steps rise low to high along the upper left of the ring, climbing as in the logo. */
const STEPS_REST = STEP_GAP - (Math.PI + 0.5)

/** Ink and paper per theme, as in the logo (dark mode flips them). */
const PALETTE = {
  light: { globe: '#1d1d1f', ink: '#1d1d1f', glow: '#000000', haloOpacity: 0.2 },
  dark: { globe: '#f2f2f4', ink: '#e6e6ea', glow: '#ffffff', haloOpacity: 0.5 },
}

type SceneHandle = { destroy: () => void }

export interface SceneLayout {
  /** Element inside `hero` the object stands behind. null places it at `at`. */
  anchor?: string | null
  /** Object width in px (ring included). Default: 29% of the canvas, at most 420. */
  width?: number
  /** Fit the object width to the anchor box width when an anchor element is present. */
  fitAnchor?: boolean
  /** Object centre as fractions of the canvas when there is no anchor (default 0.7, 0.4). */
  at?: [number, number]
  /** Object centre as fractions of the anchor's box. Without it the object sits up and to the right of the anchor. */
  anchorAt?: [number, number]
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

/** 0 to 1 as `p` runs from `a` to `b`, clamped. */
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

  /* ---------- Lighting: warm morning key from the upper right + warm rim fill ---------- */
  const ambient = new AmbientLight(0xffffff, 0.36)
  scene.add(ambient)
  const hemi = new HemisphereLight(0xf5f5f7, 0x3a3a3e, 0.65)
  scene.add(hemi)
  const sun = new DirectionalLight('#ffffff', 2.3)
  sun.position.set(5, 3.5, 6.5)
  scene.add(sun)
  const rimLight = new DirectionalLight('#e6e6ea', 0.5)
  rimLight.position.set(-5, -2, -4)
  scene.add(rimLight)

  const world = new Group() // placed and scaled by frame()
  scene.add(world)
  const body = new Group() // gentle float & pointer tilt
  world.add(body)
  const tiltGroup = new Group() // tilt shared by the globe and its ring
  tiltGroup.rotation.set(0.38, 0, -0.34)
  body.add(tiltGroup)

  /* ---------- Morning light behind the planet (warm, as the site's key light) ---------- */
  const haloTex = radialTexture([
    [0, 'rgba(255, 207, 143, 0.55)'],
    [0.45, 'rgba(255, 214, 160, 0.16)'],
    [1, 'rgba(255, 236, 214, 0)'],
  ])
  const haloMat = new SpriteMaterial({ map: haloTex, depthWrite: false, transparent: true, opacity: 0.2 })
  const halo = new Sprite(haloMat)
  halo.scale.setScalar(4.6)
  halo.position.z = -2.2
  world.add(halo)

  /* ---------- The globe: the logo's portal disc as a sphere ---------- */
  const planetGeo = new SphereGeometry(GLOBE_R, small ? 64 : 96, small ? 48 : 72)
  // Matte, so it reads as the logo's flat ink disc rather than a glossy ball
  const planetMat = new MeshStandardMaterial({ roughness: 0.7, metalness: 0, envMapIntensity: 0.22 })
  const planet = new Mesh(planetGeo, planetMat)
  tiltGroup.add(planet)

  /* ---------- The orbit: the portal ring and three steps climbing around it ---------- */
  const orbit = new Group() // lies in the tilt group's XZ plane; turns about its normal
  tiltGroup.add(orbit)
  const inkMat = new MeshStandardMaterial({ roughness: 0.55, metalness: 0, envMapIntensity: 0.3 })
  const ringGeo = new TorusGeometry(RING_R, RING_TUBE, 12, small ? 160 : 240)
  const ring = new Mesh(ringGeo, inkMat)
  ring.rotation.x = Math.PI / 2
  orbit.add(ring)

  const stepGeos = STEP_HEIGHTS.map((h) => new RoundedBoxGeometry(STEP_W, h, STEP_W, 3, 0.025))
  stepGeos.forEach((geo, i) => {
    const step = new Mesh(geo, inkMat)
    const angle = i * STEP_GAP
    step.position.set(Math.cos(angle) * RING_R, STEP_HEIGHTS[i] / 2, Math.sin(angle) * RING_R)
    step.rotation.y = -angle
    orbit.add(step)
  })

  /* ---------- Framing ---------- */
  const OBJ_W = (RING_R + STEP_W) * 2 + 0.5 // a little air around the ring
  const OBJ_H = 2.4
  const anchorEl = anchorSelector ? hero.querySelector<HTMLElement>(anchorSelector) : null
  let worldPerPx = 0.01

  /** Puts the object's centre at (x, y) px in the stage, `pxW` px wide. */
  function place(x: number, y: number, pxW: number) {
    const w = host.clientWidth || 1
    const h = host.clientHeight || 1
    world.scale.setScalar((pxW * worldPerPx) / OBJ_W)
    world.position.set((x - w / 2) * worldPerPx, -(y - h / 2) * worldPerPx, 0)
  }

  function frame() {
    const w = host.clientWidth || 1
    const h = host.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z
    worldPerPx = (halfH * 2) / h

    const hr = host.getBoundingClientRect()
    const ar = anchorEl?.getBoundingClientRect()
    const wide = w > 1080
    const targetPxW =
      ar && fitAnchor
        ? ar.width
        : fixedWidth ?? (wide ? Math.min(440, w * 0.3) : Math.min(280, w * 0.68))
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
    place(ax, ay, targetPxW)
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
  // A gentle drift as the host scrolls away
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
  // three's Clock is deprecated (it warns in the console), and getDelta() is all this needed.
  let lastFrameAt = performance.now()
  const frameDelta = () => {
    const now = performance.now()
    const seconds = (now - lastFrameAt) / 1000
    lastFrameAt = now
    return seconds
  }
  const startAt = performance.now()
  let raf = 0
  let visible = true
  let hoverScale = 1
  let isDarkTheme = false
  let spin = 0

  function render() {
    raf = 0
    const t = reduceMotion ? 2 : (performance.now() - startAt) / 1000
    const dt = Math.min(0.05, frameDelta())
    const k = (rate: number) => Math.min(1, dt * rate)

    const grow = reduceMotion ? 1 : easeOutCubic((t - 0.08) / 1.05)
    hoverScale += ((hovered ? 1.03 : 1) + pulse * 0.025 - hoverScale) * k(3.5)
    pointer.lerp(target, k(3))
    pulse = Math.max(0, pulse - dt * 1.4)
    if (!reduceMotion) spin += dt * 0.09
    const baseExposure = isDarkTheme ? 1.08 : 1.02

    body.scale.setScalar(Math.max(0.001, grow * hoverScale))
    orbit.rotation.y = STEPS_REST - spin * 2
    body.position.y = Math.sin(t * 0.65) * 0.045
    // Scroll drift
    camera.position.y = -scrollP * 1.2
    renderer.toneMappingExposure = baseExposure * (1 - scrollP * 0.25) + 0.08
    body.rotation.y = pointer.x * 0.14
    body.rotation.x = -pointer.y * 0.11

    // Sunlight tracks pointer subtly while maintaining crisp crescent shading
    sun.position.set(5 + pointer.x * 2.2, 3.5 + pointer.y * 1.5, 6.5)

    renderer.render(scene, camera)
    if (visible && !reduceMotion) raf = requestAnimationFrame(render)
  }

  function wake() {
    if (!raf && visible) {
      lastFrameAt = performance.now() // the pause must not land in the next frame's delta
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

  /* ---------- Theme sync: clear contrast on both Ivory light mode and Dark paper ---------- */
  function applyTheme() {
    isDarkTheme = document.documentElement.getAttribute('data-theme') === 'dark'
    const c = isDarkTheme ? PALETTE.dark : PALETTE.light
    planetMat.color.set(c.globe)
    planetMat.emissive.set(c.glow)
    planetMat.emissiveIntensity = isDarkTheme ? 0.3 : 0
    inkMat.color.set(c.ink)
    inkMat.emissive.set(c.glow)
    inkMat.emissiveIntensity = isDarkTheme ? 0.08 : 0

    // Light mode keeps the fill low so the ink stays near the logo's black
    ambient.intensity = isDarkTheme ? 0.34 : 0.16
    hemi.intensity = isDarkTheme ? 0.62 : 0.32
    sun.intensity = isDarkTheme ? 2.45 : 1.8
    rimLight.intensity = isDarkTheme ? 0.6 : 0.55
    haloMat.opacity = c.haloOpacity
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
      planetGeo.dispose()
      ringGeo.dispose()
      stepGeos.forEach((geo) => geo.dispose())
      planetMat.dispose()
      inkMat.dispose()
      haloMat.dispose()
      haloTex.dispose()
      envMap.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
