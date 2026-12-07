import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  Clock,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  RingGeometry,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/**
 * Hero scene: a smooth Saturn-inspired planet with flat multi-band concentric
 * rings (Cassini & Encke gaps), real planetary oblateness and tilt, and
 * full depth occlusion so the back half of the ring disappears behind the globe.
 * Theme-aware textures ensure crisp editorial contrast in both light and dark modes.
 * With `journey` (the intro page) the scene runs on a fixed full-screen stage: while the
 * pinned hero scrolls by, the planet grows, turns its rings open, spins and rises; after
 * it, the planet travels down the whole page, landing on each section's slot and tucking
 * toward the right edge between them (see `render`).
 */

const INNER_R = 1.28
const OUTER_R = 2.38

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

function createSaturnSurfaceTexture(dark: boolean): CanvasTexture {
  const w = 1024
  const h = 512
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createLinearGradient(0, 0, 0, h)
  const stops: Array<[number, string]> = dark
    ? [
        [0.0, '#625447'],
        [0.12, '#86725c'],
        [0.24, '#b39670'],
        [0.36, '#d3b88c'],
        [0.45, '#e8d2ab'],
        [0.5, '#f2e1c2'],
        [0.56, '#e3cb9f'],
        [0.68, '#be9f74'],
        [0.8, '#937b5f'],
        [0.91, '#756352'],
        [1.0, '#5a4d41'],
      ]
    : [
        [0.0, '#4f4338'],
        [0.11, '#685849'],
        [0.23, '#8d7255'],
        [0.35, '#ad8d66'],
        [0.45, '#c6a57a'],
        [0.5, '#d8bc90'],
        [0.56, '#c7a77c'],
        [0.67, '#9f815d'],
        [0.79, '#836a50'],
        [0.9, '#625344'],
        [1.0, '#4b4036'],
      ]

  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color)
  }
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Subtle laminar atmospheric bands (smooth horizontal belts, zero lumpy noise)
  const belts: Array<[number, number, string, number]> = [
    [0.17, 0.018, dark ? '#f5ebd8' : '#2e251d', 0.08],
    [0.28, 0.012, dark ? '#4b3f33' : '#f2dfc2', 0.07],
    [0.39, 0.02, dark ? '#fff6e4' : '#3d3126', 0.07],
    [0.49, 0.028, '#fff7e8', dark ? 0.14 : 0.11],
    [0.61, 0.016, dark ? '#564739' : '#3a2f25', 0.08],
    [0.72, 0.014, dark ? '#e8d3ae' : '#e8d0aa', 0.06],
    [0.83, 0.02, dark ? '#4b3e32' : '#2b221a', 0.08],
  ]
  for (const [cy, bandH, col, alpha] of belts) {
    const y0 = (cy - bandH) * h
    const y1 = (cy + bandH) * h
    const bandGrad = ctx.createLinearGradient(0, y0, 0, y1)
    const c = new Color(col)
    const rgb = `${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}`
    bandGrad.addColorStop(0, `rgba(${rgb}, 0)`)
    bandGrad.addColorStop(0.5, `rgba(${rgb}, ${alpha})`)
    bandGrad.addColorStop(1, `rgba(${rgb}, 0)`)
    ctx.fillStyle = bandGrad
    ctx.fillRect(0, y0, w, y1 - y0)
  }

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function createSaturnRingTexture(dark: boolean): CanvasTexture {
  const w = 512
  const h = 8
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(w, h)
  const data = img.data

  const c1 = new Color(dark ? '#9c8669' : '#574839')
  const c2 = new Color(dark ? '#edd9b8' : '#9c8162')
  const c3 = new Color(dark ? '#f7ecd6' : '#c0a27a')
  const c4 = new Color(dark ? '#d9be94' : '#7a644e')
  const tmp = new Color()

  for (let x = 0; x < w; x++) {
    const u = x / (w - 1)
    let alpha = 0

    // Concentric ringlets mimic real Cassini Saturn ring optical depth
    const fineRipple = 0.5 + 0.5 * Math.sin(u * 190) * Math.cos(u * 73)

    if (u >= 0.02 && u < 0.18) {
      // Faint inner C-ring
      const t = (u - 0.02) / 0.16
      alpha = (0.14 + 0.18 * Math.sin(t * Math.PI * 0.85)) * (0.88 + 0.12 * fineRipple)
      tmp.lerpColors(c1, c4, t * 0.6)
    } else if (u >= 0.18 && u < 0.585) {
      // Dense luminous B-ring
      const t = (u - 0.18) / 0.405
      const groove = 0.9 + 0.1 * Math.sin(t * 28)
      alpha = (0.76 + 0.18 * Math.sin(t * Math.PI)) * groove * (0.94 + 0.06 * fineRipple)
      tmp.lerpColors(c2, c3, 0.35 + 0.65 * Math.sin(t * Math.PI))
    } else if (u >= 0.585 && u < 0.66) {
      // Cassini Division gap
      const t = (u - 0.585) / 0.075
      const edgeFade = t < 0.15 ? 1 - t / 0.15 : t > 0.85 ? (t - 0.85) / 0.15 : 0
      alpha = 0.03 + 0.18 * edgeFade
      tmp.copy(c1)
    } else if (u >= 0.66 && u < 0.925) {
      // Medium A-ring with narrow Encke gap around u = 0.845
      const t = (u - 0.66) / 0.265
      const enckeDist = Math.abs(u - 0.848)
      const encke = enckeDist < 0.011 ? enckeDist / 0.011 : 1
      alpha = (0.54 + 0.18 * Math.sin(t * Math.PI)) * encke * (0.92 + 0.08 * fineRipple)
      tmp.lerpColors(c4, c2, 0.4 + 0.4 * Math.sin(t * Math.PI))
    } else if (u >= 0.955 && u <= 0.985) {
      // Outer F-ring hair-line
      const t = (u - 0.955) / 0.03
      alpha = 0.34 * Math.sin(t * Math.PI)
      tmp.copy(c3)
    }

    const rByte = Math.round(tmp.r * 255)
    const gByte = Math.round(tmp.g * 255)
    const bByte = Math.round(tmp.b * 255)
    const aByte = Math.max(0, Math.min(255, Math.round(alpha * 255)))

    for (let y = 0; y < h; y++) {
      const idx = (y * w + x) * 4
      data[idx] = rByte
      data[idx + 1] = gByte
      data[idx + 2] = bByte
      data[idx + 3] = aByte
    }
  }

  ctx.putImageData(img, 0, 0)
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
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

  /* ---------- Lighting: sculpted Saturn key + warm rim fill ---------- */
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
  const tiltGroup = new Group() // authentic planetary axial tilt shared by globe & equatorial ring
  tiltGroup.rotation.set(0.38, 0, -0.34)
  body.add(tiltGroup)

  /* ---------- Subtle dark-mode backdrop glow (kept minimal in light mode) ---------- */
  const haloTex = radialTexture([
    [0, 'rgba(255, 218, 168, 0.36)'],
    [0.5, 'rgba(255, 224, 185, 0.10)'],
    [1, 'rgba(255, 236, 214, 0)'],
  ])
  const haloMat = new SpriteMaterial({
    map: haloTex,
    depthWrite: false,
    transparent: true,
    opacity: 0.12,
  })
  const halo = new Sprite(haloMat)
  halo.scale.setScalar(6.0)
  halo.position.z = -2.2
  world.add(halo)

  /* ---------- Smooth opaque Saturn globe (occludes back of ring via depthWrite) ---------- */
  const lightSurfaceTex = createSaturnSurfaceTexture(false)
  const darkSurfaceTex = createSaturnSurfaceTexture(true)
  const planetGeo = new SphereGeometry(1, small ? 64 : 96, small ? 48 : 72)
  const planetMat = new MeshStandardMaterial({
    map: lightSurfaceTex,
    roughness: 0.84,
    metalness: 0.02,
    envMapIntensity: 0.25,
    transparent: false,
    depthWrite: true,
    depthTest: true,
  })
  const planet = new Mesh(planetGeo, planetMat)
  planet.scale.set(1, 0.915, 1) // authentic Saturn polar flattening
  planet.renderOrder = 1
  tiltGroup.add(planet)

  /* ---------- Flat concentric Saturn ring system with radial UV & Cassini division ---------- */
  const lightRingTex = createSaturnRingTexture(false)
  const darkRingTex = createSaturnRingTexture(true)
  const ringGeo = new RingGeometry(INNER_R, OUTER_R, small ? 96 : 160, 1)
  const posAttr = ringGeo.attributes.position
  const uvAttr = ringGeo.attributes.uv
  for (let i = 0; i < posAttr.count; i++) {
    const r = Math.hypot(posAttr.getX(i), posAttr.getY(i))
    const u = Math.min(1, Math.max(0, (r - INNER_R) / (OUTER_R - INNER_R)))
    uvAttr.setXY(i, u, 0.5)
  }
  uvAttr.needsUpdate = true

  const ringMat = new MeshStandardMaterial({
    map: lightRingTex,
    emissiveMap: lightRingTex,
    emissive: new Color('#ffffff'),
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 0.96,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.2,
    side: DoubleSide,
    depthTest: true,
    depthWrite: false,
    alphaTest: 0.01,
  })
  const ring = new Mesh(ringGeo, ringMat)
  ring.rotation.x = Math.PI / 2
  ring.renderOrder = 2
  tiltGroup.add(ring)

  /* ---------- Framing ---------- */
  const OBJ_W = OUTER_R * 2 + 0.16
  const OBJ_H = 2.65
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
      planet.rotation.y = spin + scrollEased * 0.003
      tiltGroup.rotation.x = 0.38 + pose.lead * 0.42 - pose.sway * 0.1
      tiltGroup.rotation.z = -0.34 + pose.lead * 0.22 + pose.sway * 0.18
      body.position.y = Math.sin(t * 0.65) * 0.045 + pose.lift
      renderer.toneMappingExposure = baseExposure + 0.08 + pose.lead * 0.06
    } else {
      body.scale.setScalar(Math.max(0.001, grow * hoverScale))
      planet.rotation.y = spin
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
    planetMat.map = isDarkTheme ? darkSurfaceTex : lightSurfaceTex
    planetMat.needsUpdate = true

    const activeRingTex = isDarkTheme ? darkRingTex : lightRingTex
    ringMat.map = activeRingTex
    ringMat.emissiveMap = activeRingTex
    ringMat.emissiveIntensity = isDarkTheme ? 0.36 : 0.22
    ringMat.needsUpdate = true

    ambient.intensity = isDarkTheme ? 0.34 : 0.42
    hemi.intensity = isDarkTheme ? 0.62 : 0.72
    sun.intensity = isDarkTheme ? 2.45 : 2.25
    rimLight.intensity = isDarkTheme ? 0.6 : 0.4
    haloMat.opacity = isDarkTheme ? 0.42 : 0.06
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
      planetMat.dispose()
      ringMat.dispose()
      haloMat.dispose()
      lightSurfaceTex.dispose()
      darkSurfaceTex.dispose()
      lightRingTex.dispose()
      darkRingTex.dispose()
      haloTex.dispose()
      envMap.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
