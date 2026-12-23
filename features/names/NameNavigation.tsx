"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { getNameById, getNameBySlug } from "@/data/names/catalog";
import { languageOptions, resolveLocale } from "@/i18n/locales";
import { useParams, useRouter } from "next/navigation";
import { getNamePath, type NameRouteParams } from "./name-route";
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { usePreferences, usePreferencesHydrated, useMotionPreference } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import { resolveNameArtwork } from "./display-styles";
import { useNameSwipe } from "./useNameSwipe";
import type { AutoPlaySettings } from "./autoPlaySettings";
import styles from "./NamePages.module.css";

type Destination = Readonly<{ id: number; slug: string; transliteration: string; preview: ReactNode }>;
type Direction = "previous" | "next";

// Only keys and swipe physics use physical left/right coordinates.
function orientStep(step: Direction, locale: string): Direction {
  if (languageOptions[resolveLocale(locale)].dir === "ltr") return step;
  return step === "next" ? "previous" : "next";
}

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
const readerOverlay = ":popover-open, dialog[open]";

// Name routes can remount this component. Carry only the explicit navigation intent.
type StepTarget = { id: number };
let arrival: { slug: string; direction: Direction; swiped: boolean; expiresAt: number; target?: StepTarget; from?: number } | null = null;

function queueStep(target: StepTarget, direction: Direction) {
  const next = getNameById(target.id + (direction === "next" ? 1 : -1));
  if (next) target.id = next.id;
}

function useArrowKeys(step: (direction: Direction) => boolean) {
  const { locale } = useParams<Pick<NameRouteParams, "locale">>();
  const handleStep = useEffectEvent((physical: Direction) => step(orientStep(physical, locale)));
  useLayoutEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        (event.key !== "ArrowLeft" && event.key !== "ArrowRight") ||
        event.defaultPrevented || event.repeat || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        (target instanceof Element && (
          target.closest(editableOrComposite) ||
          (target !== document.body && target !== document.documentElement && !target.closest("main"))
        )) || document.querySelector(readerOverlay)
      ) return;
      if (handleStep(event.key === "ArrowLeft" ? "previous" : "next")) event.preventDefault();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}

// A streamed fallback can briefly be the only mounted reader during navigation.
export function usePendingNameKeys(slug: string) {
  useArrowKeys(direction => {
    if (arrival?.slug !== slug || !arrival.target || arrival.expiresAt < performance.now()) return false;
    queueStep(arrival.target, direction);
    return true;
  });
}

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function NameLink({ destination, direction, navigate }: {
  destination?: Destination;
  direction: Direction;
  navigate: (destination: Destination | undefined, direction: Direction) => void;
}) {
  const { locale } = useParams<Pick<NameRouteParams, "locale">>();
  const isPrevious = direction === "previous";
  const shortcut = orientStep(direction, locale) === "previous" ? "ArrowLeft" : "ArrowRight";
  const t = useTranslations("Reader");
  const icon = (
    <svg viewBox="0 0 28 28" width="28" height="28" fill="none" aria-hidden="true">
      <path d="M6 14h18m-7.5-7.5L24 14l-7.5 7.5" stroke="currentColor"
        strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m5.5 11 3 3-3 3-3-3Z" fill="currentColor" />
    </svg>
  );

  return destination ? (
    <Link
      className={styles.stepLink}
      data-direction={direction}
      rel={isPrevious ? "prev" : "next"}
      href={getNamePath(locale, destination.slug)}
      prefetch={true}
      onNavigate={(event) => {
        event.preventDefault();
        navigate(destination, direction);
      }}
      aria-label={t(direction, { name: destination.transliteration })}
      aria-keyshortcuts={shortcut}
    >
      {icon}
    </Link>
  ) : (
    <button className={styles.stepLink} type="button" data-direction={direction}
      aria-label={t(isPrevious ? "previousDisabled" : "nextDisabled")} disabled>
      {icon}
    </button>
  );
}

