import { useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import type { EnvironmentId } from "./options";
import { environments } from "./registry";
import { scenePlaybackRate } from "./sky/sceneTransition";

const motionQuery = "(prefers-reduced-motion: no-preference) and (forced-colors: none)";
const duration = 1050;

function subscribeMotion(change: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

export function scenePalette(id: EnvironmentId) {
  const { appearances } = environments[id];
  return {
    "--space-amount": id === "earth" ? "1" : "0",
    "--full-moon": id === "ocean" ? "1" : "0",
    "--environment-light-foreground": appearances.light.foreground,
    "--environment-dark-foreground": appearances.dark.foreground,
  };
}

/* Milky Way preview loading is disabled with the renderer.
// Wait briefly for the preview and ridge, independently of the large GPU texture.
function prepareMilkyWay(root: HTMLElement) {
  const preview = root.querySelector<HTMLImageElement>('[data-scene="milky-way"] img');
  const ridge = new Image();
  ridge.src = "/assets/environments/sky/alpine-ridge.webp";
  return Promise.race([
    Promise.allSettled([preview?.decode(), ridge.decode()]),
    new Promise(resolve => setTimeout(resolve, 350)),
  ]);
}
*/

type ScenePair = { base: EnvironmentId; incoming: EnvironmentId | null; animate: boolean };

export function useSceneTransition(root: RefObject<HTMLDivElement | null>, selected: EnvironmentId, enabled: boolean) {
  const motion = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const animate = enabled && motion;
  const [pair, setPair] = useState<ScenePair>({ base: selected, incoming: null, animate });
  const { base, incoming } = pair;
  const transition = useRef<{ fade: Animation; ready?: Promise<unknown> } | null>(null);

  if (pair.animate !== animate || (!animate && base !== selected)) {
    setPair({ base: selected, incoming: null, animate });
  } else if (!incoming && base !== selected) {
    setPair({ base, incoming: selected, animate });
  }

  // The two landscapes and all foreground elements inherit this one timeline.
  // Changing direction only changes playback rate, never the current frame.
  useLayoutEffect(() => {
    if (!root.current || !incoming) return;
    const node = root.current;
    node.setAttribute("data-scene-to", incoming);
    const fade = node.animate([
      { ...scenePalette(base), "--scene-mix": "0" },
      { ...scenePalette(incoming), "--scene-mix": "1" },
    ], { duration, easing: "cubic-bezier(.45, 0, .25, 1)", fill: "both" });
    fade.pause();
    transition.current = {
      fade,
      // ready: incoming === "milky-way" ? prepareMilkyWay(node) : undefined,
    };
    return () => {
      fade.cancel();
      transition.current = null;
      // Paint the static colors before restoring the controls' hover fades.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!transition.current) node.removeAttribute("data-scene-to");
      }));
    };
  }, [root, base, incoming]);

  useLayoutEffect(() => {
    const current = transition.current;
    if (!current || !incoming) return;
    const { fade, ready } = current;
    const progress = Number(fade.currentTime) / duration;
    const rate = scenePlaybackRate(base, incoming, selected, progress);
    const destination = rate < 0 ? base : incoming;
    let cancelled = false;
    async function play() {
      await (rate > 0 ? ready : undefined);
      if (cancelled) return;
      // Reversing while the preview loads must not rewind from the far end.
      if (rate > 0 ? progress < 1 : progress > 0) {
        fade.updatePlaybackRate(rate);
        if (fade.playState !== "running") fade.play();
        await fade.finished.catch(() => {});
      }
      if (!cancelled) setPair({ base: destination, incoming: null, animate });
    }
    void play();
    return () => { cancelled = true; };
  }, [animate, base, incoming, selected]);

  return { base, incoming };
}
