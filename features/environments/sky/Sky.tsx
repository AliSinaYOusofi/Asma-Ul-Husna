"use client";

import { type CSSProperties, memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { EnvironmentId } from "../options";
import type { EnvironmentBackgroundProps } from "../registry";
import { Landscape } from "./Landscape";
import { GoldenArch } from "./GoldenArch";
import { scenePlaybackRate } from "./sceneTransition";
import styles from "./Sky.module.css";

// Seed the scatter so the server and client render the same sky.
function scatterStars() {
  let seed = 117;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  }

  return Array.from({ length: 40 }, () => ({
    left: `${(random() * 100).toFixed(2)}%`,
    top: `${(random() * 94).toFixed(2)}%`,
    width: `${(1.2 + random() * 1.5).toFixed(2)}px`,
    animationDuration: `${(6 + random() * 10).toFixed(2)}s`,
    animationDelay: `-${(random() * 16).toFixed(2)}s`,
  } satisfies CSSProperties));
}

const starField = (
  <div className={styles.stars}>
    {scatterStars().map((style, index) => <span key={index} className={styles.star} style={style} />)}
    <span className={styles.meteor} />
    <span className={styles.meteor} />
    <span className={styles.meteor} />
  </div>
);

function Ocean() {
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = surface.current;
    if (!canvas) return;
    // ResizeObserver also sees the canvas collapse for reduced motion and
    // forced colors. Leave the still seascape in place in those modes.
    let disposed = false;
    let loading = false;
    let waves: ReturnType<typeof import("./ocean").startWaves>;

    const stop = () => {
      waves?.dispose();
      waves = undefined;
    };
    const sync = async () => {
      if (disposed) return;
      if (!canvas.clientWidth || !canvas.clientHeight) return stop();
      if (document.hidden) return waves?.pause();
      if (!waves && !loading) {
        loading = true;
        const renderer = await import("./ocean").catch(() => null);
        loading = false;
        if (!renderer || disposed || document.hidden || !canvas.clientWidth || !canvas.clientHeight) return;
        waves = renderer.startWaves(canvas);
      }
      waves?.resize(canvas.clientWidth, canvas.clientHeight);
    };
    const lost = (event: Event) => {
      event.preventDefault();
      stop();
    };
    const observer = new ResizeObserver(sync);
    observer.observe(canvas);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      disposed = true;
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", sync);
      document.removeEventListener("visibilitychange", sync);
      stop();
    };
  }, []);

  return (
    <div className={styles.ocean}>
      <canvas ref={surface} />
    </div>
  );
}

function MilkyWay() {
  const surface = useRef<HTMLCanvasElement>(null);
  const ridge = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const canvas = surface.current;
    if (!canvas) return;
    let disposed = false;
    let sky: ReturnType<typeof import("./milkyWay").createMilkyWayRenderer>;
    void import("./milkyWay").then(({ createMilkyWayRenderer }) => {
      if (disposed) return;
      sky = createMilkyWayRenderer(canvas, ridge.current);
      sky?.resume();
    }).catch(() => console.warn("Milky Way unavailable, keeping the photographic sky."));
    return () => {
      disposed = true;
      sky?.dispose();
    };
  }, []);
  return (
    <div className={styles.sky} data-scene="milky-way">
      <div className={styles.galaxy} />
      <canvas ref={surface} className={styles.panorama} />
      <div className={styles.airglow} />
      <div className={styles.horizon}><div ref={ridge} className={styles.ridge} /></div>
    </div>
  );
}

const Scene = memo(function Scene({ scene }: { scene: EnvironmentId }) {
  if (scene === "milky-way") return <MilkyWay />;

  const alpine = scene === "sky" || scene === "valley";
  return (
    <div className={styles.sky} data-scene={scene}>
      <div className={styles.peach} />
      <div className={styles.violet} />
      <div className={styles.night} />
      <div className={styles.sun} />
      <div className={styles.horizon}>
        {alpine && <div className={styles.mountains} />}
        {scene === "ocean" && <Ocean />}
        {(scene === "desert" || scene === "valley") && <Landscape scene={scene} />}
      </div>
      {alpine && <div className={`${styles.clouds} ${styles.far}`} />}
      <div className={styles.afterglow} />
      {alpine && <div className={`${styles.clouds} ${styles.middle}`} />}
      {scene !== "ocean" && <div className={styles.sunlight} />}
      {scene === "sky" && <div className={`${styles.clouds} ${styles.near}`} />}
    </div>
  );
});

