import type { EnvironmentBackgroundProps } from "../registry";
import styles from "./Sky.module.css";

const layers = ["night", "stars", "sun", "moon", "mountains", "clouds", "arch"] as const;

export default function Sky({ colorMode, animation }: EnvironmentBackgroundProps) {
  return (
    <div aria-hidden="true" data-color-mode={colorMode} data-animation={animation} className={styles.sky}>
      {layers.map((layer) => <div key={layer} className={styles[layer]} />)}
    </div>
  );
}
