import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  Clock,
  Color,
  DirectionalLight,
  EdgesGeometry,
  BoxGeometry,
  LineBasicMaterial,
  LineSegments,
  FrontSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Raycaster,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Box3,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/**
 * Hero scene: a glass staircase that climbs toward a dark sphere inside a lit ring.
 * It is the brand idea (one step at a time, toward the first day) staged in light,
 * drawn behind the hero copy. The 2D logo itself is untouched.
 *
 * Interaction: the pointer turns the staircase a little and moves the morning light,
 * hovering a step lifts it, scrolling past the hero settles the scene.
 */

const STEP_COUNT = 5
const IVORY = new Color('#fdfbf7')
const WARM = new Color('#ffd9a3')
const CHARCOAL = new Color('#141414')

type SceneHandle = { destroy: () => void }

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)
}

function lightPoolTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255, 214, 160, 0.85)')
  g.addColorStop(0.45, 'rgba(255, 224, 186, 0.28)')
  g.addColorStop(1, 'rgba(255, 236, 214, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  return tex
}

/**
 * @param host   element the canvas fills
 * @param hero   section that drives pointer and scroll
 * @param anchorSelector element inside `hero` the object stands behind; null centres it on the right
 */
export function mountHeroScene(
  host: HTMLElement,
  hero: HTMLElement,
  anchorSelector: string | null = '.hero-preview',
): SceneHandle | null {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const small = window.matchMedia('(max-width: 800px)').matches

  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    return null
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  renderer.domElement.setAttribute('aria-hidden', 'true')
  host.appendChild(renderer.domElement)

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = envMap

  const camera = new PerspectiveCamera(30, 1, 0.1, 100)

  /* ---------- lights: a warm morning key, a cool sky fill, a glow in the ring ---------- */
  scene.add(new AmbientLight(0xffffff, 0.25))
  scene.add(new HemisphereLight(0xf4f1ec, 0xd8cfc2, 0.6))

  const sun = new DirectionalLight(WARM, 2.6)
  sun.position.set(5, 9, 6)
  sun.castShadow = true
  sun.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024)
  sun.shadow.camera.left = -8
  sun.shadow.camera.right = 8
  sun.shadow.camera.top = 8
  sun.shadow.camera.bottom = -8
  sun.shadow.radius = 6
  sun.shadow.bias = -0.0008
  scene.add(sun)
  scene.add(sun.target)

  /* ---------- the staircase ---------- */
  const world = new Group()
  scene.add(world)

  const stairs = new Group()
  world.add(stairs)

  // Frosted glass: a translucent warm body, a clear coat that catches the light, bright edges
  const glass = new MeshPhysicalMaterial({
    color: new Color('#ece2d3'),
    metalness: 0,
    roughness: 0.16,
    transparent: true,
    opacity: 0.55,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.6,
    side: FrontSide,
  })
  const edgeMat = new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
  const edgeShade = new LineBasicMaterial({ color: 0x8d8a84, transparent: true, opacity: 0.5 })

  const stepW = 0.92
  const stepD = 1.5
  const rise = 0.56
  const steps: { mesh: Mesh; baseY: number; height: number; lift: number }[] = []
  for (let i = 0; i < STEP_COUNT; i += 1) {
    const height = rise * (i + 1)
    const geo = new RoundedBoxGeometry(stepW, height, stepD, 4, 0.06)
    const mesh = new Mesh(geo, glass)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.position.set(i * (stepW + 0.05), height / 2, 0)
    // crisp outline: a white lit edge and a faint grey one just inside it
    const edges = new EdgesGeometry(new BoxGeometry(stepW, height, stepD))
    mesh.add(new LineSegments(edges, edgeMat))
    const inner = new LineSegments(edges, edgeShade)
    inner.scale.setScalar(0.985)
    mesh.add(inner)
    mesh.userData.index = i
    stairs.add(mesh)
    steps.push({ mesh, baseY: height / 2, height, lift: 0 })
  }
  const stairsWidth = STEP_COUNT * (stepW + 0.05)
  stairs.position.x = -stairsWidth / 2

  /* ---------- the portal: a dark sphere inside a lit ring, above the last step ---------- */
  const portal = new Group()
  portal.position.set(stairsWidth / 2 + 0.55, rise * STEP_COUNT + 1.25, -0.2)
  world.add(portal)

  const sphere = new Mesh(
    new SphereGeometry(0.78, 64, 48),
    new MeshPhysicalMaterial({
      color: CHARCOAL,
      roughness: 0.32,
      metalness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.9,
    }),
  )
  sphere.castShadow = true
  portal.add(sphere)

  const ringMat = new MeshPhysicalMaterial({
    color: new Color('#f6efe4'),
    emissive: WARM,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.2,
  })
  const ring = new Mesh(new TorusGeometry(1.08, 0.028, 24, 160), ringMat)
  portal.add(ring)

  const glow = new PointLight(WARM, 9, 9, 1.6)
  glow.position.set(-0.4, -0.2, 0.9)
  portal.add(glow)

  /* ---------- floor: soft shadow catcher and a pool of warm light ---------- */
  const shadowMat = new ShadowMaterial({ opacity: 0.14 })
  const floor = new Mesh(new PlaneGeometry(40, 40), shadowMat)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  world.add(floor)

  const wall = new Mesh(new PlaneGeometry(40, 20), new ShadowMaterial({ opacity: 0.05 }))
  wall.position.set(0, 10, -2.2)
  wall.receiveShadow = true
  world.add(wall)

  // Window blinds between the sun and the stairs: never drawn, only their striped shadow lands
  const blinds = new Group()
  const slatMat = new MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  for (let k = 0; k < 9; k += 1) {
    const slat = new Mesh(new BoxGeometry(14, 0.16, 0.02), slatMat)
    slat.position.y = k * 0.42
    slat.castShadow = true
    blinds.add(slat)
  }
  scene.add(blinds)

  const pool = new Mesh(
    new PlaneGeometry(9, 6),
    new MeshBasicMaterial({ map: lightPoolTexture(), transparent: true, depthWrite: false }),
  )
  pool.rotation.x = -Math.PI / 2
  pool.position.set(0.6, 0.002, 0.4)
  world.add(pool)

  world.rotation.y = -0.52

  /* ---------- framing: the object stands behind the top-right corner of the email card,
       so the glass card overlaps its lower half on every screen size ---------- */
  world.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(stairs).union(new Box3().setFromObject(portal))
  const objectCenter = bounds.getCenter(new Vector3())
  const objectSize = bounds.getSize(new Vector3())
  const CAM_Y = 3
  const anchorEl = anchorSelector ? hero.querySelector<HTMLElement>(anchorSelector) : null

  function frame() {
    const w = host.clientWidth || 1
    const h = host.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = 30
    camera.position.set(0, CAM_Y, 15)
    camera.lookAt(0, CAM_Y - 1, 0)
    camera.updateProjectionMatrix()

    const hr = host.getBoundingClientRect()
    const ar = anchorEl?.getBoundingClientRect()
    const wide = w > 1080
    // screen point the object should be centred on
    const targetPxW = wide ? Math.min(520, w * 0.36) : Math.min(360, w * 0.84)
    const objHpx = targetPxW * (objectSize.y / objectSize.x)
    // wide: up and to the right of the card; narrow: in the gap above the card, overlapping its top
    const ax = ar ? (wide ? ar.left - hr.left + ar.width * 0.78 : w * 0.5) : w * 0.7
    const ay = ar ? ar.top - hr.top - objHpx * (wide ? 0.3 : 0.3) : h * 0.4
    const ndc = new Vector3((ax / w) * 2 - 1, -((ay / h) * 2 - 1), 0.5).unproject(camera)
    const dir = ndc.sub(camera.position).normalize()
    const hit = camera.position.clone().add(dir.multiplyScalar(-camera.position.z / dir.z))

    // size the object as a share of the screen width, measured on the z = 0 plane
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(hit)
    const worldPerPx = (halfH * 2) / h
    const scale = (targetPxW * worldPerPx) / objectSize.x
    world.scale.setScalar(scale)
    world.position.set(hit.x - objectCenter.x * scale, hit.y - objectCenter.y * scale, -objectCenter.z * scale)
  }
  frame()

  /* ---------- interaction ---------- */
  const pointer = new Vector2(0, 0)
  const target = new Vector2(0, 0)
  const raycaster = new Raycaster()
  let hovered = -1
  let scrollP = 0

  const onPointerMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect()
    target.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1))
    raycaster.setFromCamera(target, camera)
    const hit = raycaster.intersectObjects(stairs.children, false)[0]
    hovered = hit ? (hit.object.userData.index as number) : -1
    wake()
  }
  const onPointerLeave = () => {
    target.set(0, 0)
    hovered = -1
    wake()
  }
  const onScroll = () => {
    const r = hero.getBoundingClientRect()
    scrollP = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)))
    wake()
  }
  const finePointer = window.matchMedia('(hover: hover)').matches
  if (finePointer && !reduceMotion) {
    hero.addEventListener('pointermove', onPointerMove)
    hero.addEventListener('pointerleave', onPointerLeave)
  }
  if (!reduceMotion) window.addEventListener('scroll', onScroll, { passive: true })

  const ro = new ResizeObserver(() => {
    frame()
    wake()
  })
  ro.observe(host)

  /* ---------- loop: runs only while visible and while something is still moving ---------- */
  const clock = new Clock()
  const startAt = performance.now()
  let raf = 0
  let visible = true
  let idleFrames = 0

  function render() {
    raf = 0
    const t = (performance.now() - startAt) / 1000
    const dt = Math.min(0.05, clock.getDelta())
    let moving = false

    // entrance: steps grow one after another, then the portal arrives
    steps.forEach((s, i) => {
      const grow = reduceMotion ? 1 : easeOutCubic((t - 0.15 - i * 0.12) / 0.9)
      const liftTarget = hovered === i ? 0.14 : 0
      s.lift += (liftTarget - s.lift) * Math.min(1, dt * 10)
      s.mesh.scale.y = Math.max(0.001, grow)
      s.mesh.position.y = (s.height * s.mesh.scale.y) / 2 + s.lift
      if (grow < 1 || Math.abs(liftTarget - s.lift) > 0.001) moving = true
    })
    const arrive = reduceMotion ? 1 : easeOutCubic((t - 0.85) / 1.1)
    portal.scale.setScalar(Math.max(0.001, arrive))
    ringMat.emissiveIntensity = 0.55 * arrive
    glow.intensity = 9 * arrive
    if (arrive < 1) moving = true

    // pointer: turn the staircase a little and move the morning light with it
    pointer.lerp(target, Math.min(1, dt * 4))
    if (pointer.distanceTo(target) > 0.0005) moving = true
    world.rotation.y = -0.52 + pointer.x * 0.22
    world.rotation.x = pointer.y * -0.04
    sun.position.set(world.position.x + 5 + pointer.x * 4, world.position.y + 9 + pointer.y * 2, world.position.z + 6)
    sun.target.position.copy(world.position)
    sun.target.updateMatrixWorld()
    blinds.position.copy(sun.position).lerp(world.position, 0.42)
    blinds.position.y -= 1.6
    blinds.lookAt(sun.position)
    ring.rotation.z = pointer.x * 0.25

    // scroll: the scene settles down and back as the hero leaves
    const settle = 1 - scrollP * 0.35
    camera.position.y = CAM_Y + scrollP * 1.2
    renderer.toneMappingExposure = 1.05 * settle + 0.2

    renderer.render(scene, camera)

    idleFrames = moving ? 0 : idleFrames + 1
    if (visible && idleFrames < 4) raf = requestAnimationFrame(render)
  }

  function wake() {
    idleFrames = 0
    if (!raf && visible) {
      clock.getDelta()
      raf = requestAnimationFrame(render)
    }
  }

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) wake()
  })
  io.observe(host)
  wake()

  return {
    destroy() {
      if (raf) cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      hero.removeEventListener('pointermove', onPointerMove)
      hero.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('scroll', onScroll)
      scene.traverse((obj) => {
        const mesh = obj as Mesh
        mesh.geometry?.dispose()
      })
      envMap.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
