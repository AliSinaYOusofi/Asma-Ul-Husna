import { createMilkyWayProgram } from "./milkyWayProgram";
import { createMilkyWayStars } from "./milkyWayStars";
import { limitedGraphics, nextDriftFrame, scenePixels } from "./renderBudget";

// Rotate around the J2000 north celestial pole in the ESO map's (right, north, core) basis.
function updateSkyRotation(matrix: Float32Array, phase: number) {
  const x = -0.74698224, y = 0.45598378, z = -0.48383502;
  const angle = (4 * Math.PI / 180) * Math.sin(phase);
  const c = Math.cos(angle), s = Math.sin(angle), d = 1 - c;
  // Rodrigues' rotation matrix, stored column-major for WebGL.
  matrix[0] = c + x * x * d;
  matrix[1] = y * x * d + z * s;
  matrix[2] = z * x * d - y * s;
  matrix[3] = x * y * d - z * s;
  matrix[4] = c + y * y * d;
  matrix[5] = z * y * d + x * s;
  matrix[6] = x * z * d + y * s;
  matrix[7] = y * z * d - x * s;
  matrix[8] = c + z * z * d;
}

const trailLifetime = 0.64; // Fraction of the meteor's flight time.
// All camera paths stay below +21° galactic latitude. Keep up to +22.5°
// for filtering and recheck this margin when changing the framing or rotation.
const panoramaTop = 3 / 8;
// Native crop of the 6000 × 3000 map for desktop aspects ≥ 1.3.
const wide = { left: 2000, top: 1125, width: 3200, height: 1728 };

