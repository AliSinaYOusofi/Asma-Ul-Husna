import {
  BackSide, Color, DirectionalLight, MathUtils, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PerspectiveCamera, Scene,
  RepeatWrapping, SphereGeometry, SRGBColorSpace, Texture, WebGPURenderer,
} from "three/webgpu";
import {
  bumpMap, cameraPosition, color, lightPosition, lightTargetPosition, max, mix,
  normalWorldGeometry, output, positionWorld, texture, uniform, uv, vec2, vec3, vec4,
} from "three/tsl";
import { limitedGraphics, nextDriftFrame, scenePixels } from "./renderBudget";
import { meaningBottom } from "./earthFraming";

async function loadEarthTextures(canvas: HTMLCanvasElement, images: HTMLImageElement[]) {
  const mobile = Math.min(canvas.clientWidth, canvas.clientHeight) <= 600 || matchMedia("(pointer: coarse)").matches;
  const size = mobile || canvas.clientWidth < 2048 || limitedGraphics(navigator) ? 2048 : 4096;
  const load = async (map: string) => {
    const image = new Image();
    images.push(image);
    image.src = `/assets/environments/earth/earth_${map}_${size}.jpg`;
    await image.decode();
    return new Texture(image);
  };
  const [day, night, surface] = await Promise.all([load("day"), load("night"), load("bump_roughness_clouds")]);
  day.colorSpace = night.colorSpace = SRGBColorSpace;
  surface.wrapS = RepeatWrapping;
  // Keep the packed bump, roughness and cloud channels in their original numeric space.
  return { day, night, surface };
}

