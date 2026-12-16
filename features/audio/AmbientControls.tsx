"use client";

import { CloudRain, VolumeX, Waves, Wind } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSpeaking } from "@/stores/StoreProvider";
import { createAmbience, type Sound } from "./ambience";
import styles from "../settings/Settings.module.css";

const sounds = [
  { id: "off", label: "Off", Icon: VolumeX },
  { id: "wind", label: "Wind", Icon: Wind },
  { id: "rain", label: "Rain", Icon: CloudRain },
  { id: "water", label: "Water", Icon: Waves },
] as const;

// The settings popover stays mounted across Name changes. Keep playback local
// to this visit so restoring preferences never starts audio on another tab.
export function AmbientControls() {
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
      <legend>Ambient sound</legend>
      <div className={styles.sounds}>
        {sounds.map(({ id, label, Icon }) => (
          <button key={id} type="button" aria-pressed={selected === id}
            onClick={() => { if (selected !== id || failed) choose(id); }}>
            <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      {selected !== "off" && (
        <label className={styles.row}>
          <span className={styles.label}>Ambient volume</span>
          <span className={styles.volume}>
            <input type="range" min="0" max="100" value={volume} aria-valuetext={`${volume}%`}
              onChange={(event) => setVolume(event.currentTarget.valueAsNumber)} />
            <span aria-hidden="true">{volume}%</span>
          </span>
        </label>
      )}
      {failed && <p role="status">Ambient sound couldn’t start. Try selecting a sound again.</p>}
    </fieldset>
  );
}
