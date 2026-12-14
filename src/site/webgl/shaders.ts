/**
 * Custom GLSL shaders for IGNO's 3D editorial WebGL showcase:
 * 1. Orbiting curved cards with unified gallery color grading & frosted rim hover
 * 2. Optical rounded-glass mosaic shatter & reverse reassembly shader
 * 3. Soft architectural contact shadows beneath each card
 */

const SHARED_COVER_GLSL = /* glsl */ `
  vec2 getCoverUV(vec2 uv, float imgAspect, float planeAspect) {
    vec2 scale = vec2(1.0);
    if (imgAspect > planeAspect) {
      scale.x = planeAspect / max(imgAspect, 0.0001);
    } else {
      scale.y = imgAspect / max(planeAspect, 0.0001);
    }
    return (uv - 0.5) * scale + 0.5;
  }

  vec3 gradeEditorial(vec3 color, float darkMode, float focusAmount) {
    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    // Harmonize disparate photography into one cool editorial gallery tone
    vec3 desaturated = mix(vec3(luma), color, 0.80);
    // Gentle filmic S-curve contrast without crushing shadows
    vec3 graded = smoothstep(vec3(0.02), vec3(0.98), desaturated);
    graded = mix(desaturated, graded, 0.35);
    // Subtle cool silver-stone highlight & shadow tint
    graded += vec3(-0.008, 0.0, 0.014) * (1.0 - luma);
    // Dark mode subtle luminance calibration so photos never glare
    graded *= mix(1.0, 0.90, darkMode);
    // Spotlight active front plane vs flanking planes
    graded *= mix(0.84, 1.0, focusAmount);
    return clamp(graded, 0.0, 1.0);
  }

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
`

export const CARD_VERTEX_SHADER = /* glsl */ `
  uniform float uVelocity;
  uniform float uCurve;
  uniform float uHover;
  uniform float uTime;

  varying vec2 vUv;
  varying float vDepthShade;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Gentle cylindrical curvature matching an editorial 3D gallery wall
    float dx = uv.x - 0.5;
    float curveOffset = uCurve * (dx * dx * 2.2);
    pos.z -= curveOffset;

    // Subtle scroll/drag inertia wave
    float wave = sin(uv.y * 3.14159265) * uVelocity;
    pos.z += wave * 0.16;
    pos.x += wave * 0.04;

    // Tactile hover lift toward viewer
    pos.z += uHover * 0.12;

    vDepthShade = clamp(curveOffset * 1.1, 0.0, 0.18);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

export const CARD_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform sampler2D uFallbackTex;
  uniform float uTexLoaded;
  uniform float uImageAspect;
  uniform float uPlaneAspect;
  uniform float uHover;
  uniform float uOpacity;
  uniform float uDarkMode;
  uniform float uTime;
  uniform float uFocusAmount;
  uniform vec3 uAccentColor;

  varying vec2 vUv;
  varying float vDepthShade;

  ${SHARED_COVER_GLSL}

  void main() {
    // Subtle hover zoom around center
    vec2 zoomUv = (vUv - 0.5) / (1.0 + uHover * 0.032) + 0.5;
    vec2 coverUv = getCoverUV(zoomUv, uImageAspect, uPlaneAspect);

    vec3 fallbackCol = texture2D(uFallbackTex, zoomUv).rgb;
    vec3 photoCol = texture2D(uTexture, coverUv).rgb;
    vec3 rawCol = mix(fallbackCol, photoCol, uTexLoaded);

    vec3 col = gradeEditorial(rawCol, uDarkMode, uFocusAmount);
    col *= (1.0 - vDepthShade * 0.35);

    // Smooth rounded frame mask
    vec2 centered = (vUv - 0.5) * vec2(uPlaneAspect, 1.0);
    vec2 halfExt = vec2(uPlaneAspect * 0.5, 0.5);
    float dist = sdRoundedBox(centered, halfExt, 0.028);
    float alpha = 1.0 - smoothstep(-0.004, 0.004, dist);

    // Optical glass rim highlight on hover
    float edgeBand = smoothstep(-0.032, -0.002, dist) * (1.0 - smoothstep(-0.002, 0.004, dist));
    float sweep = smoothstep(0.35, 0.65, sin((vUv.x * 1.4 - vUv.y * 0.9) * 3.14159 + uTime * 0.6) * 0.5 + 0.5);
    vec3 glassRim = mix(vec3(0.96, 0.98, 1.0), uAccentColor, 0.12);
    col = mix(col, glassRim, edgeBand * (0.14 + uHover * 0.34) * (0.65 + 0.35 * sweep));

    // Subtle interior glass sheen sweep when hovered
    float hoverSweep = smoothstep(0.18, 0.0, abs((vUv.x * 0.8 + vUv.y * 0.6) - 0.72));
    col += vec3(0.06, 0.065, 0.075) * hoverSweep * uHover;

    gl_FragColor = vec4(col, alpha * uOpacity);
  }
`

