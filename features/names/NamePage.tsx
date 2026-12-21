"use client";

import { PageLink, PageMain } from "@/features/navigation/PageTransition";
import { useParams, useRouter } from "next/navigation";
import { Pause, Play, X } from "lucide-react";
import { useCallback, useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { getNameById, getNameBySlug, getNameTranslation, names, type NameRecord } from "@/data/names/catalog";
import { PronunciationPlayer } from "@/features/audio/PronunciationPlayer";
import { BookmarkButton } from "@/features/bookmarks/BookmarkButton";
import { MemorizedButton } from "@/features/memorization/MemorizedButton";
import { useImmersive, usePreferences, usePreferencesHydrated, useProgress, useProgressHydrated, useSetAutoPlayFocus, useSetReadingTiming, useMotionPreference } from "@/stores/StoreProvider";
import { progressSelectors } from "@/stores/progress";
import { preferenceSelectors } from "@/stores/preferences";
import { NameNavigation, usePendingNameKeys } from "./NameNavigation";
import { PreferredNameArt } from "./PreferredNameArt";
import { useAutoPlay } from "./useAutoPlay";
import { AutoPlaySettingsDialog } from "./AutoPlaySettingsDialog";
import { defaultAutoPlaySettings, getAutoPlayReadingMs, type AutoPlaySettings } from "./autoPlaySettings";
import styles from "./NamePages.module.css";
import actions from "./NameActions.module.css";

// The canonical Name route can remount the explorer after playback ends.
let focusArrival: { slug: string; restoredAt: number; paused: boolean; restart: AutoPlaySettings | null } | null = null;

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
  usePendingNameKeys(slug);
  const [name] = useState(() => focusArrival?.slug === slug ? getNameBySlug(slug) : undefined);
  return name && name.slug === slug ? <NameExplorer initialName={name} linkToName={false} pending /> : children;
}

function NameContent({ name, preview = false, homeEntrance }: {
  name: NameRecord;
  preview?: boolean;
  homeEntrance?: boolean;
}) {
  const meaning = getNameTranslation(name, "en")?.meaning;
  return (
    <>
      <PreferredNameArt name={name} homeEntrance={homeEntrance} />
      {preview ? <span className={styles.title}>{name.transliteration}</span>
        : <h1 className={styles.title} tabIndex={-1}>{name.transliteration}</h1>}
      {meaning && (
        <p className={styles.meaning} data-name-meaning={preview ? undefined : ""}>
          {meaning.text}
          {name.quranReferences.map(({ surah, ayah, wording, sourceUrl }) => (
            <a key={sourceUrl} href={sourceUrl}>
              Qur’an {surah}:{ayah}{wording === "related-form" && " (related form)"}
            </a>
          ))}
        </p>
      )}
    </>
  );
}