const vertexMain = `#version 300 es
layout(location = 0) in vec3 starDirection;
layout(location = 1) in vec2 photometry;
uniform bool starPass;
uniform float pixelScale;
uniform vec2 starBounds;
uniform vec2 viewport;
uniform vec2 cameraDrift;
uniform float cameraPush;
uniform mat3 skyRotation;
uniform float skyTime;
uniform vec4 meteorPath;
uniform float meteorAge;
out vec3 trail;
flat out vec3 starlight;
flat out vec2 starProfile;
out vec3 skyPlane;
flat out vec3 skyAxis;
out vec2 screenUV;
out vec2 airUV;
vec3 transmission(float pathScale);

// Interpolate between two deterministic samples so a star never jumps between frames.
float sparkleNoise(uint seed, float t) {
  uint stepIndex = uint(t);
  uvec2 h = seed + uvec2(stepIndex, stepIndex + 1u) * 0x85ebca6bu;
  h = (h ^ (h >> 16u)) * 0x7feb352du;
  h = (h ^ (h >> 15u)) * 0x846ca68bu;
  vec2 samples = vec2(h >> 8u) / 8388608.0 - 1.0;
  return mix(samples.x, samples.y, smoothstep(0.0, 1.0, fract(t)));
}

float twinkle(float peak, float height) {
  // Catalogue order is stable across resizes and both star budgets.
  uint seed = uint(gl_VertexID) * 0x9e3779b9u;
  float phase = float(seed >> 16u) / 65536.0;
  float t = skyTime * mix(0.75, 1.35, phase) + phase;
  float drift = sparkleNoise(seed, t);
  float shimmer = sparkleNoise(seed ^ 0xa511e9b3u, 3.7 * t);
  float depth = min(0.12 + 0.22 * peak, 1.05 - peak);
  // Favor faster fluctuations through the longer air path just above the ridge.
  // Keep both noise clocks independent of height so moving stars stay in phase.
  float horizon = 1.0 - smoothstep(0.08, 0.35, height);
  float variation = mix(drift, shimmer, 0.32 + 0.39 * horizon);
  // Limit the strongest excursions so low stars still shine through the haze.
  depth = min(0.54, depth * (1.0 + 1.20 * horizon));
  return 1.0 + smoothstep(0.0, 1.0, skyTime) * depth * variation;
}

// Approximate display RGB along the B−V sequence, from blue-white to amber.
// Anchors follow the stellar colors in Harre & Heller (2021), Table 5.
vec3 stellarTint(float indexMilli) {
  if (indexMilli == -32768.0) return vec3(1.0);
  float bv = indexMilli * 0.001;
  vec3 tint = mix(vec3(0.62, 0.73, 1.0), vec3(1.0), smoothstep(-0.35, 0.55, bv));
  tint = mix(tint, vec3(1.0, 0.80, 0.58), smoothstep(0.48, 1.65, bv));
  // Keep stars of equal visual magnitude close in perceived brightness.
  return tint / dot(tint, vec3(0.2126, 0.7152, 0.0722));
}

void main() {
  if (meteorAge > 0.0) {
    // Stop at burnout while the light left along the path dissipates.
    vec2 path = meteorPath.zw * viewport * (1.0 + cameraPush);
    vec2 axis = normalize(path);
    float flight = min(meteorAge, 1.0);
    float tail = min(flight, ${trailLifetime}) * length(path);
    float x = (gl_VertexID & 1) == 0 ? -9.0 : tail + 9.0;
    float y = gl_VertexID < 2 ? -9.0 : 9.0;
    // Interpolate the time the meteor passed each point, in flight units.
    trail = vec3(x, y, flight - x / length(path));
    vec2 offset = path * flight - axis * x + vec2(-axis.y, axis.x) * y;
    vec2 start = (meteorPath.xy - 0.5) * (1.0 + cameraPush) + cameraDrift;
    gl_Position = vec4(2.0 * (start + offset / viewport), 0.0, 1.0);
    return;
  }
  // Core position (from bottom left), dust lane tilt and long-edge FOV in degrees.
  // Keep the bulge outside the arch and clear of the landscape phone controls.
  float aspect = viewport.x / viewport.y;
  vec4 portrait = vec4(0.115, 0.835, 31.0, 107.0);
  vec4 desktop = vec4(0.12, 0.735, 21.0, 100.0);
  vec4 landscapePhone = vec4(0.135, 0.795, 18.0, 112.0);
  float landscape = smoothstep(0.6, 1.55, aspect);
  float heightBlend = smoothstep(480.0, 640.0, viewport.y);
  vec4 frame = mix(portrait, mix(landscapePhone, desktop, heightBlend), landscape);

  vec2 film = vec2(aspect, 1.0) / max(aspect, 1.0);
  // Stereographic radius is tan(half the angle from the optical axis).
  float focal = 0.5 / tan(radians(0.25 * frame.w));

  // Pan the shared camera basis so the catalogue and panorama stay registered.
  vec2 anchor = frame.xy + cameraDrift;
  // Keep the top left inside the uploaded latitude band on squarer screens.
  anchor.y += 0.04 * smoothstep(0.45, 0.9, min(film.x, film.y));
  float tilt = radians(frame.z);
  vec2 p = (anchor - 0.5) * film / focal;
  float r2 = dot(p, p);
  vec3 core = vec3(2.0 * p, 1.0 - r2) / (1.0 + r2);
  // Map the dust lane tangent at the core so its on-screen tilt stays fixed.
  vec2 axis = vec2(cos(tilt), sin(tilt));
  vec3 right = vec3(axis, 0.0) - dot(p, axis) * (core + vec3(0.0, 0.0, 1.0));
  vec3 north = cross(core, right);
  // Adjust the lens after aiming so the push stays centred on the viewport.
  focal *= 1.0 + cameraPush;
  // Place the atmosphere between the distant sky and the faster foreground ridge.
  vec2 airOffset = 1.6 * cameraDrift;
  float airZoom = 1.0 + 1.6 * cameraPush;
  if (starPass) {
    // Project catalogue directions with the inverse of this frame's panorama rotation.
    vec3 eye = mat3(right, north, core) * (transpose(skyRotation) * starDirection);
    gl_Position = vec4(2.0 * focal * eye.xy / film, 0.0, length(eye) + eye.z);
    // Skip photometry, noise and haze for stars whose halos cannot reach the frame.
    if (eye.z <= 0.0 || any(greaterThan(abs(gl_Position.xy), gl_Position.w * starBounds))) {
      gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
      gl_PointSize = 1.0;
      return;
    }
    screenUV = 0.5 + 0.5 * gl_Position.xy / gl_Position.w;
    airUV = 0.5 + (screenUV - 0.5 - airOffset) / airZoom;
    // Pogson flux relative to magnitude 4, compressed for the display.
    float magnitude = photometry.x * 0.01;
    float signal = pow(10.0, -0.4 * (magnitude - 4.0) * 0.55);
    float peak = signal / (1.0 + signal);
    starlight = stellarTint(photometry.y) * peak * twinkle(peak, airUV.y);
    // One atmospheric sample per point. Half the optical depth gives sqrt(transmission).
    if (airUV.y < 0.35) starlight *= transmission(0.5);
    // Give bright stars room for a halo while keeping the core the same width.
    float halo = smoothstep(0.34, 0.82, peak);
    float spread = 1.0 + 2.5 * halo;
    starProfile = vec2(6.0 * spread * spread, 0.18 * halo);
    gl_PointSize = pixelScale * (2.8 + 4.5 * peak * peak * peak) * spread;
    return;
  }

  vec2 corner = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
  screenUV = corner;
  airUV = 0.5 + (corner - 0.5 - airOffset) / airZoom;
  mat3 cameraToSky = skyRotation * transpose(mat3(right, north, core));
  skyPlane = cameraToSky * vec3((corner - 0.5) * film / focal, 0.0);
  skyAxis = cameraToSky[2];
}`;

