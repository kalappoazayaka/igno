import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  Clock,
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
 * With `journey` (the intro page) the scene runs on a fixed full-screen stage: while the
 * pinned hero scrolls by, the planet grows, turns its rings open, spins and rises; after
 * it, the planet travels down the whole page, landing on each section's slot and tucking
 * toward the right edge between them (see `render`).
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
  light: { globe: '#171614', ink: '#1d1b19', glow: '#000000', haloOpacity: 0.2 },
  dark: { globe: '#f3eadb', ink: '#e9e1d4', glow: '#ffcf8f', haloOpacity: 0.5 },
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
  /**
   * Intro page only: selector of the landing slots, in page order. Turns on the pinned-hero
   * choreography and the travel through the page; `host` must then be a fixed full-screen stage
   * and `anchor` the hero's slot.
   */
  journey?: string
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
function segment(p: number, a: number, b: number) {
  return Math.min(1, Math.max(0, (p - a) / (b - a)))
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function smoothstep(t: number) {
  return t * t * (3 - 2 * t)
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)
}

/**
 * @param host   element the canvas fills
 * @param hero   section that drives pointer and scroll
 */
export function mountHeroScene(host: HTMLElement, hero: HTMLElement, layout: SceneLayout = {}): SceneHandle | null {
  const { anchor: anchorSelector = null, width: fixedWidth, fitAnchor = false, at = [0.7, 0.4], anchorAt, journey } = layout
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
  const hemi = new HemisphereLight(0xf6efe4, 0x4e4237, 0.65)
  scene.add(hemi)
  const sun = new DirectionalLight('#fff4e2', 2.3)
  sun.position.set(5, 3.5, 6.5)
  scene.add(sun)
  const rimLight = new DirectionalLight('#ffe4bd', 0.5)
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
  const story = Boolean(journey && anchorEl)
  const slots = story ? Array.from(document.querySelectorAll<HTMLElement>(journey!)) : []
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
    if (story) return // placed every frame in render()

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

  /** Centre and width of an element, in stage px. */
  function box(el: HTMLElement) {
    const hr = host.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    return { x: r.left - hr.left + r.width / 2, y: r.top - hr.top + r.height / 2, w: r.width }
  }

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
  // Without a journey (guidebook cover, track picker): a gentle drift as the host scrolls away
  const onScroll = () => {
    if (story) {
      if (reduceMotion) wake() // the planet still has to follow the hero out of view
      return
    }
    const r = hero.getBoundingClientRect()
    scrollP = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)))
  }
  const finePointer = window.matchMedia('(hover: hover)').matches
  if (finePointer && !reduceMotion) {
    hero.addEventListener('pointermove', onPointerMove)
    hero.addEventListener('pointerleave', onPointerLeave)
    hero.addEventListener('pointerdown', onPointerDown)
  }
  if (!reduceMotion || story) window.addEventListener('scroll', onScroll, { passive: true })

  /* ---------- Animation loop (paused offscreen) ---------- */
  const clock = new Clock()
  const startAt = performance.now()
  let raf = 0
  let visible = true
  let hoverScale = 1
  let isDarkTheme = false
  let spin = 0
  let scrollEased = window.scrollY

  /**
   * The intro's scroll story. Returns where the object goes and how it is posed.
   * In the hero (pinned): `lead` grows it, opens the rings and lifts it; `settle` eases back.
   * After the hero: slot to slot, by scroll. Slot i is "reached" when its centre crosses the
   * focus line (45% down the screen); in between, the object glides from one to the next,
   * shrinking and tucking toward the right edge so it crosses as little content as it can.
   */
  function storyPose(sy: number) {
    const vw = host.clientWidth || 1
    const vh = host.clientHeight || 1
    const heroR = hero.getBoundingClientRect()
    const heroTop = heroR.top + window.scrollY
    const travel = Math.max(1, heroR.height - vh)
    const hp = reduceMotion ? 0 : Math.min(1, Math.max(0, (sy - heroTop) / travel))
    const zoomMax = small ? 0.4 : 0.55
    let lead = easeInOutCubic(segment(hp, 0, 0.62))
    const settle = easeInOutCubic(segment(hp, 0.62, 1))
    const heroBox = box(anchorEl!)
    const pose = { x: heroBox.x, y: heroBox.y, w: heroBox.w, zoom: 1 + lead * zoomMax - settle * 0.08, lift: lead * 0.42, lead, sway: 0 }

    const pinEnd = heroTop + heroR.height - vh
    if (reduceMotion || !slots.length || sy <= pinEnd) return pose

    // Past the hero: travel. Box 0 is the hero slot at its final size.
    const focus = vh * 0.45
    const maxScroll = Math.max(pinEnd + 1, document.documentElement.scrollHeight - vh)
    const boxes = [{ ...heroBox, w: heroBox.w * (1 + zoomMax - 0.08) }]
    const reach = [pinEnd]
    for (const el of slots) {
      const b = box(el)
      boxes.push(b)
      const at = Math.min(maxScroll, b.y + window.scrollY - focus)
      reach.push(Math.max(reach[reach.length - 1] + 1, at))
    }
    let i = 0
    while (i < reach.length - 1 && sy >= reach[i + 1]) i++
    lead = 1
    if (i === reach.length - 1) {
      return { x: boxes[i].x, y: boxes[i].y, w: boxes[i].w, zoom: 1, lift: 0, lead, sway: 0 }
    }
    const tt = (sy - reach[i]) / (reach[i + 1] - reach[i])
    const e = smoothstep(tt)
    // Leaving the hero, it shrinks and heads right early, clear of the hero's closing line
    const eSide = i === 0 ? easeOutCubic(tt) : e
    const bump = i > 0 ? Math.sin(Math.PI * tt) : 0
    let w = lerp(boxes[i].w, boxes[i + 1].w, eSide) * (1 - 0.5 * bump)
    let x = lerp(boxes[i].x, boxes[i + 1].x, eSide)
    x = lerp(x, vw - w * 0.15, bump * 0.9) // tuck into the right edge between sections
    w = Math.max(1, w)
    return {
      x,
      y: lerp(boxes[i].y, boxes[i + 1].y, e),
      w,
      zoom: 1,
      lift: i === 0 ? lerp(0.42, 0, e) : 0,
      lead,
      sway: Math.sin(Math.PI * tt),
    }
  }

  function render() {
    raf = 0
    const t = reduceMotion ? 2 : (performance.now() - startAt) / 1000
    const dt = Math.min(0.05, clock.getDelta())
    const k = (rate: number) => Math.min(1, dt * rate)

    const grow = reduceMotion ? 1 : easeOutCubic((t - 0.08) / 1.05)
    hoverScale += ((hovered ? 1.03 : 1) + pulse * 0.025 - hoverScale) * k(3.5)
    pointer.lerp(target, k(3))
    pulse = Math.max(0, pulse - dt * 1.4)
    if (!reduceMotion) spin += dt * 0.09
    const baseExposure = isDarkTheme ? 1.08 : 1.02

    if (story) {
      // Smoothed scroll so wheel steps glide; positions come from the live layout
      scrollEased = reduceMotion ? window.scrollY : scrollEased + (window.scrollY - scrollEased) * k(9)
      const pose = storyPose(scrollEased)
      place(pose.x, pose.y, pose.w)
      body.scale.setScalar(Math.max(0.001, grow * hoverScale * pose.zoom))
      // Scrolling turns the ring; the steps climb round it, highest step leading
      orbit.rotation.y = STEPS_REST - (spin * 2 + scrollEased * 0.003)
      tiltGroup.rotation.x = 0.38 + pose.lead * 0.42 - pose.sway * 0.1
      tiltGroup.rotation.z = -0.34 + pose.lead * 0.22 + pose.sway * 0.18
      body.position.y = Math.sin(t * 0.65) * 0.045 + pose.lift
      renderer.toneMappingExposure = baseExposure + 0.08 + pose.lead * 0.06
    } else {
      body.scale.setScalar(Math.max(0.001, grow * hoverScale))
      orbit.rotation.y = STEPS_REST - spin * 2
      body.position.y = Math.sin(t * 0.65) * 0.045
      // Scroll drift
      camera.position.y = -scrollP * 1.2
      renderer.toneMappingExposure = baseExposure * (1 - scrollP * 0.25) + 0.08
    }
    body.rotation.y = pointer.x * 0.14
    body.rotation.x = -pointer.y * 0.11

    // Sunlight tracks pointer subtly while maintaining crisp crescent shading
    sun.position.set(5 + pointer.x * 2.2, 3.5 + pointer.y * 1.5, 6.5)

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
