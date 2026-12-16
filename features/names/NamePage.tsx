"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Pause, Play, X } from "lucide-react";
import { useCallback, useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { getNameById, getNameBySlug, getNameTranslation, names, type NameRecord } from "@/data/names/catalog";
import { PronunciationPlayer } from "@/features/audio/PronunciationPlayer";
import { BookmarkButton } from "@/features/bookmarks/BookmarkButton";
import { MemorizedButton } from "@/features/memorization/MemorizedButton";
import { useImmersive, usePreferences, usePreferencesHydrated, useProgress, useProgressHydrated, useSetAutoPlayFocus, useSetReadingTiming } from "@/stores/StoreProvider";
import { progressSelectors } from "@/stores/progress";
import { preferenceSelectors } from "@/stores/preferences";
import { NameNavigation } from "./NameNavigation";
import { PreferredNameArt } from "./PreferredNameArt";
import { useAutoPlay } from "./useAutoPlay";
import { AutoPlaySettingsDialog } from "./AutoPlaySettingsDialog";
import { defaultAutoPlaySettings, getAutoPlayReadingMs, type AutoPlaySettings } from "./autoPlaySettings";
import styles from "./NamePages.module.css";
import actions from "./NameActions.module.css";

// The canonical Name route can remount the explorer after playback ends.
let focusArrival: { slug: string; restoredAt: number; restart: AutoPlaySettings | null } | null = null;

function focusControl(button: HTMLButtonElement | null) {
  if (!button) return;
  button.focus({ preventScroll: true });
  const { top, bottom } = button.getBoundingClientRect();
  if (top < 0 || bottom > window.innerHeight) {
    button.scrollIntoView({ block: "nearest", behavior: "instant" });
  }
}

export function NamePage({ name, linkToName = false }: { name: NameRecord; linkToName?: boolean }) {
  const hydrated = useProgressHydrated();
  const savedId = useProgress(progressSelectors.lastViewedNameId);
  const { bfcacheId } = useRouter();
  // Snapshot each new Home visit. Auto Play and other tabs can save without
  // moving this reader, while a logo click refreshes even a cached Home page.
  const [home, setHome] = useState<{ visit: string; name: NameRecord } | null>(null);
  if (linkToName && hydrated && home?.visit !== bfcacheId) {
    setHome({ visit: bfcacheId, name: savedId ? getNameById(savedId) ?? name : name });
  }
  const initial = linkToName && home ? home.name : name;
  return <NameExplorer key={`${bfcacheId}-${initial.slug}`} initialName={initial} linkToName={linkToName} />;
}

// A cold route can stream its loading boundary before the page. Keep the same
// Name there without consuming focus or the queued restart meant for the page.
export function PendingAutoPlayExit({ children }: { children: ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  const [name] = useState(() => focusArrival?.slug === slug ? getNameBySlug(slug) : undefined);
  return name && name.slug === slug ? <NameExplorer initialName={name} linkToName={false} pending /> : children;
}

function NameExplorer({ initialName, linkToName, pending = false }: {
  initialName: NameRecord;
  linkToName: boolean;
  pending?: boolean;
}) {
  const router = useRouter();
  const animation = usePreferences(preferenceSelectors.animation);
  const pace = usePreferences(preferenceSelectors.autoPlayPace);
  const customPace = usePreferences(preferenceSelectors.autoPlayCustomPace);
  const transition = usePreferences(preferenceSelectors.autoPlayTransition);
  const preferencesHydrated = usePreferencesHydrated();
  const setAutoPlayFocus = useSetAutoPlayFocus();
  const setReadingTiming = useSetReadingTiming();
  const [index, setIndex] = useState(() => names.findIndex((entry) => entry.id === initialName.id));
  const progressHydrated = useProgressHydrated();
  const savePosition = useProgress((state) => state.setLastViewedName);
  const [playing, setPlaying] = useState(false);
  // The replacement route mounts a fresh explorer. Capture the handoff before
  // layout effects consume it, so the first render already has the full Name.
  const [settledSlug, setSettledSlug] = useState(() =>
    pending || (!linkToName && focusArrival?.slug === initialName.slug) ? initialName.slug : null
  );
  const [playbackSettings, setPlaybackSettings] = useState(defaultAutoPlaySettings);
  const [phase, setPhase] = useState<"reading" | "outgoing" | "incoming">("reading");
  const [readySlug, setReadySlug] = useState<string | null>(null);
  const [routing, startRouteTransition] = useTransition();
  const [restartRequested, setRestartRequested] = useState(false);
  const [tipsDismissed, setTipsDismissed] = useState(false);
  const [immersive, setImmersive] = useImmersive();
  const tap = useRef<{ x: number; y: number } | null>(null);
  const main = useRef<HTMLElement>(null);
  const autoPlayButton = useRef<HTMLButtonElement>(null);
  const pauseButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const name = names[index];
  const { id, slug, arabic, transliteration, pronunciation } = name;
  const meaning = getNameTranslation(name, "en")?.meaning;
  const previous = names[index - 1];
  const next = names[index + 1];

  useLayoutEffect(() => {
    if (progressHydrated && !pending) savePosition(id);
  }, [id, pending, progressHydrated, savePosition]);

  const stop = useCallback(() => {
    restoreFocus.current = true;
    // Finish any in-flight reveal immediately, including while the URL catches up.
    setSettledSlug(slug);
    setPlaying(false);
    setPhase("reading");
    setReadySlug(null);
    if (slug !== initialName.slug) {
      focusArrival = { slug, restoredAt: performance.now(), restart: null };
      startRouteTransition(() => router.replace(`/names/${slug}`, { scroll: false }));
    }
  }, [initialName.slug, router, slug, startRouteTransition]);

  const finishReading = useCallback(() => {
    if (next) setPhase("outgoing");
    else stop();
  }, [next, stop]);

  const showNext = useCallback(() => {
    setIndex((current) => current + 1);
    setPhase("incoming");
  }, []);

  const markReady = useCallback((ready: string) => {
    setReadySlug(ready);
    setPhase("reading");
  }, []);

  const reading = playing && phase === "reading" && readySlug === slug ? slug : null;
  const { paused, setManualPause } = useAutoPlay(reading, getAutoPlayReadingMs(playbackSettings), finishReading, setReadingTiming);

  const beginPlayback = useCallback((settings: AutoPlaySettings) => {
    main.current?.removeAttribute("data-auto-play-arrival");
    setRestartRequested(false);
    setManualPause(false);
    setPlaybackSettings(settings);
    setPlaying(true);
  }, [setManualPause]);

  function start() {
    const settings = { pace, customPace, transition };
    if ((pending || routing) && focusArrival?.slug === slug) {
      focusArrival.restart = settings;
      setRestartRequested(true);
      return;
    }
    beginPlayback(settings);
  }

  useLayoutEffect(() => {
    const request = focusArrival;
    if (!pending) focusArrival = null;
    if (request?.slug !== initialName.slug) return;
    const elapsed = performance.now() - request.restoredAt;
    if (elapsed > 30_000) return;
    main.current?.style.setProperty("--auto-play-restore-delay", `${-elapsed}ms`);
    main.current?.setAttribute("data-auto-play-arrival", "");
    if (pending) return;
    const restart = request.restart;
    if (restart) {
      // Start after the new explorer mounts, so the route handoff cannot discard playback.
      queueMicrotask(() => beginPlayback(restart));
      return;
    }
    focusControl(autoPlayButton.current);
  }, [beginPlayback, initialName.slug, pending]);

  useLayoutEffect(() => {
    if (playing) {
      setAutoPlayFocus(true);
      focusControl(pauseButton.current);
      return () => setAutoPlayFocus(false);
    }

    if (restoreFocus.current) {
      restoreFocus.current = false;
      focusControl(autoPlayButton.current);
    }
  }, [playing, setAutoPlayFocus]);

  useLayoutEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.key !== "Escape") return;
      if (immersive) {
        event.preventDefault();
        setImmersive(false);
        if (playing) focusControl(pauseButton.current);
        return;
      }
      if (!playing) {
        setTipsDismissed(true);
        return;
      }
      event.preventDefault();
      stop();
    }
    function onPageShow(event: PageTransitionEvent) {
      if (playing && event.persisted) stop();
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [immersive, playing, setImmersive, stop]);

  const position = `Name ${index + 1} of ${names.length}`;
  const counter = (
    <span aria-hidden="true" className={styles.counter}>
      <span className={styles.number} data-before={String(index).padStart(2, "0")} data-after={String(index + 2).padStart(2, "0")}>
        <span>{String(index + 1).padStart(2, "0")}</span>
      </span>
      <span>/</span>
      <span>{names.length}</span>
    </span>
  );

  return (
    <main
      ref={main}
      id="main-content"
      tabIndex={-1}
      className={styles.namePage}
      aria-busy={pending || undefined}
      data-animation={animation}
      data-immersive={immersive || undefined}
      onPointerDownCapture={(event) => {
        const blocked = !event.isPrimary || event.button !== 0 || document.querySelector(":popover-open, dialog[open]")
          || (event.target instanceof Element && event.target.closest("a, button, details, [role=group]"));
        tap.current = blocked ? null : { x: event.clientX, y: event.clientY };
      }}
      onPointerMoveCapture={(event) => {
        const start = tap.current;
        if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) tap.current = null;
      }}
      onPointerCancelCapture={() => { tap.current = null; }}
      onClick={(event) => {
        const start = tap.current;
        tap.current = null;
        if (!start || !event.detail || !window.getSelection()?.isCollapsed) return;
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) <= 10) setImmersive(!immersive);
      }}
    >
      {immersive && (
        <button type="button" className={styles.restore} aria-keyshortcuts="Escape"
          onClick={() => setImmersive(false)}>Show controls</button>
      )}
      <NameNavigation
        key={slug}
        slug={slug}
        playing={playing}
        settled={settledSlug === slug}
        immersive={immersive}
        paused={paused}
        phase={phase}
        playbackTransition={playbackSettings.transition}
        onNameReady={markReady}
        onExitComplete={showNext}
        previous={previous && { id: previous.id, slug: previous.slug, transliteration: previous.transliteration }}
        next={next && { id: next.id, slug: next.slug, transliteration: next.transliteration }}
        position={linkToName && !playing && slug === initialName.slug ? (
          <Link
            inert={immersive}
            className={styles.position}
            href={`/names/${slug}`}
            aria-label={`${position}: Open ${transliteration}`}
            prefetch={false}
          >
            {counter}
          </Link>
        ) : (
          <p className={styles.position}>
            <span className="sr-only">{position}</span>
            {counter}
          </p>
        )}
      >
        <PreferredNameArt name={{ id, arabic }} homeEntrance={linkToName && slug === initialName.slug} />
        <h1 className={styles.title} tabIndex={-1}>{transliteration}</h1>
        {meaning && <p className={styles.meaning}>{meaning.text}</p>}
      </NameNavigation>
      <p className="sr-only" role="status">
        {playing && readySlug === slug && <>{position}. <span lang="ar">{arabic}</span> {transliteration}. {meaning?.text}</>}
      </p>
      <footer inert={immersive} className={styles.nameFooter}>
        <div
          className={actions.dock}
          data-home-entrance="controls"
          data-playing={playing}
          data-dismissed={tipsDismissed || undefined}
          onPointerOver={(event) => {
            const button = event.target instanceof Element && event.target.closest("[data-tooltip]");
            if (button && !(event.relatedTarget instanceof Node && button.contains(event.relatedTarget))) setTipsDismissed(false);
          }}
          onClick={() => setTipsDismissed(true)}
          onFocus={() => setTipsDismissed(false)}
        >
          <div className={actions.bar} role="group" aria-label="Name controls" inert={playing}>
            <AutoPlaySettingsDialog />
            {pronunciation ? (
              <PronunciationPlayer key={slug} recording={pronunciation} name={transliteration} suspended={playing} iconOnly />
            ) : <span />}
            <button
              ref={autoPlayButton}
              className={`${actions.control} ${actions.primary}`}
              type="button"
              aria-label="Auto Play"
              data-tooltip="Auto Play"
              aria-busy={(pending || routing) && restartRequested || undefined}
              disabled={!preferencesHydrated}
              onClick={start}
            >
              <Play aria-hidden="true" fill="currentColor" />
            </button>
            <BookmarkButton id={id} name={transliteration} iconOnly />
            <MemorizedButton id={id} name={transliteration} iconOnly />
          </div>
          <div className={actions.transport} inert={!playing} role="group" aria-label="Auto Play controls">
            <button
              ref={pauseButton}
              className={`${actions.control} ${actions.primary}`}
              type="button"
              aria-label={paused ? "Resume" : "Pause"}
              data-tooltip={paused ? "Resume" : "Pause"}
              onClick={() => setManualPause(!paused)}
            >
              {paused ? <Play aria-hidden="true" fill="currentColor" /> : <Pause aria-hidden="true" fill="currentColor" />}
            </button>
            <button className={actions.control} type="button" onClick={stop} aria-label="Exit" aria-keyshortcuts="Escape" data-tooltip="Exit Auto Play">
              <X aria-hidden="true" /> Exit
            </button>
          </div>
        </div>
        {/* <details key={slug} inert={playing} className={actions.attribution} data-home-entrance="credits">
          <summary>Media credits</summary>
          {pronunciation && (
            <p>
              Recording <a href={pronunciation.sourceUrl}>credited to {pronunciation.credit}</a>
              {" · "}<a href={pronunciation.licenseUrl}>CC BY-SA 4.0</a>
            </p>
          )}
          <p>
            <a href="https://commons.wikimedia.org/wiki/File:Waning_Crescent_(15797501110).jpg">Waning Crescent</a>
            {" and "}<a href="https://commons.wikimedia.org/wiki/File:Full_Moon_(15984763045).jpg">Full Moon</a>
            {" by NASA Goddard Space Flight Center · "}<a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>
            {" · Resized, rotated and color adjusted"}
          </p>
          <p>
            <a href="https://commons.wikimedia.org/wiki/File:The_Sun_in_white_light.jpg">The Sun in white light</a>
            {" by Matúš Motlo · "}<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>
            {" · Resized, cropped and color adjusted"}
          </p>
        </details> */}
      </footer>
    </main>
  );
}