const fragmentInputs = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D panorama;
uniform vec4 panoramaRect;
uniform float meteorAge;
uniform float meteorBrightness;
in vec3 trail;
uniform bool starPass;
uniform float skyTime;
uniform vec2 viewport;
flat in vec3 starlight;
flat in vec2 starProfile;
in vec3 skyPlane;
flat in vec3 skyAxis;
in vec2 screenUV;
in vec2 airUV;
out vec4 color;
`;

const atmosphere = `
// Smooth value noise from the four corners of a cell, without a noise texture.
float hazeNoise(vec2 p) {
  const uvec2 stride = uvec2(0x9e3779b9u, 0x85ebca6bu);
  uvec2 cell = uvec2(ivec2(floor(p))) * stride;
  uvec4 h = cell.x + cell.y + uvec4(0u, stride.x, stride.y, stride.x + stride.y);
  h = (h ^ (h >> 16u)) * 0x7feb352du;
  vec4 values = vec4(h >> 8u) / 8388608.0 - 1.0;
  vec2 f = smoothstep(vec2(0.0), vec2(1.0), fract(p));
  vec2 rows = mix(values.xz, values.yw, f.x);
  return mix(rows.x, rows.y, f.y);
}

float hazeDensity() {
  // Broad banks drift slowly uphill while finer wisps curl around them.
  float aspect = clamp(viewport.x / viewport.y, 0.6, 2.4);
  vec2 p = airUV * vec2(3.4 * aspect, 19.0);
  float drift = skyTime * 0.048;
  float bank = hazeNoise(p - drift * vec2(1.0, 0.28));
  vec2 flow = p * vec2(2.3, 2.8) - drift * vec2(3.1, 0.32);
  float wisp = hazeNoise(flow + vec2(0.3, 0.55) * bank);

  // Let the haze rise and settle, tapering the lift to zero at its upper edge.
  float fade = smoothstep(0.0, 3.0, skyTime);
  float lift = 0.016 * bank * fade * (1.0 - smoothstep(0.14, 0.20, airUV.y));
  float layer = 1.0 - smoothstep(0.0, 0.20, airUV.y - lift);
  return layer * (1.0 + fade * (0.18 * bank + 0.09 * wisp));
}

// Clear air scatters more blue light. Denser, nearly neutral haze hugs the ridge.
vec3 transmission(float pathScale) {
  float air = 1.0 - smoothstep(0.0, 0.35, airUV.y);
  vec3 depth = vec3(0.36, 0.98, 2.13) * (air * air);
  if (airUV.y < 0.20) {
    depth += vec3(1.09, 1.14, 1.22) * hazeDensity();
  }
  return exp2(-depth * pathScale);
}`;

const vertex = vertexMain + atmosphere;
const fragment = `${fragmentInputs}${atmosphere}
vec3 scatterHorizon(vec3 sky) {
  if (airUV.y >= 0.35) return sky;
  vec3 through = transmission(1.0);
  // Cool skylight above a narrow, warmer bank of haze over the right-hand valley.
  float dx = airUV.x - 0.78;
  float warmth = (1.0 - through.r) * exp2(-11.0 * dx * dx);
  vec3 airlight = mix(vec3(0.018, 0.052, 0.11), vec3(0.20, 0.074, 0.024), warmth);
  return mix(airlight, sky, through);
}