// Adapted from three.js r187 webgpu_tsl_earth (MIT). See /assets/environments/earth/three-LICENSE.txt.
export async function startEarth(canvas: HTMLCanvasElement, signal: AbortSignal, fallback: () => void) {
  if (signal.aborted) return;
  const renderer = new WebGPURenderer({ canvas, alpha: true });
  renderer.onDeviceLost = fallback;
  await renderer.init();
  if (signal.aborted) return renderer.dispose();

  const scene = new Scene();
  const camera = new PerspectiveCamera(25, 1, 0.1, 100);
  camera.position.set(4.5, 2, 3);
  const restingPosition = camera.position.clone();
  const restingDistance = Math.sqrt(restingPosition.lengthSq() - 1);
  const sun = new DirectionalLight(0xffffff, 2);
  scene.add(sun);

  let globe: Mesh<SphereGeometry, MeshStandardNodeMaterial> | undefined;
  let atmosphere: MeshBasicNodeMaterial | undefined;
  const cloudOffset = uniform(0);
  const stage = canvas.closest("[data-animation]");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const root = canvas.closest("[data-environment]");
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  const nightAmount = uniform(0);
  function updateLighting() {
    // Follow the shared CSS transition, including a reversal partway through sunset.
    const phase = Number(getComputedStyle(root ?? canvas).getPropertyValue("--sky-phase"));
    nightAmount.value = phase;
    sun.position.set(1.25 - 4.25 * phase, 1.7 - 2.52 * phase, 3 - 1.4 * phase);
    sun.intensity = 2.25 - 0.55 * phase;
  }
  function refreshLighting() {
    if (!globe || signal.aborted || document.hidden || !canvas.clientWidth || !canvas.clientHeight) return;
    updateLighting();
    render();
  }
  function render() {
    try {
      renderer.render(scene, camera);
      canvas.dataset.ready ??= "";
    } catch { fallback(); }
  }
  const palette = new MutationObserver(refreshLighting);
  const reduced = () => motion.matches || stage?.getAttribute("data-animation") === "reduced";
  const entranceDuration = 2.6;
  let entranceTime = reduced() ? entranceDuration : 0;
  let frameCamera: ((preview?: boolean) => void) | undefined;
  let horizon = 0, targetHorizon = 0, viewWidth = 0, viewHeight = 0;
  const limited = limitedGraphics(navigator);
  let nextDraw = 0;
  let previous: number | undefined;
  let level = 0, elapsed = 0, frames = 0, smooth = 0;
  function tick(now: number) {
    if (!globe || signal.aborted) return;
    const seconds = Math.min(now - (previous ?? now), 64) / 1000;
    previous = now;
    const movingCamera = entranceTime < entranceDuration || horizon !== targetHorizon;
    if (movingCamera) {
      entranceTime = Math.min(entranceTime + seconds, entranceDuration);
      horizon = MathUtils.damp(horizon, targetHorizon, 14, seconds);
      if (Math.abs(horizon - targetHorizon) < 0.25) horizon = targetHorizon;
      frameCamera?.();
    }
    // One turn in 15 minutes, with clouds drifting east relative to the ground.
    globe.rotation.y += seconds * (2 * Math.PI / 900);
    cloudOffset.value = (cloudOffset.value - seconds / 3600) % 1;
    const changingTheme = root?.hasAttribute("data-theme-changing");
    if (changingTheme) updateLighting();
    elapsed += seconds;
    if (seconds > 0) frames++;
    if (elapsed >= 1.25) {
      const fps = frames / elapsed;
      smooth = fps > 54 ? smooth + 1 : 0;
      frames = elapsed = 0;
      const prior = level;
      if (fps < 40 && level < 3) level++;
      if (smooth >= 4 && level > 0) level--;
      if (level !== prior) return syncMotion();
    }
    // Sample every frame for adaptive quality, but draw the slow drift at 30 fps.
    if (!movingCamera && !changingTheme && !root?.hasAttribute("data-scene-to")) {
      if (now < nextDraw - 1) return;
      nextDraw = nextDriftFrame(now, nextDraw);
    }
    render();
  }
  function syncMotion() {
    previous = undefined;
    nextDraw = 0;
    frames = elapsed = smooth = 0;
    if (reduced()) entranceTime = entranceDuration;
    if (!document.hidden) draw();
    if (signal.aborted) return;
    const still = document.hidden || reduced();
    void renderer.setAnimationLoop(!still && globe && canvas.clientWidth && canvas.clientHeight ? tick : null);
  }
  const preferences = new MutationObserver(syncMotion);
  let meaning: HTMLElement | undefined;
  function trackMeaning() {
    const lines = root?.querySelectorAll<HTMLElement>("[data-name-meaning]") ?? [];
    const visible = Array.from(lines).find(line => line.getClientRects().length);
    if (visible === meaning) return;
    if (meaning) observer.unobserve(meaning);
    meaning = visible;
    if (meaning) observer.observe(meaning);
  }
  function draw() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (signal.aborted || !width || !height) return;
    const textBottom = meaningBottom(meaning);
    const radius = MathUtils.clamp(width * 0.9, height * 0.5, height * 2.25);
    const wide = MathUtils.smoothstep(width / height, 0.5, 1.4);
    const baseline = height * (0.65 + 0.11 * wide * MathUtils.smoothstep(height, 430, 720));
    targetHorizon = Math.max(baseline, textBottom + radius * 0.018 + 12);
    // Ease between different line counts, but fit a new viewport immediately.
    if (width !== viewWidth || height !== viewHeight || reduced() || !globe) horizon = targetHorizon;
    viewWidth = width;
    viewHeight = height;
    const focal = camera.getFocalLength() / camera.getFilmHeight();
    camera.zoom = radius * restingDistance / (height * focal);
    // Cache layout for the approach so animation frames only update the 3D camera.
    frameCamera = (preview = false) => {
      const away = 1 - MathUtils.smootherstep(entranceTime, 0, entranceDuration);
      camera.position.copy(restingPosition).multiplyScalar(1 + 0.28 * away).applyAxisAngle(camera.up, 0.11 * away);
      camera.lookAt(0, 0, 0);
      const projectedRadius = radius * restingDistance / Math.sqrt(camera.position.lengthSq() - 1);
      const center = horizon + projectedRadius + Math.max(0, height - horizon) * 0.32 * away;
      camera.setViewOffset(width, height, 0, height / 2 - center, width, height);
      if (preview) {
        canvas.parentElement?.style.setProperty("--earth-radius", `${projectedRadius}px`);
        canvas.parentElement?.style.setProperty("--earth-center", `${center}px`);
      }
    };
    frameCamera(true);
    if (!globe) return;
    const pixels = scenePixels(Math.min(width, height) <= 600 || matchMedia("(pointer: coarse)").matches, limited);
    const limit = Math.min(devicePixelRatio, 2, Math.sqrt(pixels / (width * height)), 4096 / Math.max(width, height));
    const ratio = limit * (reduced() ? 1 : 1 - level * 0.12);
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setDrawingBufferSize(width, height, ratio);
    }
    refreshLighting();
  }
  const observer = new ResizeObserver(syncMotion);
  observer.observe(canvas);
  const navigation = new MutationObserver(trackMeaning);
  if (root) navigation.observe(root, { childList: true, subtree: true });
  trackMeaning();
  const textures: Texture[] = [];
  const images: HTMLImageElement[] = [];
  function dispose() {
    delete canvas.dataset.ready;
    for (const image of images) image.removeAttribute("src");
    signal.removeEventListener("abort", dispose);
    observer.disconnect();
    navigation.disconnect();
    preferences.disconnect();
    palette.disconnect();
    systemTheme.removeEventListener("change", refreshLighting);
    motion.removeEventListener("change", syncMotion);
    document.removeEventListener("visibilitychange", syncMotion);
    void renderer.setAnimationLoop(null);
    globe?.geometry.dispose();
    globe?.material.dispose();
    atmosphere?.dispose();
    for (const texture of textures) texture.dispose();
    void renderer.dispose();
  }
  signal.addEventListener("abort", dispose);

  try {
    const maps = await loadEarthTextures(canvas, images);
    if (signal.aborted) {
      for (const texture of Object.values(maps)) texture.dispose();
      return;
    }
    textures.push(...Object.values(maps));
    const anisotropy = Math.max(1, Math.min(limited ? 2 : 8, renderer.getMaxAnisotropy()));
    for (const texture of textures) {
      texture.anisotropy = anisotropy;
      texture.needsUpdate = true;
      renderer.initTexture(texture);
    }
    const material = new MeshStandardNodeMaterial();
    const surface = texture(maps.surface);
    const cloudUV = uv().add(vec2(cloudOffset, 0));
    const clouds = texture(maps.surface, cloudUV).b.smoothstep(0.2, 1);
    material.colorNode = mix(texture(maps.day).rgb, vec3(1), clouds.mul(2));
    // The green channel is dark over water. Clouds soften the sun's reflection.
    const ocean = surface.g.smoothstep(0.08, 0.85).oneMinus().mul(clouds.smoothstep(0.01, 0.32).oneMinus());
    material.roughnessNode = mix(0.72, 0.24, ocean);
    material.normalNode = bumpMap(max(surface.r, clouds));

    // Use the smooth sphere normal so terrain relief doesn't break up the twilight boundary.
    const sunDirection = lightPosition(sun).sub(lightTargetPosition(sun)).normalize();
    const sunElevation = normalWorldGeometry.dot(sunDirection);
    const daylight = sunElevation.smoothstep(-0.2, 0.35);
    const night = texture(maps.night).rgb.mul(nightAmount.mul(0.55).add(1));
    const view = cameraPosition.sub(positionWorld).normalize();
    const rim = normalWorldGeometry.dot(view).abs().oneMinus();
    const twilight = mix(color(0xf58b59), color(0x68beff), sunElevation.smoothstep(-0.13, 0.16));
    const airColor = mix(color(0x397cdf), twilight, sunElevation.smoothstep(-0.3, 0.04));
    const airLight = max(nightAmount.mul(0.16), sunElevation.smoothstep(-0.27, 0.43));
    const reflection = color(0x519fe6).mul(ocean).mul(rim.pow(3).mul(0.3).add(0.018));
    const surfaceLight = mix(night, output.rgb.add(reflection), daylight);
    const haze = rim.pow(6).mul(airLight).mul(0.8);
    material.outputNode = vec4(mix(surfaceLight, airColor, haze), output.a);

    globe = new Mesh(new SphereGeometry(1, 128, 96), material);
    globe.rotation.set(-0.9, -1.78, 0.55, "ZXY");
    scene.add(globe);
    // The back of the shell is occluded by Earth except along the outer rim.
    atmosphere = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, depthWrite: false });
    const shellScale = 1.017;
    const edge = 1 - Math.sqrt(1 - 1 / (shellScale * shellScale));
    const glow = rim.remapClamp(edge, 1, 1, 0).pow(4).mul(airLight);
    atmosphere.outputNode = vec4(airColor, glow);
    const shell = new Mesh(globe.geometry, atmosphere);
    shell.scale.setScalar(shellScale);
    scene.add(shell);
    scene.background = new Color(0x01030a);
    if (root) palette.observe(root, { attributeFilter: ["data-color-mode", "data-theme-changing", "data-animation"] });
    systemTheme.addEventListener("change", refreshLighting);
    if (stage) preferences.observe(stage, { attributeFilter: ["data-animation"] });
    motion.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncMotion);
    syncMotion();
  } catch (error) {
    if (signal.aborted) return;
    dispose();
    throw error;
  }
}
