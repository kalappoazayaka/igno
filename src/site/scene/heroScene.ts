import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  CanvasTexture,
  Clock,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Raycaster,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/**
 * Hero scene: a frosted glass orb with a warm light inside, circled by the thin
 * portal ring of the logo and a small charcoal moon travelling along it.
 *
 * It reacts like something soft: the surface breathes slowly, swells toward the
 * pointer, ripples while hovered and pulses when pressed. The ring tilts with
 * the pointer and the key light follows it. No cast shadows.
 */

const WARM = new Color('#ffd9a3')
const CHARCOAL = new Color('#141414')
const RING_R = 1.5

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

/* Ashima 3D simplex noise (MIT), used to move the glass surface */
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`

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
  renderer.toneMappingExposure = 1.05
  renderer.domElement.setAttribute('aria-hidden', 'true')
  host.appendChild(renderer.domElement)

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = envMap

  const camera = new PerspectiveCamera(30, 1, 0.1, 100)
  camera.position.set(0, 0, 10)

  /* ---------- light: warm key from the upper right, cool sky fill ---------- */
  scene.add(new AmbientLight(0xffffff, 0.3))
  scene.add(new HemisphereLight(0xf4f1ec, 0xd8cfc2, 0.7))
  const sun = new DirectionalLight(WARM, 2.2)
  sun.position.set(4, 5, 6)
  scene.add(sun)

  const world = new Group() // placed and scaled by frame()
  scene.add(world)
  const body = new Group() // floats and turns
  world.add(body)

  /* ---------- halo behind the orb, so it sits in the page light ---------- */
  const halo = new Sprite(
    new SpriteMaterial({
      map: radialTexture([
        [0, 'rgba(255, 214, 160, 0.55)'],
        [0.5, 'rgba(255, 226, 190, 0.16)'],
        [1, 'rgba(255, 236, 214, 0)'],
      ]),
      depthWrite: false,
      transparent: true,
    }),
  )
  halo.scale.setScalar(5.2)
  halo.position.z = -1.6
  world.add(halo)

  /* ---------- warm core: the light inside the glass ---------- */
  const core = new Sprite(
    new SpriteMaterial({
      map: radialTexture([
        [0, 'rgba(255, 240, 218, 0.8)'],
        [0.4, 'rgba(255, 212, 158, 0.4)'],
        [1, 'rgba(255, 205, 145, 0)'],
      ]),
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  )
  core.scale.setScalar(0.9)
  body.add(core)
  const glow = new Sprite(
    new SpriteMaterial({
      map: radialTexture([
        [0, 'rgba(255, 226, 186, 0.7)'],
        [0.3, 'rgba(255, 205, 140, 0.4)'],
        [0.65, 'rgba(255, 190, 120, 0.1)'],
        [1, 'rgba(255, 190, 120, 0)'],
      ]),
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  )
  glow.scale.setScalar(2.4)
  body.add(glow)

  /* ---------- the glass shell, displaced on the GPU ---------- */
  const uniforms = {
    uTime: { value: 0 },
    uAmp: { value: 0.035 },
    uPull: { value: 0 },
    uPointer: { value: new Vector3(0, 0, 1) },
  }
  const shellMat = new MeshPhysicalMaterial({
    color: new Color('#f3ece2'),
    roughness: 0.2,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    iridescence: 0.35,
    iridescenceIOR: 1.25,
    sheen: 0.4,
    sheenColor: new Color('#fff1dc'),
    envMapIntensity: 1.5,
    transparent: true,
    opacity: 1,
  })
  shellMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      /* glsl */ `float orbFacing = abs(dot(normalize(normal), normalize(vViewPosition)));