export const SHARD_VERTEX_SHADER = /* glsl */ `
  attribute vec2 aShardCenter;
  attribute vec2 aShardSize;
  attribute vec4 aShardUVRect;
  attribute vec2 aLocalUV;
  attribute vec4 aRand;

  uniform float uShatter;
  uniform vec2 uClickUV;
  uniform float uPlaneAspect;
  uniform float uCurve;

  varying vec2 vLocalUV;
  varying vec4 vShardUVRect;
  varying vec2 vShardAspect;
  varying float vLocalT;
  varying vec4 vRand;

  mat3 rotationMatrix(vec3 angles) {
    float cx = cos(angles.x); float sx = sin(angles.x);
    float cy = cos(angles.y); float sy = sin(angles.y);
    float cz = cos(angles.z); float sz = sin(angles.z);

    mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cx, -sx, 0.0, sx, cx);
    mat3 ry = mat3(cy, 0.0, sy, 0.0, 1.0, 0.0, -sy, 0.0, cy);
    mat3 rz = mat3(cz, -sz, 0.0, sz, cz, 0.0, 0.0, 0.0, 1.0);
    return rz * ry * rx;
  }

  void main() {
    vLocalUV = aLocalUV;
    vShardUVRect = aShardUVRect;
    vRand = aRand;

    // Preserve aspect ratio of this glass pane for isotropic rounded corners in SDF
    float paneW = max(aShardSize.x, 0.001);
    float paneH = max(aShardSize.y, 0.001);
    vShardAspect = vec2(paneW, paneH);

    // Distance from click point in aspect-normalized card coordinates
    vec2 cardNorm = (aShardUVRect.xy + aShardUVRect.zw) * 0.5;
    float dist = length((cardNorm - uClickUV) * vec2(uPlaneAspect, 1.0));

    // Staggered fracture ripple radiating cleanly from the click point
    // Bounded so even extreme-corner shards start at 0 and reach 1 before uShatter = 1
    float distNorm = clamp(dist / 1.75, 0.0, 1.0);
    float delay = distNorm * 0.28 + aRand.w * 0.10;
    float localT = clamp((uShatter - delay) / 0.60, 0.0, 1.0);
    vLocalT = localT;

    // Smooth cubic ease-out without pow(0.0, ...) undefined GPU behavior
    float invT = 1.0 - localT;
    float easeOut = 1.0 - (invT * invT * invT);
    float expandCurve = sin(min(localT * 1.8, 1.0) * 1.5707963);

    // Local vertex offset relative to shard center
    vec3 localPos = position - vec3(aShardCenter, 0.0);

    // Match the intact card's cylindrical curve at t=0, flattening smoothly into planar glass panes as it fractures
    float flattenFactor = 1.0 - smoothstep(0.0, 0.14, localT);
    float vertexCardU = mix(aShardUVRect.x, aShardUVRect.z, aLocalUV.x);
    float dx = vertexCardU - 0.5;
    localPos.z -= flattenFactor * uCurve * (dx * dx * 2.2);

    // Gentle scale shrink of each glass pane once floating so gaps open cleanly like separated glass tiles
    float paneScale = mix(1.0, 0.88, smoothstep(0.04, 0.35, localT));
    localPos.xy *= paneScale;

    // Weighty, graceful 3D glass-pane tilt (never erratic or sharp)
    vec3 rotAngles = vec3(
      (aRand.x - 0.5) * 0.85,
      (aRand.y - 0.5) * 1.05,
      (aRand.z - 0.5) * 0.55
    ) * easeOut;
    localPos = rotationMatrix(rotAngles) * localPos;

    // Outward radial direction from click origin
    vec2 radialDir = cardNorm - uClickUV;
    float radLen = length(radialDir);
    radialDir = radLen > 0.001 ? radialDir / radLen : vec2(aRand.x - 0.5, aRand.y - 0.5);

    // Initial zoom-expansion pulse + outward radial & forward (+Z) glass dispersion
    vec3 burstOffset = vec3(
      radialDir.x * (1.35 + aRand.x * 1.45) * easeOut + (aRand.z - 0.5) * 0.45 * easeOut,
      radialDir.y * (1.15 + aRand.y * 1.25) * easeOut + (aRand.w - 0.5) * 0.25 * easeOut,
      (0.65 + aRand.z * 1.90) * easeOut - 0.30 * (localT * localT)
    );

    // Overall section expansion right as it fractures
    vec3 centerPos = vec3(aShardCenter, 0.0) * (1.0 + 0.16 * expandCurve);
    vec3 finalPos = centerPos + localPos + burstOffset;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(finalPos, 1.0);
  }
`

