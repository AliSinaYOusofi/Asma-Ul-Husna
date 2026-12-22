import { useEffect, useRef } from "react";
import { meaningBottom } from "./earthFraming";
import styles from "./Sky.module.css";

function frameStill(canvas: HTMLCanvasElement) {
  const root = canvas.closest("[data-environment]");
  const sky = canvas.parentElement;
  if (!root || !sky) return;
  let lines: HTMLElement[] = [];
  const resize = new ResizeObserver(() => {
    const visible = lines.find(line => line.getClientRects().length);
    sky.style.setProperty("--still-min-top", `${meaningBottom(visible) + 12}px`);
  });
  const track = () => {
    const next = Array.from(root.querySelectorAll<HTMLElement>("[data-name-meaning]"));
    if (next.length === lines.length && next.every((line, i) => line === lines[i])) return;
    lines = next;
    resize.disconnect();
    resize.observe(canvas);
    lines.forEach(line => resize.observe(line));
  };
  const navigation = new MutationObserver(track);
  navigation.observe(root, { childList: true, subtree: true });
  track();
  return () => { navigation.disconnect(); resize.disconnect(); };
}

export function Earth({ incoming }: { incoming: boolean }) {
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = surface.current;
    if (!canvas || incoming) return;
    const controller = new AbortController();
    let stopFraming: (() => void) | undefined;
    const fallback = () => {
      if (controller.signal.aborted) return;
      controller.abort();
      stopFraming = frameStill(canvas);
      canvas.parentElement?.setAttribute("data-fallback", "");
    };
    const load = () => import("./earthScene")
      .then(({ startEarth }) => startEarth(canvas, controller.signal, fallback))
      .catch(fallback);
    const observer = new ResizeObserver(start);
    function start() {
      if (!canvas || document.hidden || !canvas.clientWidth || !canvas.clientHeight) return;
      observer.disconnect();
      document.removeEventListener("visibilitychange", start);
      void load();
    }
    observer.observe(canvas);
    document.addEventListener("visibilitychange", start, { signal: controller.signal });
    return () => { observer.disconnect(); controller.abort(); stopFraming?.(); };
  }, [incoming]);

  return (
    <div className={styles.sky} data-scene="earth">
      <canvas ref={surface} className={styles.earthCanvas} />
      <div className={styles.earthSky} />
    </div>
  );
}
