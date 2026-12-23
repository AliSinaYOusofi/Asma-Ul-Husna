"use client";

import { CloudRain, VolumeX, Waves, Wind } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { VolumeSlider } from "../settings/VolumeSlider";
import { StatusMessage } from "@/features/navigation/StatusMessage";
import { useSpeaking } from "@/stores/StoreProvider";
import { createAmbience, type Sound } from "./ambience";
import styles from "../settings/Settings.module.css";

const sounds = [
  { id: "off", Icon: VolumeX },
  { id: "wind", Icon: Wind },
  { id: "rain", Icon: CloudRain },
  { id: "water", Icon: Waves },
] as const;

// The settings popover stays mounted across Name changes. Keep playback local
// to this visit so restoring preferences never starts audio on another tab.
export function AmbientControls() {
  const t = useTranslations("Settings.ambient");
  const speaking = useSpeaking();
  const player = useRef<ReturnType<typeof createAmbience> | null>(null);
  const [selected, setSelected] = useState<Sound | "off">("off");
  const [volume, setVolume] = useState(30);
  const [failed, setFailed] = useState(false);

  function stop() {
    player.current?.close();
    player.current = null;
    setSelected("off");
  }

  function choose(sound: typeof selected) {
    setFailed(false);
    if (sound === "off") return stop();
    try {
      const audio = player.current ??= createAmbience();
      void audio.resume().catch(() => {
        if (player.current !== audio) return;
        stop();
        setFailed(true);
      });
      audio.play(sound);
      setSelected(sound);
    } catch {
      stop();
      setFailed(true);
    }
  }

  useEffect(() => {
    player.current?.volume(volume / 100 * (speaking ? 0.18 : 1));
  }, [selected, speaking, volume]);

  useEffect(() => {
    function visibilityChanged() {
      const audio = player.current;
      if (!audio) return;
      if (document.hidden) void audio.suspend();
      else void audio.resume().catch(() => {
        if (audio !== player.current) return;
        stop();
        setFailed(true);
      });
    }
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      document.removeEventListener("visibilitychange", visibilityChanged);
      player.current?.close();
      player.current = null;
    };
  }, []);

  return (
    <fieldset className={styles.group}>
      <legend>{t("title")}</legend>
      <div className={styles.sounds} style={{ "--sound-index": sounds.findIndex(sound => sound.id === selected) } as CSSProperties}>
        {sounds.map(({ id, Icon }) => (
          <button key={id} type="button" aria-pressed={selected === id}
            onClick={() => { if (selected !== id || failed) choose(id); }}>
            <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
            {t(id)}
          </button>
        ))}
      </div>
      <div className={styles.expandable} inert={selected === "off"}>
        <div><VolumeSlider label={t("volume")} value={volume} onChange={setVolume} /></div>
      </div>
      <StatusMessage className={styles.saveStatus}
        message={failed ? t("startFailed") : null} />
    </fieldset>
  );
}
