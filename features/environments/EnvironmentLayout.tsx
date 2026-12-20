"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type TransitionEvent } from "react";
import { useSelectedLayoutSegments } from "next/navigation";
import { usePreferences, usePreferencesHydrated, useMotionPreference } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import { environments } from "./registry";
import { scenePalette, useSceneTransition } from "./useSceneTransition";
import styles from "./EnvironmentLayout.module.css";

// Hover fades would otherwise restart on every frame of the shared palette.
function trackThemeTransition(event: TransitionEvent<HTMLDivElement>) {
  const root = event.currentTarget;
  if (event.target !== root || event.propertyName !== "--sky-phase") return;
  if (event.type === "transitionrun") {
    root.dataset.themeChanging = "";
    return;
  }

  // Paint the final palette before restoring hover durations. A reversal can
  // cancel the old transition and start a new one in the same frame.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const reversing = root.getAnimations().some(a => "transitionProperty" in a && a.transitionProperty === "--sky-phase");
    if (!reversing) delete root.dataset.themeChanging;
  }));
}

export function EnvironmentLayout({ children }: { children: ReactNode }) {
  const segments = useSelectedLayoutSegments();
  const usesPaperLayout = segments.length === 1 && (
    segments[0] === "names" || segments[0] === "study" || segments[0] === "bookmarks"
  );
  const environment = usePreferences(preferenceSelectors.environment);
  const colorMode = usePreferences(preferenceSelectors.colorMode);
  const animation = useMotionPreference();
  const hydrated = usePreferencesHydrated();
  const container = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const [showScene, setShowScene] = useState(!usesPaperLayout);
  if (!usesPaperLayout && !showScene) setShowScene(true);

  useLayoutEffect(() => {
    if (!hydrated || animation !== "reduced" || !container.current) return;
    // An in-flight transition can outlive its CSS duration rule. Finish it
    // along with scripted motion so pending swipes and reviews still commit.
    for (const item of container.current.getAnimations({ subtree: true })) {
      if (item.playState === "running" && Number.isFinite(item.effect?.getComputedTiming().endTime)) item.finish();
    }
    (document as Document & { activeViewTransition?: ViewTransition }).activeViewTransition?.skipTransition();
  }, [animation, hydrated]);

  // Keep the live sky behind the outgoing page, then release its renderers.
  useEffect(() => {
    if (!usesPaperLayout || !backdrop.current) return;
    let cancelled = false;
    const fades = backdrop.current.getAnimations().map((item) => item.finished);
    void Promise.allSettled(fades).then(() => {
      if (!cancelled) setShowScene(false);
    });
    return () => { cancelled = true; };
  }, [usesPaperLayout]);

  // React skips view transitions on Back/Forward. Track history without
  // intercepting navigation or taking over focus and scroll restoration.
  const historyPath = useRef<string | null>(null);
  useEffect(() => {
    function onHistory() {
      historyPath.current = location.pathname;
    }
    window.addEventListener("popstate", onHistory, true);
    return () => window.removeEventListener("popstate", onHistory, true);
  }, []);

  const route = segments.join("/");
  const previousRoute = useRef({ route, usesPaperLayout });
  useLayoutEffect(() => {
    const previous = previousRoute.current;
    previousRoute.current = { route, usesPaperLayout };
    if (previous.route === route || !container.current) return;
    const restoring = historyPath.current === location.pathname;
    historyPath.current = null;
    const native = typeof document.startViewTransition === "function" && CSS.supports("view-transition-class: page");
    const insideReader = !previous.usesPaperLayout && !usesPaperLayout;
    if (!restoring && (native || insideReader)) return;
    if (animation === "reduced") return;

    // Cached pages can still be mounted inside a hidden Activity.
    const page = Array.from(container.current.querySelectorAll("main")).find(node => node.getClientRects().length);
    if (!page) return;
    const entrance = page.animate(
      [{ opacity: 0, translate: "0 10px" }, { opacity: 1, translate: "0 0" }],
      { duration: 300, easing: "cubic-bezier(.18, .75, .25, 1)" },
    );
    return () => entrance.cancel();
  }, [route, usesPaperLayout, animation]);

  const [opening, setOpening] = useState<"home" | "name" | null>(() => {
    if (segments.length === 0) return "home";
    return segments[0] === "names" && segments.length === 2 ? "name" : null;
  });
  const openingHome = opening === "home" && segments.length === 0;

  // Retire the entrance after its first run, including when motion is off.
  // Only observe finite entrance elements, since the sky has infinite animations.
  useEffect(() => {
    if (!opening || !hydrated || !container.current) return;
    const items = container.current.querySelectorAll("[data-environment-entrance], [data-home-entrance], [data-home-entrance-row] > *");
    const animations = Array.from(items).flatMap((item) => item.getAnimations());
    let cancelled = false;
    void Promise.allSettled(animations.map((item) => item.finished)).then(() => {
      if (!cancelled) setOpening(null);
    });
    return () => { cancelled = true; };
  }, [hydrated, opening, openingHome]);

  const { base, incoming } = useSceneTransition(container, environment, hydrated && animation === "system" && !usesPaperLayout);
  const { Background } = environments[base];
  const credit = [incoming, base].find(scene => scene === "earth" || scene === "milky-way");

  return (
    <div
      ref={container}
      className={styles.environment}
      style={scenePalette(base) as CSSProperties}
      onTransitionRun={trackThemeTransition}
      onTransitionEnd={trackThemeTransition}
      onTransitionCancel={trackThemeTransition}
      data-home={openingHome ? "" : undefined}
      data-opening={opening ?? undefined}
      data-paper-layout={usesPaperLayout}
      data-environment={environment}
      data-color-mode={colorMode}
      data-animation={hydrated ? animation : "reduced"}
      data-preferences-ready={hydrated}
    >
      {showScene && (
        <div ref={backdrop} className={styles.backdrop}>
          <Background environment={base} incoming={incoming} colorMode={colorMode} animation={hydrated ? animation : "reduced"} />
        </div>
      )}
      <div className={styles.content}>
        {children}
        {!usesPaperLayout && (
          <small className={styles.credit} inert={!credit}>
            <span>
              {credit === "earth"
                ? <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a>
                : <a href="https://www.eso.org/public/images/eso0932a/">ESO/S. Brunier</a>}
              {" · "}<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
              {" · "}{credit === "earth" ? <a href="/assets/environments/earth/credits.txt">Adapted</a> : "Cropped and tinted"}
            </span>
          </small>
        )}
      </div>
    </div>
  );
}
