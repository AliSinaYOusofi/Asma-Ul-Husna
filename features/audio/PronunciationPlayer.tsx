"use client";

import { LoaderCircle, Pause, Volume2 } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { NamePronunciation } from "@/data/names/catalog";
import { StatusMessage } from "@/features/navigation/StatusMessage";
import { usePreferences, usePreferencesHydrated, useSetSpeaking } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import styles from "../names/NameActions.module.css";

type Playback = "idle" | "loading" | "playing" | "error";
const playbackTimeout = 10_000;
let activeAudio: HTMLAudioElement | null = null;

export function PronunciationPlayer({
  recording, name, suspended = false, compact = false, iconOnly = false,
}: { recording: NamePronunciation; name: string; suspended?: boolean; compact?: boolean; iconOnly?: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [initialized, setInitialized] = useState(!compact);
  const [playback, setPlayback] = useState<Playback>("idle");
  const muted = usePreferences(state => initialized && preferenceSelectors.audioMuted(state));
  const volume = usePreferences(state => initialized ? preferenceSelectors.audioVolume(state) : 1);
  const hydrated = usePreferencesHydrated();
  const setSpeaking = useSetSpeaking();
  const audible = playback === "playing" && !muted && volume > 0;
  const active = playback === "loading" || playback === "playing";
  const label = playback === "loading" ? "Loading pronunciation" : active ? "Pause pronunciation" : "Listen";

  useEffect(() => {
    if (!audible) return;
    setSpeaking(true);
    return () => setSpeaking(false);
  }, [audible, setSpeaking]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      audio?.pause();
      if (activeAudio === audio) activeAudio = null;
    };
  }, [initialized]);

  useLayoutEffect(() => {
    if (suspended) audioRef.current?.pause();
  }, [suspended]);

  useLayoutEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = volume;
  }, [initialized, volume]);

  useEffect(() => {
    if (playback !== "loading") return;
    const timeout = window.setTimeout(() => {
      audioRef.current?.pause();
      setPlayback("error");
    }, playbackTimeout);
    return () => window.clearTimeout(timeout);
  }, [playback]);

  async function togglePlayback() {
    // Mount just the requested card's player within the original user gesture
    // so mobile browsers still allow play() on the very first tap.
    if (!initialized) flushSync(() => setInitialized(true));
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }

    if (!audio.getAttribute("src")) audio.src = recording.src;
    if (audio.error || playback === "error") audio.load();
    if (activeAudio !== audio) activeAudio?.pause();
    activeAudio = audio;
    setPlayback("loading");

    try {
      await audio.play();
    } catch (error) {
      if (audioRef.current === audio && !(error instanceof DOMException && error.name === "AbortError")) {
        setPlayback("error");
      }
    }
  }

  return (
    <div className={styles.player}>
      {initialized && <audio
        ref={audioRef}
        preload="none"
        muted={muted}
        onPlaying={() => setPlayback("playing")}
        onPause={(event) => {
          if (event.currentTarget.paused) {
            setPlayback((current) => current === "error" ? current : "idle");
          }
        }}
        onWaiting={(event) => {
          if (!event.currentTarget.paused) setPlayback("loading");
        }}
        onEnded={() => setPlayback("idle")}
        onError={() => setPlayback("error")}
      />}
      <button
        type="button"
        className={iconOnly ? styles.control : styles.action}
        data-label={iconOnly ? (active ? "Pause" : "Listen") : undefined}
        data-tooltip={iconOnly ? label : undefined}
        data-playback={playback}
        aria-label={`${label}: ${name}`}
        disabled={!hydrated || suspended}
        onClick={() => void togglePlayback()}
      >
        {iconOnly ? (
          <>
            <Volume2 aria-hidden="true" data-hidden={active} />
            <LoaderCircle className={styles.loader} aria-hidden="true" data-hidden={playback !== "loading"} />
            <span className={styles.waveform} aria-hidden="true" data-hidden={playback !== "playing"}>
              <i /><i /><i /><i /><i />
            </span>
          </>
        ) : (
          <>
            <span className={styles.playbackIcon} aria-hidden="true">
              <Volume2 size={17} data-hidden={active} />
              {initialized && <LoaderCircle size={17} className={styles.loader} data-hidden={playback !== "loading"} />}
              {initialized && <Pause size={17} data-hidden={playback !== "playing"} />}
            </span>
            <span className={styles.playbackLabel} aria-hidden="true">
              <span data-hidden={active}>Listen</span>
              {initialized && <span data-hidden={playback !== "loading"}>{compact ? "Loading" : "Loading pronunciation"}</span>}
              {initialized && <span data-hidden={playback !== "playing"}>{compact ? "Pause" : "Pause pronunciation"}</span>}
            </span>
          </>
        )}
      </button>
      {initialized && <StatusMessage className={styles.error}
        message={!suspended && playback === "error" ? "Playback failed. Try Listen again." : null} />}
    </div>
  );
}
