"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useLayoutEffect, useRef, useState, useTransition } from "react";
import { getNameTranslation, names, type NameRecord } from "@/data/names/catalog";
import { PronunciationPlayer } from "@/features/audio/PronunciationPlayer";
import { BookmarkButton } from "@/features/bookmarks/BookmarkButton";
import { MemorizedButton } from "@/features/memorization/MemorizedButton";
import { usePreferences, usePreferencesHydrated, useSetAutoPlayFocus } from "@/stores/StoreProvider";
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
  return <NameExplorer key={name.slug} initialName={name} linkToName={linkToName} />;
}

function NameExplorer({ initialName, linkToName }: { initialName: NameRecord; linkToName: boolean }) {
  const router = useRouter();
  const animation = usePreferences(preferenceSelectors.animation);
  const pace = usePreferences(preferenceSelectors.autoPlayPace);
  const customPace = usePreferences(preferenceSelectors.autoPlayCustomPace);
  const transition = usePreferences(preferenceSelectors.autoPlayTransition);
  const preferencesHydrated = usePreferencesHydrated();
  const setAutoPlayFocus = useSetAutoPlayFocus();
  const [index, setIndex] = useState(() => names.findIndex((entry) => entry.id === initialName.id));
  const [playing, setPlaying] = useState(false);
  const [playbackSettings, setPlaybackSettings] = useState(defaultAutoPlaySettings);
  const [phase, setPhase] = useState<"reading" | "outgoing" | "incoming">("reading");
  const [readySlug, setReadySlug] = useState<string | null>(null);
  const [routing, startRouteTransition] = useTransition();
  const [restartRequested, setRestartRequested] = useState(false);
  const main = useRef<HTMLElement>(null);
  const autoPlayButton = useRef<HTMLButtonElement>(null);
  const pauseButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const name = names[index];
  const { id, slug, arabic, transliteration, pronunciation } = name;
  const meaning = getNameTranslation(name, "en")?.meaning;
  const previous = names[index - 1];
  const next = names[index + 1];

  const stop = useCallback(() => {
    restoreFocus.current = true;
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
  const { paused, setManualPause } = useAutoPlay(reading, getAutoPlayReadingMs(playbackSettings), finishReading);

  const beginPlayback = useCallback((settings: AutoPlaySettings) => {
    main.current?.removeAttribute("data-auto-play-arrival");
    setRestartRequested(false);
    setManualPause(false);
    setPlaybackSettings(settings);
    setPlaying(true);
  }, [setManualPause]);

  function start() {
    const settings = { pace, customPace, transition };
    if (routing && focusArrival?.slug === slug) {
      focusArrival.restart = settings;
      setRestartRequested(true);
      return;
    }
    beginPlayback(settings);
  }

  useLayoutEffect(() => {
    const request = focusArrival;
    focusArrival = null;
    if (request?.slug !== initialName.slug) return;
    const elapsed = performance.now() - request.restoredAt;
    if (elapsed > 30_000) return;
    main.current?.style.setProperty("--auto-play-restore-delay", `${-elapsed}ms`);
    main.current?.setAttribute("data-auto-play-arrival", "");
    const restart = request.restart;
    if (restart) {
      // Start after the new explorer mounts, so the route handoff cannot discard playback.
      queueMicrotask(() => beginPlayback(restart));
      return;
    }
    focusControl(autoPlayButton.current);
  }, [beginPlayback, initialName.slug]);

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
    if (!playing) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.key !== "Escape") return;
      event.preventDefault();
      stop();
    }
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) stop();
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [playing, stop]);

  const position = `Name ${index + 1} of ${names.length}`;
  const counter = (
    <span aria-hidden="true" className={styles.counter}>
      <span>{String(index + 1).padStart(2, "0")}</span>
      <span>/</span>
      <span>{names.length}</span>
    </span>
  );

  return (
    <main ref={main} id="main-content" tabIndex={-1} className={styles.namePage} data-animation={animation}>
      <NameNavigation
        slug={slug}
        playing={playing}
        paused={paused}
        phase={phase}
        playbackTransition={playbackSettings.transition}
        onNameReady={markReady}
        onExitComplete={showNext}
        previous={previous && { id: previous.id, slug: previous.slug, transliteration: previous.transliteration }}
        next={next && { id: next.id, slug: next.slug, transliteration: next.transliteration }}
        position={linkToName && !playing && slug === initialName.slug ? (
          <Link
            className={styles.position}
            data-home-entrance="position"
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
        <PreferredNameArt name={{ id, arabic }} homeEntrance={linkToName && !playing} />
        <h1 className={styles.title} tabIndex={-1} data-home-entrance={!playing ? "title" : undefined}>{transliteration}</h1>
        {meaning && <p className={styles.meaning} data-home-entrance={!playing ? "meaning" : undefined}>{meaning.text}</p>}
      </NameNavigation>
      <p className="sr-only" role="status">
        {playing && readySlug === slug && <>{position}. <span lang="ar">{arabic}</span> {transliteration}. {meaning?.text}</>}
      </p>
      <div className={styles.playbackControls}>
        <div className={`${styles.playbackControlSet} ${styles.startControl} ${actions.nameActions}`} inert={playing} data-home-entrance-row="playback">
          <button
            ref={autoPlayButton}
            className={actions.action}
            type="button"
            aria-busy={routing && restartRequested || undefined}
            disabled={!preferencesHydrated}
            onClick={start}
          >Auto Play</button>
          <AutoPlaySettingsDialog />
        </div>
        <div
          className={`${styles.playbackControlSet} ${actions.nameActions}`}
          inert={!playing}
          role="group"
          aria-label="Auto Play controls"
        >
          <button
            ref={pauseButton}
            className={actions.action}
            type="button"
            aria-label={paused ? "Resume" : "Pause"}
            onClick={() => setManualPause(!paused)}
          >
            <span className={styles.playbackLabels} data-paused={paused} aria-hidden="true">
              <span>Pause</span>
              <span>Resume</span>
            </span>
          </button>
          <button className={actions.action} type="button" onClick={stop} aria-keyshortcuts="Escape">Exit</button>
        </div>
      </div>
      <footer inert={playing} className={styles.nameFooter}>
        <Fragment key={slug}>
          <div className={`${actions.actions} ${actions.nameActions}`} data-home-entrance-row="actions">
            {pronunciation && <PronunciationPlayer recording={pronunciation} name={transliteration} suspended={playing} />}
            <BookmarkButton id={id} name={transliteration} />
            <MemorizedButton id={id} name={transliteration} />
          </div>
          {pronunciation && (
            <details className={actions.attribution} data-home-entrance="credits">
              <summary>Recording credits</summary>
              <p>
                Recording <a href={pronunciation.sourceUrl}>credited to {pronunciation.credit}</a>
                {" · "}<a href={pronunciation.licenseUrl}>CC BY-SA 4.0</a>
              </p>
            </details>
          )}
        </Fragment>
      </footer>
    </main>
  );
}