function NameExplorer({ initialName, linkToName, pending = false }: {
  initialName: NameRecord;
  linkToName: boolean;
  pending?: boolean;
}) {
  const router = useRouter();
  const animation = useMotionPreference();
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
  const [settledSlug] = useState(() =>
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
  const restoreFocus = useRef(false);
  const pendingArrival = useRef<typeof focusArrival>(null);
  const name = names[index];
  const { id, slug, arabic, transliteration, pronunciation } = name;
  const { meaning, explanation } = getNameTranslation(name, "en") ?? {};
  const previous = names[index - 1];
  const next = names[index + 1];

  useLayoutEffect(() => {
    if (progressHydrated && !pending) savePosition(id);
  }, [id, pending, progressHydrated, savePosition]);

  const stop = useCallback((wasPaused = false) => {
    restoreFocus.current = true;
    setPlaying(false);
    setPhase("reading");
    setReadySlug(null);
    pendingArrival.current = slug === initialName.slug ? null
      : { slug, restoredAt: performance.now(), paused: wasPaused, restart: null };
  }, [initialName.slug, slug]);

  // Exit restores the controls immediately. If a Name is still appearing,
  // keep that same artwork alive until the canonical route can replace it.
  useLayoutEffect(() => {
    const request = pendingArrival.current;
    if (playing || !request || request.slug !== slug) return;
    const identity = main.current?.querySelector("[data-current-name]");
    const reveal = identity?.getAnimations({ subtree: true }) ?? [];
    let cancelled = false;
    function replace() {
      if (cancelled || pendingArrival.current !== request) return;
      pendingArrival.current = null;
      focusArrival = request;
      startRouteTransition(() => router.replace(`/names/${slug}`, { scroll: false }));
    }
    if (reveal.length) void Promise.allSettled(reveal.map(item => item.finished)).then(replace);
    else replace();
    return () => { cancelled = true; };
  }, [playing, router, slug, startRouteTransition]);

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
  const { paused, setManualPause } = useAutoPlay(
    reading, getAutoPlayReadingMs(playbackSettings), finishReading, setReadingTiming, animation === "system",
  );
  const playLabel = !playing ? "Auto Play" : paused ? "Resume" : "Pause";

  const beginPlayback = useCallback((settings: AutoPlaySettings) => {
    pendingArrival.current = null;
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
    const page = main.current;
    if (page && elapsed < 440) {
      // Child layout effects may have already measured the new route. Establish
      // the folded state before resuming the live, reversible CSS transitions.
      page.style.setProperty("--auto-play-restore-delay", `${-elapsed}ms`);
      page.dataset.autoPlayArrival = request.paused ? "paused" : "playing";
      page.dataset.restoreStart = "";
      void page.offsetWidth;
      delete page.dataset.restoreStart;
    }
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
      focusControl(autoPlayButton.current);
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
        if (playing) focusControl(autoPlayButton.current);
        return;
      }
      if (!playing) {
        setTipsDismissed(true);
        return;
      }
      event.preventDefault();
      stop(paused);
    }
    function onPageShow(event: PageTransitionEvent) {
      if (playing && event.persisted) stop(paused);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [immersive, paused, playing, setImmersive, stop]);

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
    <PageMain
      ref={main}
      className={styles.namePage}
      aria-busy={pending || undefined}
      data-animation={animation}
      data-immersive={immersive || undefined}
      onPointerDownCapture={(event) => {
        const blocked = !event.isPrimary || event.button !== 0 || document.querySelector(":popover-open, dialog[open]")
          || event.currentTarget.querySelector("[data-swiping]")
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
        previous={previous && { ...previous, preview: <NameContent name={previous} preview /> }}
        next={next && { ...next, preview: <NameContent name={next} preview /> }}
        position={linkToName && !playing && slug === initialName.slug ? (
          <PageLink
            inert={immersive}
            className={styles.position}
            href={`/names/${slug}`}
            aria-label={`${position}: Open ${transliteration}`}
          >
            {counter}
          </PageLink>
        ) : (
          <p className={styles.position}>
            <span className="sr-only">{position}</span>
            {counter}
          </p>
        )}
      >
        <NameContent name={name} homeEntrance={linkToName && slug === initialName.slug} />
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
          <div className={actions.bar} role="group" aria-label={playing ? "Auto Play controls" : "Name controls"}>
            <div className={actions.side} inert={playing}>
              <AutoPlaySettingsDialog />
              {pronunciation ? (
                <PronunciationPlayer key={slug} recording={pronunciation} name={transliteration} suspended={playing} iconOnly />
              ) : <span />}
            </div>
            <button
              ref={autoPlayButton}
              className={`${actions.control} ${actions.primary}`}
              type="button"
              aria-label={playLabel}
              data-tooltip={playLabel}
              aria-busy={(pending || routing) && restartRequested || undefined}
              disabled={!preferencesHydrated}
              onClick={playing ? () => setManualPause(!paused) : start}
            >
              <Play aria-hidden="true" fill="currentColor" data-hidden={playing && !paused} />
              <Pause aria-hidden="true" fill="currentColor" data-hidden={!playing || paused} />
            </button>
            <button className={`${actions.control} ${actions.exit}`} inert={!playing} type="button"
              onClick={() => stop(paused)} aria-label="Exit" aria-keyshortcuts="Escape" data-tooltip="Exit Auto Play">
              <X aria-hidden="true" /> Exit
            </button>
            <div className={actions.side} inert={playing}>
              <BookmarkButton id={id} name={transliteration} iconOnly />
              <MemorizedButton id={id} name={transliteration} iconOnly />
            </div>
          </div>
        </div>
        <details key={slug} inert={playing} className={actions.attribution} data-home-entrance="credits">
          <summary>Sources and media credits</summary>
          {explanation && <p>{explanation.text}</p>}
          <p>
            <a href="https://sunnah.com/bukhari:7392">Sahih al-Bukhari 7392</a> mentions 99 Names without listing them.
            Darussalam grades the report listing Names in <a href="https://sunnah.com/tirmidhi:3507">Jamiʿ at-Tirmidhi 3507</a> as weak.
            Lists vary, and Allah’s Names are <a href="https://islamqa.info/en/answers/41003">not limited to 99</a>.
            The English meanings are brief study aids.
          </p>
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
          <p>
            Star data adapted from <a href="https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT">HYG v4.1</a>
            {" by David Nash (Astronexus) · "}<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>
            {" · "}<a href="/assets/environments/milky-way/stars.txt">Changes</a>
          </p>
        </details>
      </footer>
    </PageMain>
  );
}
