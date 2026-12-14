"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useSyncExternalStore, type PointerEvent, type ReactNode } from "react";
import { usePreferences, usePreferencesHydrated } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import { resolveNameArtwork } from "./display-styles";
import type { AutoPlaySettings } from "./autoPlaySettings";
import styles from "./NamePages.module.css";

type Destination = Readonly<{ id: number; slug: string; transliteration: string }>;
type Direction = "previous" | "next";
type NameNavigationProps = Readonly<{
  slug: string;
  playing: boolean;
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

const swipeDistance = 50;
const swipeRatio = 1.5;
const touchSlop = 12;
const arrivalTimeout = 30_000;
const editableOrComposite = "input, textarea, select, [contenteditable]:not([contenteditable='false']), "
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

function NameLink({ destination, direction }: { destination?: Destination; direction: Direction }) {
  const isPrevious = direction === "previous";
  const label = isPrevious ? "Previous" : "Next";
  const Chevron = isPrevious ? ChevronLeft : ChevronRight;
  const icon = <Chevron size={20} strokeWidth={1.4} aria-hidden="true" />;

  return destination ? (
    <Link
      className={styles.stepLink}
      data-direction={direction}
      href={`/names/${destination.slug}`}
      onNavigate={() => requestArrival(destination.slug, direction)}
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
  slug, playing, paused, phase, playbackTransition, onNameReady, onExitComplete, previous, next, position, children,
}: NameNavigationProps) {
  const router = useRouter();
  const animation = usePreferences(preferenceSelectors.animation);
  const displayStyle = usePreferences(preferenceSelectors.displayStyle);
  const preferencesHydrated = usePreferencesHydrated();
  const visible = useSyncExternalStore(subscribeToVisibility, () => !document.hidden, () => true);
  const region = useRef<HTMLDivElement>(null);
  const identity = useRef<HTMLDivElement>(null);
  const touch = useRef<{ id: number; x: number; y: number } | null>(null);

  const navigate = useCallback((destination: Destination, direction: Direction) => {
    requestArrival(destination.slug, direction);
    router.push(`/names/${destination.slug}`);
  }, [router]);

  useLayoutEffect(() => {
    touch.current = null;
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
  }, [slug]);

  useLayoutEffect(() => {
    if (playing) touch.current = null;
  }, [playing]);

  const previousArt = previous && resolveNameArtwork(displayStyle, previous.id);
  const nextArt = next && resolveNameArtwork(displayStyle, next.id);
  const transition = playing && (phase !== "outgoing" || (!paused && visible)) ? phase : undefined;

  useLayoutEffect(() => {
    if (!transition || !preferencesHydrated || !identity.current) return;
    const animations = identity.current.getAnimations({ subtree: transition === "incoming" });
    let cancelled = false;

    void Promise.allSettled(animations.map((item) => item.finished)).then(() => {
      if (cancelled) return;
      if (transition === "outgoing") {
        if (!document.hidden) onExitComplete();
      } else {
        onNameReady(slug);
      }
    });

    return () => { cancelled = true; };
  }, [animation, onExitComplete, onNameReady, preferencesHydrated, slug, transition]);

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
      if (event.pointerType === "touch" && !event.isPrimary) touch.current = null;
    }

    window.addEventListener("popstate", clearArrival);
    window.addEventListener("pointerdown", cancelMultitouch, { passive: true });
    return () => {
      window.removeEventListener("popstate", clearArrival);
      window.removeEventListener("pointerdown", cancelMultitouch);
    };
  }, []);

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
      if (destination) {
        event.preventDefault();
        navigate(destination, event.key === "ArrowLeft" ? "previous" : "next");
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate, next, playing, previous]);

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (playing || event.pointerType !== "touch") return;
    touch.current = null;
    if (
      !event.isPrimary ||
      (event.target instanceof Element && event.target.closest(`a, button, ${editableOrComposite}`))
    ) {
      return;
    }
    touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = touch.current;
    if (playing || !start || start.id !== event.pointerId) return;
    touch.current = null;

    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < swipeDistance || Math.abs(dx) < Math.abs(dy) * swipeRatio) return;

    const destination = dx < 0 ? next : previous;
    if (destination) navigate(destination, dx < 0 ? "next" : "previous");
  }

  function trackSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = touch.current;
    if (!start || start.id !== event.pointerId) return;

    const dx = Math.abs(event.clientX - start.x);
    const dy = Math.abs(event.clientY - start.y);
    if (dy >= touchSlop && dy > dx) touch.current = null;
  }

  function cancelSwipe(event: PointerEvent<HTMLDivElement>) {
    if (touch.current?.id === event.pointerId) touch.current = null;
  }

  return (
    <div
      key={slug}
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
        <div ref={identity} className={styles.nameIdentity}>{children}</div>
        <nav inert={playing} className={styles.nameNavigation} aria-label="Name navigation" data-home-entrance-row="steps">
          <NameLink destination={previous} direction="previous" />
          <NameLink destination={next} direction="next" />
        </nav>
      </header>
    </div>
  );
}