float orbRim = pow(1.0 - orbFacing, 2.2);
diffuseColor.a = mix(0.16, 0.92, orbRim);
outgoingLight += vec3(1.0, 0.93, 0.84) * orbRim * 0.25;
#include <opaque_fragment>`,
    )
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
uniform float uTime;
uniform float uAmp;
uniform float uPull;
uniform vec3 uPointer;
${NOISE}
float orbDisp(vec3 n) {
  float d = snoise(n * 1.1 + vec3(uTime * 0.18, uTime * 0.14, uTime * 0.11)) * uAmp;
  d += snoise(n * 2.2 - uTime * 0.24) * uAmp * 0.18;
  float facing = max(dot(n, uPointer), 0.0);
  d += uPull * facing * facing * facing;
  return d;
}
vec3 orbPos(vec3 n) { return n * (1.0 + orbDisp(n)); }`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        /* glsl */ `vec3 orbN = normalize(position);
vec3 orbT = normalize(cross(orbN, abs(orbN.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
vec3 orbB = cross(orbN, orbT);
vec3 orbP = orbPos(orbN);
vec3 orbP1 = orbPos(normalize(orbN + orbT * 0.01));
vec3 orbP2 = orbPos(normalize(orbN + orbB * 0.01));
vec3 objectNormal = normalize(cross(orbP1 - orbP, orbP2 - orbP));
#ifdef USE_TANGENT
  vec3 objectTangent = vec3(tangent.xyz);
#endif`,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `vec3 transformed = orbP;
#ifdef USE_ALPHAHASH
  vPosition = vec3(position);
#endif`,
      )
  }
  const shell = new Mesh(new SphereGeometry(1, small ? 112 : 160, small ? 84 : 120), shellMat)
  shell.renderOrder = 2
  body.add(shell)

  /* ---------- portal ring and its small charcoal moon ---------- */
  const ringGroup = new Group()
  ringGroup.rotation.set(1.22, -0.32, 0.18)
  body.add(ringGroup)
  const ringMat = new MeshPhysicalMaterial({
    color: new Color('#f6efe4'),
    emissive: WARM,
    emissiveIntensity: 0.6,
    roughness: 0.25,
    metalness: 0.2,
    transparent: true,
  })
  const ring = new Mesh(new TorusGeometry(RING_R, 0.014, 16, 220), ringMat)
  ringGroup.add(ring)
  const moon = new Mesh(
    new SphereGeometry(0.11, 32, 24),
    new MeshPhysicalMaterial({ color: CHARCOAL, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }),
  )
  ringGroup.add(moon)

  // hover target: the undisplaced sphere
  const hitTarget = new Mesh(new SphereGeometry(1.05, 24, 16), new MeshBasicMaterial({ visible: false }))
  body.add(hitTarget)

  /* ---------- framing ---------- */
  const OBJ_W = RING_R * 2 + 0.2
  const OBJ_H = 2.7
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
        ? ar.width
        : fixedWidth ?? (wide ? Math.min(420, w * 0.29) : Math.min(270, w * 0.64))
    const objHpx = targetPxW * (OBJ_H / OBJ_W)
    // wide: up and to the right of the card; narrow: in the gap above the card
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

  /* ---------- interaction ---------- */
  const pointer = new Vector2(0, 0)
  const target = new Vector2(0, 0)
  const raycaster = new Raycaster()
  let inside = false
  let hovered = false
  let pulse = 0
  let scrollP = 0

  const onPointerMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect()
    const ndc = new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1))
    inside = true
    raycaster.setFromCamera(ndc, camera)
    hovered = raycaster.intersectObject(hitTarget, false).length > 0
    // pointer relative to the orb, so the glass leans toward the hand wherever the orb sits
    const c = new Vector3()
    world.getWorldPosition(c).project(camera)
    target.set(Math.max(-1, Math.min(1, (ndc.x - c.x) * 1.4)), Math.max(-1, Math.min(1, (ndc.y - c.y) * 1.4)))
  }
  const onPointerLeave = () => {
    target.set(0, 0)
    inside = false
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

  /* ---------- loop: runs while on screen (the glass breathes), paused off screen ---------- */
  const clock = new Clock()
  const startAt = performance.now()
  const pointerDir = new Vector3()
  let raf = 0
  let visible = true
  let amp = 0.035
  let pull = 0
  let glowScale = 1

  function render() {
    raf = 0
    const t = reduceMotion ? 2 : (performance.now() - startAt) / 1000
    const dt = Math.min(0.05, clock.getDelta())
    const k = (rate: number) => Math.min(1, dt * rate)

    // entrance: the orb swells in, then the ring opens around it
    const grow = reduceMotion ? 1 : easeOutCubic((t - 0.1) / 1.1)
    const ringIn = reduceMotion ? 1 : easeOutCubic((t - 0.55) / 1.2)
    body.scale.setScalar(Math.max(0.001, grow))
    ringGroup.scale.setScalar(0.6 + 0.4 * ringIn)
    ringMat.opacity = ringIn

    pointer.lerp(target, k(3))
    pulse = Math.max(0, pulse - dt * 1.4)

    // surface: calm breathing, ripples while hovered, a swell toward the pointer, a pulse on press
    amp += ((hovered ? 0.06 : 0.035) + pulse * 0.08 - amp) * k(2.5)
    pull += ((inside ? (hovered ? 0.12 : 0.06) : 0) - pull) * k(2.5)
    uniforms.uTime.value = t
    uniforms.uAmp.value = amp
    uniforms.uPull.value = pull
    pointerDir.set(pointer.x * 1.4, pointer.y * 1.2, 0.9).normalize()
    uniforms.uPointer.value.copy(pointerDir)

    // float, and turn a little toward the pointer
    body.position.y = Math.sin(t * 0.7) * 0.06
    body.rotation.y = pointer.x * 0.25
    body.rotation.x = -pointer.y * 0.18
    ringGroup.rotation.x = 1.22 + pointer.y * 0.22
    ringGroup.rotation.y = -0.32 + pointer.x * 0.28
    const a = t * 0.32
    moon.position.set(Math.cos(a) * RING_R, Math.sin(a) * RING_R, 0)

    // the light inside brightens when the pointer comes close
    glowScale += ((hovered ? 1.25 : 1) + pulse * 0.35 - glowScale) * k(4)
    glow.scale.setScalar(2.4 * glowScale)
    core.scale.setScalar(0.9 * (0.95 + 0.05 * Math.sin(t * 1.4) + pulse * 0.2))
    ringMat.emissiveIntensity = (0.5 + (hovered ? 0.35 : 0) + pulse * 0.6) * ringIn

    // key light follows the pointer
    sun.position.set(world.position.x + 4 + pointer.x * 3, world.position.y + 5 + pointer.y * 2, 6)

    // scroll: the orb drifts up and dims as the section leaves
    camera.position.y = -scrollP * 1.2
    renderer.toneMappingExposure = 1.05 * (1 - scrollP * 0.3) + 0.15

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

  /* ---------- theme: on the dark page the charcoal moon turns pale so it still reads ---------- */
  const moonMat = moon.material as MeshPhysicalMaterial
  function applyTheme() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark'
    moonMat.color.set(dark ? '#e4dacb' : CHARCOAL)
    ringMat.emissiveIntensity = dark ? 0.8 : 0.6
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
