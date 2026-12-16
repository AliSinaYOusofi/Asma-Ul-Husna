"use client";

import { LoaderCircle, Pause, Volume2 } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { NamePronunciation } from "@/data/names/catalog";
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
  const [playback, setPlayback] = useState<Playback>("idle");
  const muted = usePreferences(preferenceSelectors.audioMuted);
  const volume = usePreferences(preferenceSelectors.audioVolume);
  const hydrated = usePreferencesHydrated();
  const setSpeaking = useSetSpeaking();
  const audible = playback === "playing" && !muted && volume > 0;
  const active = playback === "loading" || playback === "playing";
  const label = playback === "loading" ? "Loading pronunciation" : active ? "Pause pronunciation" : "Listen";
  const buttonLabel = compact && active ? (playback === "loading" ? "Loading" : "Pause") : label;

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
  }, []);

  useLayoutEffect(() => {
    if (suspended) audioRef.current?.pause();
  }, [suspended]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (playback !== "loading") return;
    const timeout = window.setTimeout(() => {
      audioRef.current?.pause();
      setPlayback("error");
    }, playbackTimeout);
    return () => window.clearTimeout(timeout);
  }, [playback]);

  async function togglePlayback() {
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
    audio.volume = volume;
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
      <audio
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
      />
      <button
        type="button"
        className={iconOnly ? styles.control : styles.action}
        data-tooltip={iconOnly ? label : undefined}
        data-playback={playback}
        aria-label={`${label}: ${name}`}
        disabled={!hydrated || suspended}
        onClick={() => void togglePlayback()}
      >
        {iconOnly && playback === "playing" ? (
          <span className={styles.waveform} aria-hidden="true"><i /><i /><i /><i /><i /></span>
        ) : iconOnly && playback === "loading" ? (
          <LoaderCircle className={styles.loader} aria-hidden="true" />
        ) : active ? <Pause size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
        {!iconOnly && buttonLabel}
      </button>
      {playback === "error" && <p className={styles.error} role="status">Playback failed. Try Listen again.</p>}
    </div>
  );
}
