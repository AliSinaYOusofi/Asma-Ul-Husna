import type { CSSProperties } from "react";
import styles from "./Settings.module.css";

export function VolumeSlider({ label, id, value, onChange }: {
  label: string;
  id?: string;
  value: number;
  onChange: (percent: number) => void;
}) {
  return (
    <label className={styles.row}>
      <span className={styles.label}>{label}</span>
      <span className={styles.volume}>
        <span className={styles.slider} style={{ "--volume": `${value}%` } as CSSProperties}>
          <input id={id} type="range" min="0" max="100" value={value} aria-valuetext={`${value}%`}
            onChange={event => onChange(event.currentTarget.valueAsNumber)} />
          <span className={styles.track} aria-hidden="true" />
        </span>
        <span className={styles.percent} aria-hidden="true">{value}%</span>
      </span>
    </label>
  );
}