export const SHARD_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform sampler2D uFallbackTex;
  uniform float uTexLoaded;
  uniform float uImageAspect;
  uniform float uPlaneAspect;
  uniform float uDarkMode;
  uniform float uTime;
  uniform vec3 uAccentColor;

  varying vec2 vLocalUV;
  varying vec4 vShardUVRect;
  varying vec2 vShardAspect;
  varying float vLocalT;
  varying vec4 vRand;

  ${SHARED_COVER_GLSL}

  vec3 sampleCardColor(vec2 cardUV) {
    vec2 coverUv = getCoverUV(cardUV, uImageAspect, uPlaneAspect);
    vec3 fallbackCol = texture2D(uFallbackTex, cardUV).rgb;
    vec3 photoCol = texture2D(uTexture, coverUv).rgb;
    vec3 rawCol = mix(fallbackCol, photoCol, uTexLoaded);
    return gradeEditorial(rawCol, uDarkMode, 1.0);
  }

  void main() {
    // Map shard's local UV back to the exact slice of the full section image
    vec2 cardUV = mix(vShardUVRect.xy, vShardUVRect.zw, vLocalUV);

    // Transition curve for glass styling: 0 at intact photo -> 1 when floating as glass panes
    float glassProgress = smoothstep(0.015, 0.24, vLocalT);

    // Outer card rounded boundary (matches intact card smoothly at t=0)
    vec2 cardCentered = (cardUV - 0.5) * vec2(uPlaneAspect, 1.0);
    float outerDist = sdRoundedBox(cardCentered, vec2(uPlaneAspect * 0.5, 0.5), 0.028);
    float outerAlpha = 1.0 - smoothstep(-0.004, 0.004, outerDist);

    // Per-shard rounded glass tile SDF (radius 0 when fused -> soft rounded corner 0.14 when shattered)
    float minDim = min(vShardAspect.x, vShardAspect.y);
    vec2 paneCoord = (vLocalUV - 0.5) * vShardAspect;
    vec2 paneHalf = vShardAspect * 0.5;
    float cornerRadius = mix(0.0, minDim * 0.15, glassProgress);
    float shardDist = sdRoundedBox(paneCoord, paneHalf, cornerRadius);

    // Smooth anti-aliased edge on every glass fragment (zero jagged/sharp triangles)
    float shardAlpha = 1.0 - smoothstep(-minDim * 0.015, minDim * 0.015, shardDist);
    float combinedAlpha = mix(outerAlpha, shardAlpha, glassProgress);

    if (combinedAlpha < 0.005) discard;

    // Optical glass refraction & subtle RGB dispersion near beveled edges
    vec2 inward = normalize(vec2(0.5) - vLocalUV + vec2(0.0001));
    float bevelBand = smoothstep(-minDim * 0.18, -minDim * 0.005, shardDist) * glassProgress;
    vec2 refractShift = inward * bevelBand * 0.012;

    float r = sampleCardColor(clamp(cardUV + refractShift * 1.15, 0.0, 1.0)).r;
    float g = sampleCardColor(clamp(cardUV + refractShift * 0.55, 0.0, 1.0)).g;
    float b = sampleCardColor(clamp(cardUV - refractShift * 0.65, 0.0, 1.0)).b;
    vec3 col = vec3(r, g, b);

    // Frosted optical glass layer over each pane as it floats
    vec3 frostedWash = mix(vec3(0.92, 0.94, 0.97), vec3(0.22, 0.24, 0.28), uDarkMode);
    col = mix(col, frostedWash, 0.18 * glassProgress);

    // Crisp optical glass edge highlight (bevel rim + micro accent reflection)
    float rimLine = smoothstep(-minDim * 0.065, -minDim * 0.006, shardDist) * glassProgress;
    vec3 rimTint = mix(vec3(0.98, 0.99, 1.0), uAccentColor, 0.14);
    col = mix(col, rimTint, rimLine * 0.52);

    // Specular light glint sweeping across tilted glass surface (appears on shatter AND re-seal)
    float diag = (vLocalUV.x * 0.72 + vLocalUV.y * 0.68) - (vLocalT * 1.65 - 0.15 + (vRand.x - 0.5) * 0.35);
    float glint = exp(-diag * diag * 28.0) * glassProgress * (1.0 - smoothstep(0.6, 0.98, vLocalT));
    col += vec3(0.28, 0.30, 0.34) * glint;

    // Subtle hairline fracture gleam right at the seam transition (0.01..0.16)
    float fractureFlash = sin(smoothstep(0.005, 0.16, vLocalT) * 3.14159265);
    col += rimTint * bevelBand * fractureFlash * 0.26;

    // Fade glass shards gracefully near end of disperse so detail view stands clean
    float fadeOut = 1.0 - smoothstep(0.62, 0.98, vLocalT);
    float finalAlpha = combinedAlpha * fadeOut;
    if (finalAlpha < 0.005) discard;

    gl_FragColor = vec4(col, finalAlpha);
  }
`

export const SHADOW_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const SHADOW_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  uniform float uDarkMode;
  varying vec2 vUv;

  void main() {
    vec2 d = (vUv - 0.5) * 2.0;
    float r = length(vec2(d.x * 0.92, d.y * 1.15));
    float shadow = smoothstep(1.0, 0.08, r);
    shadow = pow(max(shadow, 0.0001), 1.8);
    vec3 col = mix(vec3(0.06, 0.06, 0.08), vec3(0.0, 0.0, 0.02), uDarkMode);
    float strength = mix(0.16, 0.32, uDarkMode);
    gl_FragColor = vec4(col, shadow * strength * uOpacity);
  }
`