vec3 gradeSky(vec3 sky, vec3 nearby) {
  // Sharpen luminance in linear light. Limit the gain around stars and
  // damp it in dark sky so faint noise doesn't shimmer as the camera moves.
  const vec3 weights = vec3(0.2126, 0.7152, 0.0722);
  float luma = dot(sky, weights);
  float local = dot(nearby, weights);
  float detail = (luma - local) / (luma + local + 0.05);
  float gain = 1.0 + clamp(0.55 * detail, -0.12, 0.14);

  vec3 tint = mix(vec3(0.67, 0.91, 1.24), vec3(1.12, 1.0, 0.85),
                  smoothstep(0.024, 0.30, luma));
  vec3 dust = max(mix(vec3(luma), sky, 1.16), vec3(0.0)) * tint;

  // Hold back the sky behind the lettering and gently darken the corners.
  vec2 p = screenUV - 0.5;
  vec2 centre = p * vec2(3.0, 2.2);
  float exposure = mix(0.52, 1.29, smoothstep(0.08, 1.0, dot(centre, centre)));
  exposure *= 1.0 - 0.65 * smoothstep(0.81, 1.0, screenUV.y);
  exposure *= 1.0 - 0.38 * smoothstep(0.18, 0.5, dot(p, p));

  // A soft shoulder rolls off highlights without clipping the core.
  vec3 x = dust * (exposure * gain);
  vec3 mapped = x * (2.5 * x + 0.036) / (x * (2.5 * x + 0.54) + 0.175);
  vec3 linear = mix(vec3(0.0015, 0.0035, 0.013), vec3(1.0), mapped);
  linear = scatterHorizon(linear);
  return mix(12.92 * linear, 1.055 * pow(linear, vec3(1.0 / 2.4)) - 0.055,
             step(vec3(0.0031308), linear));
}

float meteorLight(float t) {
  return smoothstep(0.0, 0.18, t) * (1.0 - smoothstep(0.56, 1.0, t));
}

