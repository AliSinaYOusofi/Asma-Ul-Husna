import { limitedGraphics, nextDriftFrame } from "./renderBudget";

// A single triangle covers just the water, never the full sky.
const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  uv = vec2(corner.x, 1.0 - corner.y);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D slopes;
uniform float time, aspect, phase, sourceX;

vec2 swell(vec2 p, vec2 speed) {
  return texture(slopes, (p - time * speed) / 128.0).rg - 0.5;
}

void main() {
  // Project the viewing ray onto the surface. Mipmaps average out the
  // increasingly fine ripples at grazing angles near the horizon.
  float depth = uv.y;
  vec2 p = vec2((uv.x - 0.5) * aspect * 1.55, -9.0) / (depth + 0.29);
  vec2 roll = swell(p, vec2(0.08, 0.28));
  vec2 crossSea = mat2(0.94, 0.34, -0.34, 0.94) * p;
  vec2 normal = roll
    + 0.66 * swell(crossSea * 2.6 + roll * 0.5, vec2(-0.24, 0.53))
    + 0.46 * swell(p * 7.2, vec2(0.64, 0.90))
    + 0.34 * swell(crossSea * 18.0, vec2(-0.57, 1.45));

  float night = smoothstep(0.24, 0.87, phase);
  float dusk = smoothstep(0.0, 0.4, phase) * (1.0 - smoothstep(0.45, 0.86, phase));
  vec3 trough = mix(vec3(0.016, 0.23, 0.32), vec3(0.006, 0.055, 0.12), night);
  vec3 sky = mix(vec3(0.75, 0.90, 0.92), vec3(0.30, 0.54, 0.68), night);
  sky = mix(sky, vec3(0.98, 0.59, 0.51), dusk * 0.78);
  float facing = smoothstep(-0.28, 0.55, normal.y + 0.13 - 0.32 * depth);
  vec3 sea = mix(trough, sky, facing * (0.8 - 0.28 * depth));

  // A narrow path of light breaks into separate glints as the surface
  // tilts. Swells closer to the viewer spread the reflection wider.
  float distanceX = (uv.x - sourceX) * clamp(aspect, 4.0, 8.0);
  float spread = 0.13 + 0.59 * depth;
  vec2 alignment = vec2(distanceX / spread + normal.x * 1.55, (normal.y - 0.15) * 3.6);
  float sparkle = exp(-4.4 * dot(alignment, alignment));
  float glimmer = exp(-abs(distanceX) / spread * 1.8) * facing;
  float light = 1.0 - smoothstep(0.32, 0.56, phase) + smoothstep(0.57, 0.92, phase);
  vec3 tint = mix(vec3(1.0, 0.88, 0.62), vec3(0.78, 0.94, 1.0), night);
  float reflection = light * (1.45 * sparkle + 0.65 * glimmer);
  sea = mix(sea, tint, min(1.0, reflection));
  float opacity = smoothstep(0.0, 0.06, depth) * min(1.0, 0.46 + reflection);
  color = vec4(sea * opacity, opacity);
}`;

export function startWaves(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    antialias: false, depth: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return;
  const program = gl.createProgram();
  if (!program) return;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const texture = gl.createTexture();
  if (!texture) {
    gl.deleteProgram(program);
    return;
  }
  // Reuse a small repeating field for all four wave scales.
  const slopes = new Uint8Array(128 * 128 * 2);
  let seed = 42;
  for (let i = 0; i < slopes.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    slopes[i] = seed >>> 24;
  }
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 128, 128, 0, gl.RG, gl.UNSIGNED_BYTE, slopes);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  const time = gl.getUniformLocation(program, "time");
  const aspect = gl.getUniformLocation(program, "aspect");
  const phase = gl.getUniformLocation(program, "phase");
  const sourceX = gl.getUniformLocation(program, "sourceX");
  const style = getComputedStyle(canvas);
  let frame = 0;
  let elapsed = 0;
  let last = 0;
  let nextDraw = 0;
  const pixels = limitedGraphics(navigator) ? 180_000 : 360_000;

  // Limit the background to 30 fps. Cap elapsed time so returning to a
  // suspended tab never sends the crests jumping ahead by several seconds.
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (now < nextDraw - 1) return;
    nextDraw = nextDriftFrame(now, nextDraw);
    elapsed += Math.min(64, now - last) / 1000;
    last = now;
    gl.uniform1f(time, elapsed);
    gl.uniform1f(phase, Number(style.getPropertyValue("--sky-phase")));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!canvas.dataset.ready) canvas.dataset.ready = "true";
  };

  return {
    resize(width: number, height: number) {
      const scale = Math.min(devicePixelRatio, 2, Math.sqrt(pixels / (width * height)));
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(aspect, width / height);
      gl.uniform1f(sourceX, parseFloat(style.getPropertyValue("--sun-x")) / 100);
      if (!frame) frame = requestAnimationFrame(draw);
    },
    pause() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
    dispose() {
      cancelAnimationFrame(frame);
      delete canvas.dataset.ready;
      gl.useProgram(null);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
  };
}