export function NameNavigation({
  slug, playing, settled, immersive, paused, phase, playbackTransition, onNameReady, onExitComplete, previous, next, position, children,
}: NameNavigationProps) {
  const format = useFormatter();
  const router = useRouter();
  const t = useTranslations("Reader");
  const { locale } = useParams<Pick<NameRouteParams, "locale">>();
  const animation = useMotionPreference();
  const displayStyle = usePreferences(preferenceSelectors.displayStyle);
  const preferencesHydrated = usePreferencesHydrated();
  const motion = preferencesHydrated && animation === "system";
  const visible = useSyncExternalStore(subscribeToVisibility, () => !document.hidden, () => true);
  const region = useRef<HTMLDivElement>(null);
  const identity = useRef<HTMLDivElement>(null);
  const fallbackExit = useRef<Animation | null>(null);
  const pendingStep = useRef<StepTarget | null>(null);
  const [navigating, startNavigation] = useTransition();
  // The component is keyed by slug. Starting or exiting playback on the same
  // Name must never rewind its entrance or change a simple fade into ink.
  const [entrance, setEntrance] = useState(() => {
    if (playing) return playbackTransition === "calligraphy" ? "step" : undefined;
    if (arrival?.swiped && arrival.slug === slug && arrival.expiresAt >= performance.now()) return undefined;
    return "opening";
  });
  const ink = settled ? undefined : entrance;
  const neighbors = { previous, next };
  const finishSwipe = useCallback((physical: Direction) => {
    const direction = orientStep(physical, locale);
    const destination = direction === "next" ? next : previous;
    if (!destination) return;
    // Queue arrow keys against the swiped Name while its route is loading.
    const target = { id: destination.id };
    pendingStep.current = target;
    arrival = { slug: destination.slug, direction, swiped: true, target, expiresAt: performance.now() + arrivalTimeout };
    router.push(getNamePath(locale, destination.slug), { scroll: false });
  }, [locale, previous, next, router]);

  const { track, previews, handlers, reset: resetSwipe } = useNameSwipe({
    enabled: !playing && !navigating && visible,
    motion,
    hasPrevious: !!neighbors[orientStep("previous", locale)],
    hasNext: !!neighbors[orientStep("next", locale)],
    ignore: target => !!pendingStep.current || !!document.querySelector(readerOverlay) ||
      (target instanceof Element && !!target.closest(`a, button, ${editableOrComposite}`)),
    onStep: finishSwipe,
  });

  const navigate = useCallback((destination: Pick<Destination, "id" | "slug"> | undefined, direction: Direction) => {
    // Keep one logical destination while a route or its snapshot is in flight.
    // Opposite inputs cancel out instead of issuing competing router pushes.
    if (pendingStep.current) {
      queueStep(pendingStep.current, direction);
      const exit = fallbackExit.current;
      if (exit && exit.playState === "running" && pendingStep.current.id === getNameBySlug(slug)?.id) {
        pendingStep.current = null;
        fallbackExit.current = null;
        exit.reverse();
        exit.onfinish = () => exit.cancel();
      }
      return;
    }
    if (!destination) return;
    resetSwipe();
    const destinationSlug = destination.slug;
    const target = { id: destination.id };
    pendingStep.current = target;
    function commit() {
      arrival = { slug: destinationSlug, direction, swiped: false, target,
        from: getNameBySlug(slug)?.id, expiresAt: performance.now() + arrivalTimeout };
      startNavigation(() => router.push(getNamePath(locale, destinationSlug), {
        scroll: false,
        transitionTypes: [`name-${direction}`],
      }));
    }

    const node = identity.current;
    const native = typeof document.startViewTransition === "function"
      && CSS.supports("selector(:active-view-transition-type(name-next))");
    if (native || !node?.animate || region.current?.dataset.animation !== "system") {
      return commit();
    }

    // Without snapshots, finish the live exit before replacing the Name.
    const { opacity, translate } = getComputedStyle(node);
    fallbackExit.current?.cancel();
    const exit = node.animate([
      { opacity, translate },
      { opacity: 0.15, translate: `var(--name-exit-${direction}) 0` },
    ], { duration: 150, easing: "ease-in", fill: "forwards" });
    fallbackExit.current = exit;
    void exit.finished.then(() => {
      if (fallbackExit.current === exit) commit();
    }, () => {});
  }, [locale, router, resetSwipe, slug]);

  const cancelExit = useCallback(() => {
    pendingStep.current = null;
    fallbackExit.current?.cancel();
    fallbackExit.current = null;
  }, []);

  useLayoutEffect(() => cancelExit, [playing, cancelExit]);

  useLayoutEffect(() => {
    const exit = fallbackExit.current;
    if (motion || !exit) return;
    // Resolve the pending navigation, then remove the filled animation.
    exit.finish();
    exit.cancel();
  }, [motion]);

  useLayoutEffect(() => {
    resetSwipe();
    const request = arrival;
    arrival = null;
    if (!request || request.slug !== slug || request.expiresAt < performance.now()) return;

    const container = region.current;
    if (!container) return;
    if (!request.swiped) {
      container.dataset.direction = request.direction;
      if (request.from) container.style.setProperty("--previous-number", JSON.stringify(format.number(request.from, { minimumIntegerDigits: 2 })));
    }
    const heading = container.querySelector("h1");
    if (!heading) return;
    heading.focus({ preventScroll: true });
    const { top, bottom } = heading.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) {
      heading.scrollIntoView({ block: "nearest", behavior: "instant" });
    }

    const target = request.target;
    const current = getNameBySlug(slug);
    if (!target || !current) return;
    pendingStep.current = target;
    const snapshot = (document as Document & { activeViewTransition?: ViewTransition }).activeViewTransition;
    const settled = snapshot?.finished ?? Promise.allSettled(
      (identity.current?.getAnimations() ?? []).map(animation => animation.finished)
    );
    const flush = () => {
      if (pendingStep.current !== target) return;
      pendingStep.current = null;
      if (target.id !== current.id) navigate(getNameById(target.id), target.id > current.id ? "next" : "previous");
    };
    void settled.then(flush, flush);
  }, [slug, resetSwipe, navigate, format]);

  const previousArt = previous && resolveNameArtwork(displayStyle, previous.id);
  const nextArt = next && resolveNameArtwork(displayStyle, next.id);
  const transition = playing && (phase !== "outgoing" || (!paused && visible)) ? phase : undefined;

  useLayoutEffect(() => {
    if (!ink && region.current) delete region.current.dataset.direction;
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
      void artwork.decode().catch(() => {});
    }
  }, [nextArt, playing, preferencesHydrated, previousArt]);

  useEffect(() => {
    function clearArrival() {
      arrival = null;
      cancelExit();
      resetSwipe();
    }

    window.addEventListener("popstate", clearArrival);
    return () => {
      window.removeEventListener("popstate", clearArrival);
    };
  }, [cancelExit, resetSwipe]);

  useArrowKeys(direction => {
    const destination = neighbors[direction];
    if (playing || (!destination && !pendingStep.current)) return false;
    navigate(destination, direction);
    return true;
  });

  return (
    <div
      ref={region}
      className={styles.swipeRegion}
      data-animation={motion ? "system" : "reduced"}
      data-auto-play-phase={transition}
      data-auto-play-transition={playing ? playbackTransition : undefined}
      {...handlers}
    >
      <header className={styles.hero}>
        {position}
        <div className={styles.swipeViewport}>
          <div ref={track} className={styles.swipeTrack}>
            <div ref={identity} className={styles.nameIdentity} data-current-name data-ink={ink}
              data-leaving-name={motion && navigating ? true : undefined}>
              {children}
            </div>
            {previews && !playing && [previous, next].map((neighbor, index) => neighbor && (
              <div key={neighbor.slug} className={styles.swipePreview} data-side={index ? "next" : "previous"} inert aria-hidden="true">
                <div className={styles.nameIdentity}>{neighbor.preview}</div>
              </div>
            ))}
          </div>
        </div>
        <nav inert={playing || immersive} className={styles.nameNavigation} aria-label={t("navigation")} data-home-entrance-row="steps">
          <NameLink destination={previous} direction="previous" navigate={navigate} />
          <NameLink destination={next} direction="next" navigate={navigate} />
        </nav>
      </header>
    </div>
  );
}