void main() {
  if (meteorAge > 0.0) {
    float r2 = dot(trail.xy, trail.xy);
    float head = meteorLight(meteorAge) * (exp2(-0.65 * r2) + 0.22 * exp2(-0.105 * r2));
    float passed = min(trail.z, meteorAge);
    float age = meteorAge - passed;
    // Each point cools from the instant the head passes it. Let the pale
    // filament die away faster than the spreading blue afterglow.
    float y2 = trail.y * trail.y;
    float filament = exp2(-2.3 * y2 - 6.0 * age);
    float glow = 0.36 * exp2(-0.23 * y2 / (1.0 + 2.4 * age) - 2.5 * age);
    vec3 wake = vec3(0.88, 0.95, 1.0) * filament + vec3(0.34, 0.61, 1.0) * glow;
    float fade = 1.0 - smoothstep(0.36, ${trailLifetime}, age);
    float emission = meteorLight(passed) * smoothstep(-1.0, 0.0, trail.x);
    vec3 light = vec3(1.0, 0.97, 0.88) * head + wake * emission * fade;
    color = vec4(light * meteorBrightness, 1.0);
    return;
  }
  if (starPass) {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    // Both Gaussians reach zero at their respective radii. Preserve peak brightness.
    float r2 = dot(p, p);
    float intensity = max(0.0, exp2(-starProfile.x * r2) - 1.0 / 64.0);
    if (starProfile.y > 0.0) {
      float halo = max(0.0, exp2(-6.0 * r2) - 1.0 / 64.0);
      intensity = mix(intensity, halo, starProfile.y);
    }
    color = vec4(starlight * intensity, 1.0);
    return;
  }
  // Invert the star projection after interpolating the flat image plane.
  float radius2 = dot(skyPlane, skyPlane);
  vec3 direction = (2.0 * skyPlane + (1.0 - radius2) * skyAxis) / (1.0 + radius2);
  float longitude = atan(direction.x, direction.z);
  float latitude = asin(clamp(direction.y, -1.0, 1.0));
  vec2 uv = 0.5 + vec2(0.5 * longitude, -latitude) / radians(180.0);
  uv = (uv - panoramaRect.xy) * panoramaRect.zw;
  // Wrap longitude derivatives too, or the seam samples the coarsest mip.
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  // At a pole, a single pixel can span every longitude but very little latitude.
  const float maxSpan = 1.0 / 64.0;
  dx.x = clamp(dx.x - round(dx.x), -maxSpan, maxSpan);
  dy.x = clamp(dy.x - round(dy.x), -maxSpan, maxSpan);
  vec3 sky = textureGrad(panorama, uv, dx, dy).rgb;
  // Sample two mip levels coarser for local contrast without a blur pass.
  vec3 nearby = textureGrad(panorama, uv, dx * 4.0, dy * 4.0).rgb;
  color = vec4(gradeSky(sky, nearby), 1.0);
}`;

// Each sky owns a dedicated canvas. Leave the photographic fallback in place
// when the browser cannot provide an accelerated WebGL 2 context.
export function createMilkyWayRenderer(canvas: HTMLCanvasElement, ridge?: HTMLElement | null) {
  const first = createSession(canvas, ridge);
  if (!first) return;
  let session = first, running = false;
  const originalTransform = ridge?.style.transform ?? "";
  const stop = () => {
    session.dispose();
    if (ridge) ridge.style.transform = originalTransform;
  };
  const lost = (event: Event) => {
    event.preventDefault();
    stop();
    canvas.dataset.fallback = "true";
  };
  const restored = () => {
    const next = createSession(canvas, ridge, session.snapshot());
    if (!next) return;
    session = next;
    if (running) session.resume();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  return {
    render: () => session.render(),
    getFrameStats: () => session.getFrameStats(),
    pause() { running = false; session.pause(); },
    resume() { running = true; session.resume(); },
    dispose() {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      stop();
    },
  };
}

// Only CPU playback state survives a lost context. Rebuild every GPU handle.
function createSession(canvas: HTMLCanvasElement, ridge?: HTMLElement | null, state = {
  elapsed: 0, level: 0, meteorStart: 4 + Math.random() * 6, meteorDuration: 0,
  path: new Float32Array(4), brightness: 0,
}) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl || gl.isContextLost()) return;
  let limit = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  if (limit < 2048) return;

  const program = createMilkyWayProgram(gl, vertex, fragment);
  if (!program) return;
  gl.useProgram(program);
  const starPass = gl.getUniformLocation(program, "starPass");
  const pixelScale = gl.getUniformLocation(program, "pixelScale");
  const starBounds = gl.getUniformLocation(program, "starBounds");
  let starCount = 0;
  const viewport = gl.getUniformLocation(program, "viewport");
  const panoramaRect = gl.getUniformLocation(program, "panoramaRect");
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const memory = device.deviceMemory ?? Infinity;
  const limited = limitedGraphics(device);
  // Approximate GPU budgets including mipmaps: 6.7 MiB, 15 MiB and 28 MiB.
  if (device.connection?.saveData || memory <= 2) limit = Math.min(limit, 2048);
  else if (limited) limit = Math.min(limit, 3072);
  let requested = 0;
  let residentSize = 0;
  let pending: HTMLImageElement | undefined;
  let texture: WebGLTexture | null = null;
  const rotation = gl.getUniformLocation(program, "skyRotation");
  const cameraDrift = gl.getUniformLocation(program, "cameraDrift");
  const cameraPush = gl.getUniformLocation(program, "cameraPush");
  let viewWidth = 0, viewHeight = 0, maxScale = 1;
  let mobile = false, monitorAfter = 0;
  let level = state.level, sampleMs = 0, sampleFrames = 0, fastWindows = 0;
  let slowWindows = 0, lastUpgrade = -Infinity, retryLevel = -1;
  let peakMs = 0, slowFrames = 0, starBudget = 0, quality = 1;
  let averageMs = 0, worstMs = 0, slowFraction = 0;
  const skyRotation = new Float32Array(9);
  const skyTime = gl.getUniformLocation(program, "skyTime");
  const meteorPath = gl.getUniformLocation(program, "meteorPath");
  const meteorAge = gl.getUniformLocation(program, "meteorAge");
  const meteorBrightness = gl.getUniformLocation(program, "meteorBrightness");
  let { elapsed, meteorStart, meteorDuration } = state;
  gl.uniform4fv(meteorPath, state.path);
  gl.uniform1f(meteorBrightness, state.brightness);
  let last: number | undefined;
  let animateAfter = 0;
  let nextDraw = 0;
  let frame: number | undefined;
  // Wait for resume() so setup and still previews don't run a frame loop.
  let running = false;
  let hasSize = false;
  let disposed = false;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const stage = canvas.closest("[data-animation]");
  const prefersStill = () => motion.matches || stage?.getAttribute("data-animation") === "reduced";
  let reduced = prefersStill();
  let stars: ReturnType<typeof createMilkyWayStars> | undefined;

  const render = () => {
    if (!texture || !hasSize || disposed || document.hidden || gl.isContextLost()) return;
    // Integer harmonics return smoothly to the initial framing every 144 seconds.
    const phase = (elapsed % 144) * (2 * Math.PI / 144);
    const x = 0.75 * Math.sin(4 * phase) + 0.25 * Math.sin(7 * phase);
    const y = 0.7 * Math.sin(3 * phase) - 0.3 * Math.sin(5 * phase);
    const push = 0.0035 * (1 - Math.cos(3 * phase));
    gl.uniform2f(cameraDrift, x * 0.003, y * 0.0015);
    gl.uniform1f(cameraPush, push);
    if (ridge) {
      // Scale the bottom-aligned ridge about the same viewport centre as the sky.
      const near = 2.5 * push;
      const drop = (0.5 * viewHeight * near).toFixed(3);
      const panY = (-y * 1.8 - 50 * near).toFixed(3);
      const pan = `translate3d(${(x * 0.9).toFixed(3)}%, calc(${panY}% + ${drop}px), 0)`;
      ridge.style.transform = `${pan} scale(1.02, 1.04) scale(${(1 + near).toFixed(6)})`;
    }
    updateSkyRotation(skyRotation, phase);
    gl.uniformMatrix3fv(rotation, false, skyRotation);
    gl.uniform1f(skyTime, elapsed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduced && elapsed > meteorStart) {
      if (!meteorDuration) {
        // Pick an angle in pixels so portrait and landscape share the same range.
        const { width, height } = canvas;
        const angle = (16 + Math.random() * 38) * Math.PI / 180;
        const span = Math.min(width, height) * (0.26 + Math.random() * 0.22);
        const distance = Math.min(span, 0.26 * height / Math.sin(angle));
        const direction = Math.random() < 0.5 ? -1 : 1;
        const dx = direction * distance * Math.cos(angle) / width;
        const dy = -distance * Math.sin(angle) / height;
        // Keep both endpoints inside the frame and above the central text.
        const left = 0.06 + Math.random() * (0.88 - Math.abs(dx));
        const bottom = Math.max(0.76, 0.64 - dy);
        const y = bottom + Math.random() * (0.92 - bottom);
        state.path.set([left - Math.min(0, dx), y, dx, dy]);
        state.brightness = 0.55 + 0.55 * Math.random() ** 2;
        gl.uniform4fv(meteorPath, state.path);
        gl.uniform1f(meteorBrightness, state.brightness);
        meteorDuration = 0.55 + Math.random() * 0.45;
      }
      const age = (elapsed - meteorStart) / meteorDuration;
      if (age < 1 + trailLifetime) {
        gl.uniform1f(meteorAge, age);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disable(gl.BLEND);
        gl.uniform1f(meteorAge, 0);
      } else {
        meteorStart = elapsed + 18 + Math.random() * 37;
        meteorDuration = 0;
      }
    }
    if (!stars?.vao || !starCount) return;
    gl.uniform1i(starPass, 1);
    gl.bindVertexArray(stars.vao);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArrays(gl.POINTS, 0, starCount);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    gl.uniform1i(starPass, 0);
  };

  const resetMonitor = () => {
    sampleMs = sampleFrames = peakMs = slowFrames = fastWindows = slowWindows = 0;
    lastUpgrade = -Infinity;
    retryLevel = -1;
  };

  const monitorFrame = (dt: number) => {
    sampleMs += dt;
    sampleFrames++;
    peakMs = Math.max(peakMs, dt);
    if (dt > 25) slowFrames++;
    // React to sustained desktop load sooner, but require headroom before upgrading.
    if (sampleMs < (mobile ? 1000 : 500) || sampleFrames < 10) return;
    averageMs = sampleMs / sampleFrames;
    worstMs = peakMs;
    slowFraction = slowFrames / sampleFrames;
    // Report stalls in full, but don't drop quality for one isolated hitch.
    const steadyMs = (sampleMs - peakMs) / (sampleFrames - 1);
    sampleMs = sampleFrames = peakMs = slowFrames = 0;
    const smooth = averageMs < 18.5 && slowFraction < 0.05;
    fastWindows = smooth && level > 0 ? fastWindows + 1 : 0;
    // Confirm borderline slowdowns twice. Severe drops still get immediate relief.
    slowWindows = steadyMs > 23 || slowFraction >= 0.15 ? slowWindows + 1 : 0;
    const upgradeWindows = (mobile ? 4 : 16) * (level === retryLevel ? 3 : 1);
    if (level < 3 && (slowWindows >= 2 || steadyMs > 25 || slowFraction >= 0.35)) {
      level++;
      // If the higher resolution failed quickly, wait longer before retrying it.
      retryLevel = performance.now() - lastUpgrade < 4000 ? level : -1;
      lastUpgrade = -Infinity;
    } else if (fastWindows >= upgradeWindows) {
      level--;
      lastUpgrade = performance.now();
    } else return;
    fastWindows = slowWindows = 0;
    resizeBuffer();
    // Let the new buffer settle before reacting to the same burst again.
    if (!mobile) monitorAfter = performance.now() + 1000;
  };

  const canAnimate = () => running && !reduced && texture && hasSize && !disposed && !document.hidden && !gl.isContextLost();
  const tick = (now: number) => {
    frame = undefined;
    if (!canAnimate()) {
      last = undefined;
      return;
    }
    // Keep the first frame still during the 480ms photo dissolve in Sky.module.css.
    if (now < animateAfter) {
      frame = requestAnimationFrame(tick);
      return;
    }
    // Count active seconds only, limiting jumps after a stalled frame.
    if (last === undefined) {
      nextDraw = 0;
      // Loading and resizing already drew the still frame. Start the clock only.
      resetMonitor();
      // The first frame can include texture upload or tab restoration time.
      monitorAfter = mobile ? 0 : performance.now() + 250;
    } else {
      const dt = now - last;
      elapsed += Math.min(dt, 64) / 1000;
      if (now >= monitorAfter) monitorFrame(dt);
      // Measure every display frame for adaptive quality. Only the fast meteor
      // needs the full refresh rate on phones and smaller GPUs.
      const fullRate = (!mobile && !limited) || elapsed >= meteorStart;
      if (fullRate || now >= nextDraw - 1) {
        render();
        nextDraw = fullRate ? 0 : nextDriftFrame(now, nextDraw);
      }
    }
    last = now;
    frame = requestAnimationFrame(tick);
  };

  const sync = () => {
    if (canAnimate()) {
      if (frame === undefined) frame = requestAnimationFrame(tick);
    } else {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = last = undefined;
    }
  };

  const load = async (size: number) => {
    if (requested === size || size > limit) return;
    // Narrow screens can see beyond the crop. Release it before loading the full sky.
    if (residentSize === wide.width) {
      gl.deleteTexture(texture);
      texture = null;
      residentSize = 0;
      delete canvas.dataset.ready;
      sync();
    }
    requested = size;
    pending?.removeAttribute("src");
    pending = undefined;
    if (size === residentSize) return;
    const image = new Image();
    pending = image;
    let next: WebGLTexture | null = null;
    const variant = size === 2048 ? "diffuse" : "detail";
    image.fetchPriority = "high";
    image.src = `/assets/environments/milky-way/${variant}-${size}.webp`;
    try {
      await image.decode();
      if (disposed || pending !== image || gl.isContextLost()) return;
      const cropped = size === wide.width;
      if (image.naturalWidth !== size || image.naturalHeight !== (cropped ? wide.height : size / 2)) {
        throw new Error("Unexpected Milky Way texture dimensions");
      }
      next = gl.createTexture();
      if (!next) throw new Error("Texture allocation failed");
      gl.bindTexture(gl.TEXTURE_2D, next);
      if (cropped) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      // Upload only the visible latitude band, without a second decoded image.
      const skip = cropped ? 0 : image.naturalHeight * panoramaTop;
      const rows = image.naturalHeight - skip;
      const levels = 1 + Math.floor(Math.log2(size));
      gl.texStorage2D(gl.TEXTURE_2D, levels, gl.SRGB8_ALPHA8, size, rows);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, skip);
      try {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, size, rows, gl.RGBA, gl.UNSIGNED_BYTE, image);
      } finally {
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      }
      gl.generateMipmap(gl.TEXTURE_2D);
      if (gl.getError() !== gl.NO_ERROR) throw new Error("Texture upload failed");
      if (cropped) gl.uniform4f(panoramaRect, wide.left / 6000, wide.top / 3000, 6000 / size, 3000 / rows);
      else gl.uniform4f(panoramaRect, 0, panoramaTop, 1, 1 / (1 - panoramaTop));
      gl.deleteTexture(texture);
      texture = next;
      residentSize = size;
      render();
      if (!reduced && !canvas.dataset.ready) animateAfter = performance.now() + 480;
      canvas.dataset.ready = "true";
      delete canvas.dataset.fallback;
      sync();
    } catch (error) {
      if (disposed || pending !== image || gl.isContextLost()) return;
      gl.deleteTexture(next);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (size === 2048) {
        canvas.dataset.fallback = "true";
        return console.warn("Milky Way texture unavailable", error);
      }
      // Remember failed tiers so resizing never retries a rejected allocation.
      limit = size === wide.width ? 3072 : 2048;
      void load(limit);
    } finally {
      if (pending === image) pending = undefined;
    }
  };
  // CSS owns both layout dimensions. Only resize the WebGL drawing buffer.
  const resize = () => {
    if (disposed || gl.isContextLost()) return;
    const wasVisible = hasSize;
    if (document.hidden) {
      hasSize = false;
      pending?.removeAttribute("src");
      pending = undefined;
      requested = residentSize;
      return sync();
    }
    const { clientWidth: width, clientHeight: height } = canvas;
    viewWidth = width;
    viewHeight = height;
    hasSize = width > 0 && height > 0;
    sync();
    if (!hasSize) return;
    stars ??= createMilkyWayStars(gl, render);
    gl.uniform2f(viewport, width, height);

    // Keep the same pixel budget when a phone rotates.
    mobile = Math.min(width, height) <= 600 || matchMedia("(pointer: coarse)").matches;
    starBudget = stars.count(mobile);
    const useCrop = !mobile && width / height >= 1.3 && limit >= wide.width;
    void load(useCrop ? wide.width : limit >= 3072 ? 3072 : 2048);
    const pixels = scenePixels(mobile, limited);
    maxScale = Math.min(devicePixelRatio, 2, Math.sqrt(pixels / (width * height)), 4096 / Math.max(width, height));
    // Window and ResizeObserver can both report the same size. Keep the retry delay.
    if (resizeBuffer() || !wasVisible) {
      resetMonitor();
      render();
    }
  };

  const resizeBuffer = () => {
    const width = viewWidth, height = viewHeight;
    quality = 1 - level * 0.1;
    // The catalogue is sorted brightest first. Keep the existing GPU buffer.
    starCount = Math.round(starBudget * quality);
    const scale = maxScale * quality;
    const starScale = Math.max(1, maxScale) * quality;
    gl.uniform1f(pixelScale, starScale);
    const w = Math.max(1, Math.floor(width * scale));
    const h = Math.max(1, Math.floor(height * scale));
    // Largest point diameter is (2.8 + 4.5) × 3.5 pixels before scaling.
    const diameter = Math.ceil(26 * starScale);
    gl.uniform2f(starBounds, 1 + diameter / w, 1 + diameter / h);
    if (canvas.width === w && canvas.height === h) return;

    // Shrink first to avoid allocating a temporary square buffer on rotation.
    if (canvas.height > h) canvas.height = h;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    return true;
  };

  // Freeze the current composition, removing any meteor from the still frame.
  const syncMotion = () => {
    reduced = prefersStill();
    sync();
    if (reduced) render();
  };
  const preferences = new MutationObserver(syncMotion);
  if (stage) preferences.observe(stage, { attributeFilter: ["data-animation"] });
  motion.addEventListener("change", syncMotion);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", resize);
  resize();

  return {
    render,
    snapshot: () => ({ ...state, elapsed, level, meteorStart, meteorDuration }),
    getFrameStats() {
      const fps = averageMs > 0 ? 1000 / averageMs : 0;
      return { fps, averageMs, worstMs, slowFraction, quality, starCount: stars?.vao ? starCount : 0 };
    },
    pause() { running = false; sync(); },
    resume() { running = true; sync(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      delete canvas.dataset.ready;
      sync();
      document.removeEventListener("visibilitychange", resize);
      motion.removeEventListener("change", syncMotion);
      preferences.disconnect();
      observer.disconnect();
      pending?.removeAttribute("src");
      stars?.dispose();
      gl.deleteTexture(texture);
      window.removeEventListener("resize", resize);
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}
