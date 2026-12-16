"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, useTransition, type PointerEvent, type ReactNode } from "react";
import { usePreferences, usePreferencesHydrated } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import { resolveNameArtwork } from "./display-styles";
import { measureSwipe } from "./nameSwipe";
import type { AutoPlaySettings } from "./autoPlaySettings";
import styles from "./NamePages.module.css";

type Destination = Readonly<{ id: number; slug: string; transliteration: string }>;
type Direction = "previous" | "next";
type NameNavigationProps = Readonly<{
  slug: string;
  playing: boolean;
  settled: boolean;
  immersive: boolean;
  paused: boolean;
  phase: "reading" | "outgoing" | "incoming";
  playbackTransition: AutoPlaySettings["transition"];
  onNameReady: (slug: string) => void;
  onExitComplete: () => void;
  previous?: Destination;
  next?: Destination;
  position: ReactNode;
  children: ReactNode;
}>;

const arrivalTimeout = 30_000;
const editableOrComposite = "dialog, [role='dialog'], input, textarea, select, [contenteditable]:not([contenteditable='false']), "
  + "[role='combobox'], [role='grid'], [role='listbox'], [role='menu'], [role='radiogroup'], "
  + "[role='slider'], [role='spinbutton'], [role='tablist'], [role='tree']";

// Name routes can remount this component. Carry only the explicit navigation intent.
let arrival: { slug: string; direction: Direction; expiresAt: number } | null = null;

function requestArrival(slug: string, direction: Direction) {
  arrival = { slug, direction, expiresAt: performance.now() + arrivalTimeout };
}

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function NameLink({ destination, direction, navigate }: {
  destination?: Destination;
  direction: Direction;
  navigate: (destination: Destination, direction: Direction) => void;
}) {
  const isPrevious = direction === "previous";
  const label = isPrevious ? "Previous" : "Next";
  const icon = (
    <svg viewBox="0 0 28 28" width="28" height="28" fill="none" aria-hidden="true">
      <g transform={isPrevious ? "translate(28 0) scale(-1 1)" : undefined}>
        <path d="M6 14h18m-7.5-7.5L24 14l-7.5 7.5" stroke="currentColor"
          strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m5.5 11 3 3-3 3-3-3Z" fill="currentColor" />
      </g>
    </svg>
  );

  return destination ? (
    <Link
      className={styles.stepLink}
      data-direction={direction}
      href={`/names/${destination.slug}`}
      onNavigate={(event) => {
        event.preventDefault();
        navigate(destination, direction);
      }}
      aria-label={`${label} Name, ${destination.transliteration}`}
      aria-keyshortcuts={isPrevious ? "ArrowLeft" : "ArrowRight"}
    >
      {icon}
    </Link>
  ) : (
    <button className={styles.stepLink} type="button" aria-label={`${label} Name`} disabled>
      {icon}
    </button>
  );
}