type ScenePair = { base: EnvironmentId; incoming: EnvironmentId | null; animate: boolean };

function Scenery({ environment, animate }: { environment: EnvironmentId; animate: boolean }) {
  const stack = useRef<HTMLDivElement>(null);
  const [pair, setPair] = useState<ScenePair>({ base: environment, incoming: null, animate });
  const { base, incoming } = pair;
  // Hydration and motion changes should never create a second landscape.
  if (pair.animate !== animate || (!animate && base !== environment)) {
    setPair({ base: environment, incoming: null, animate });
  } else if (!incoming && base !== environment) {
    setPair({ base, incoming: environment, animate });
  }

  useLayoutEffect(() => {
    const layer = stack.current?.lastElementChild;
    if (!incoming || !layer) return;
    // Only the two finite animations participate. Keep the opaque base until
    // the fade completes, even if the user changes direction more than once.
    const animations = layer.getAnimations();
    const [fade] = animations;
    const horizon = layer.querySelector(`.${styles.horizon}`);
    if (horizon) animations.push(...horizon.getAnimations());
    const progress = fade?.effect?.getComputedTiming().progress ?? 1;
    const rate = scenePlaybackRate(base, incoming, environment, progress);
    for (const animation of animations) animation.updatePlaybackRate(rate);

    let cancelled = false;
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (cancelled) return;
      const settled = rate < 0 ? base : incoming;
      setPair({ base: fade ? settled : environment, incoming: null, animate });
    });
    return () => { cancelled = true; };
  }, [animate, base, incoming, environment]);

  return (
    <div ref={stack}>
      <Scene key={base} scene={base} />
      {incoming && <Scene key={incoming} scene={incoming} />}
    </div>
  );
}

export default function Sky({ environment, colorMode, animation }: EnvironmentBackgroundProps) {
  const sky = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sky.current || animation !== "system") return;
    const { style } = sky.current;
    const mouse = window.matchMedia("(any-pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)");
    let frame: number | undefined;
    let x = 0;
    let y = 0;

    function pan() {
      frame = undefined;
      style.setProperty("--pan-x", `${((0.5 - x / window.innerWidth) * 16).toFixed(2)}px`);
      style.setProperty("--pan-y", `${((0.5 - y / window.innerHeight) * 8).toFixed(2)}px`);
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || event.buttons !== 0) return;
      x = event.clientX;
      y = event.clientY;
      if (frame === undefined) frame = requestAnimationFrame(pan);
    }

    function reset() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      style.removeProperty("--pan-x");
      style.removeProperty("--pan-y");
    }

    function detach() {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
      window.removeEventListener("resize", reset);
      reset();
    }

    function sync() {
      if (!mouse.matches) return detach();
      window.addEventListener("pointermove", move, { passive: true });
      document.addEventListener("pointerleave", reset);
      window.addEventListener("blur", reset);
      window.addEventListener("resize", reset);
    }

    sync();
    mouse.addEventListener("change", sync);
    return () => {
      mouse.removeEventListener("change", sync);
      detach();
    };
  }, [animation]);

  return (
    <div ref={sky} aria-hidden="true" data-color-mode={colorMode} data-animation={animation}
      data-full-moon={environment === "ocean" ? "" : undefined}
      data-milky-way={environment === "milky-way" ? "" : undefined} className={styles.stage}>
      <Scenery environment={environment} animate={animation === "system"} />
      {starField}
      <div className={styles.moon}>
        <div className={styles.moonGlow} />
        <div className={styles.lunarDisc} />
      </div>
      <GoldenArch />
    </div>
  );
}