export function NameNavigation({
  slug, playing, settled, immersive, paused, phase, playbackTransition, onNameReady, onExitComplete, previous, next, position, children,
}: NameNavigationProps) {
  const router = useRouter();
  const animation = usePreferences(preferenceSelectors.animation);
  const displayStyle = usePreferences(preferenceSelectors.displayStyle);
  const preferencesHydrated = usePreferencesHydrated();
  const visible = useSyncExternalStore(subscribeToVisibility, () => !document.hidden, () => true);
  const region = useRef<HTMLDivElement>(null);
  const identity = useRef<HTMLDivElement>(null);
  const [navigating, startNavigation] = useTransition();
  // The component is keyed by slug. Starting or exiting playback on the same
  // Name must never rewind its entrance or change a simple fade into ink.
  const [entrance, setEntrance] = useState(() => !playing ? "opening" : playbackTransition === "calligraphy" ? "step" : undefined);
  const ink = settled ? undefined : entrance;
  const touch = useRef<{ id: number; x: number; y: number } | null>(null);

  const resetSwipe = useCallback(() => {
    touch.current = null;
    const node = identity.current;
    if (!node) return;
    delete node.dataset.dragging;
    node.style.removeProperty("--swipe-x");
  }, []);

  const navigate = useCallback((destination: Destination, direction: Direction) => {
    requestArrival(destination.slug, direction);
    startNavigation(() => router.push(`/names/${destination.slug}`, { scroll: false }));
  }, [router]);

  useLayoutEffect(() => {
    resetSwipe();
    const request = arrival;
    arrival = null;
    if (!request || request.slug !== slug || request.expiresAt < performance.now()) return;

    const container = region.current;
    if (!container) return;
    container.dataset.direction = request.direction;
    const heading = container.querySelector("h1");
    if (!heading) return;
    heading.focus({ preventScroll: true });
    const { top, bottom } = heading.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) {
      heading.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }, [slug, resetSwipe]);

  useLayoutEffect(() => {
    if (playing || !visible) resetSwipe();
  }, [playing, visible, resetSwipe]);

  const previousArt = previous && resolveNameArtwork(displayStyle, previous.id);
  const nextArt = next && resolveNameArtwork(displayStyle, next.id);
  const transition = playing && (phase !== "outgoing" || (!paused && visible)) ? phase : undefined;

  useLayoutEffect(() => {
    if ((!transition && !ink) || !preferencesHydrated || !identity.current) return;
    const animations = identity.current.getAnimations({ subtree: transition !== "outgoing" });
    let cancelled = false;

    void Promise.allSettled(animations.map((item) => item.finished)).then(() => {
      if (cancelled) return;
      if (transition === "outgoing") {
        if (!document.hidden) onExitComplete();
      } else {
        // Retire the masks after one pass, even when motion was disabled.
        setEntrance(undefined);
        if (transition) onNameReady(slug);
      }
    });

    return () => { cancelled = true; };
  }, [animation, ink, onExitComplete, onNameReady, preferencesHydrated, slug, transition]);

  useEffect(() => {
    if (!preferencesHydrated) return;
    for (const src of [playing ? undefined : previousArt, nextArt]) {
      if (!src) continue;
      const artwork = new Image();
      artwork.src = src;
      if (src === nextArt) void artwork.decode().catch(() => {});
    }
  }, [nextArt, playing, preferencesHydrated, previousArt]);

  useEffect(() => {
    function clearArrival() {
      arrival = null;
    }

    function cancelMultitouch(event: globalThis.PointerEvent) {
      if (event.pointerType === "touch" && !event.isPrimary) resetSwipe();
    }

    window.addEventListener("popstate", clearArrival);
    window.addEventListener("pointerdown", cancelMultitouch, { passive: true });
    window.addEventListener("blur", resetSwipe);
    window.addEventListener("resize", resetSwipe);
    return () => {
      window.removeEventListener("popstate", clearArrival);
      window.removeEventListener("pointerdown", cancelMultitouch);
      window.removeEventListener("blur", resetSwipe);
      window.removeEventListener("resize", resetSwipe);
    };
  }, [resetSwipe]);

  useEffect(() => {
    if (playing) return;
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        event.defaultPrevented || event.repeat || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        (target instanceof Element && (
          target.closest(editableOrComposite) ||
          (target !== document.body && target !== document.documentElement && !target.closest("main"))
        ))
      ) {
        return;
      }

      const destination = event.key === "ArrowLeft" ? previous
        : event.key === "ArrowRight" ? next
        : undefined;
      if (destination && !document.querySelector(":popover-open")) {
        event.preventDefault();
        navigate(destination, event.key === "ArrowLeft" ? "previous" : "next");
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate, next, playing, previous]);

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (playing || navigating || event.pointerType !== "touch") return;
    resetSwipe();
    if (
      !event.isPrimary ||
      (event.target instanceof Element && event.target.closest(`a, button, ${editableOrComposite}`))
    ) {
      return;
    }
    touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = touch.current;
    if (playing || !start || start.id !== event.pointerId) return;
    resetSwipe();
    const { destination } = measureSwipe(event.clientX - start.x, event.clientY - start.y, !!previous, !!next);
    if (destination === "next" && next) navigate(next, destination);
    if (destination === "previous" && previous) navigate(previous, destination);
  }

  function trackSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = touch.current;
    if (!start || start.id !== event.pointerId) return;

    const { vertical, offset } = measureSwipe(event.clientX - start.x, event.clientY - start.y, !!previous, !!next);
    if (vertical) return resetSwipe();
    const node = identity.current;
    if (!node || animation === "reduced") return;
    node.dataset.dragging = "";
    node.style.setProperty("--swipe-x", `${offset.toFixed(2)}px`);
  }

  function cancelSwipe(event: PointerEvent<HTMLDivElement>) {
    if (touch.current?.id === event.pointerId) resetSwipe();
  }

  return (
    <div
      ref={region}
      className={styles.swipeRegion}
      data-animation={preferencesHydrated ? animation : "reduced"}
      data-auto-play-phase={transition}
      data-auto-play-transition={playing ? playbackTransition : undefined}
      onPointerDown={startSwipe}
      onPointerMove={trackSwipe}
      onPointerUp={endSwipe}
      onPointerCancel={cancelSwipe}
      onLostPointerCapture={cancelSwipe}
    >
      <header className={styles.hero}>
        {position}
        <div ref={identity} className={styles.nameIdentity} data-ink={ink} data-leaving={navigating || undefined}>
          {children}
        </div>
        <nav inert={playing || immersive} className={styles.nameNavigation} aria-label="Name navigation" data-home-entrance-row="steps">
          <NameLink destination={previous} direction="previous" navigate={navigate} />
          <NameLink destination={next} direction="next" navigate={navigate} />
        </nav>
      </header>
    </div>
  );
}
