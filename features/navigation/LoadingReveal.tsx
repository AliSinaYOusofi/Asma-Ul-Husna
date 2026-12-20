import type { ReactNode } from "react";
import styles from "./LoadingReveal.module.css";

type LoadingRevealProps = {
  ready: boolean;
  label: string;
  placeholder: ReactNode;
  children: ReactNode;
};

export function LoadingReveal({ ready, label, placeholder, children }: LoadingRevealProps) {
  return (
    <div className={styles.region} aria-busy={!ready}>
      {!ready && <span className="sr-only" role="status">{label}</span>}
      <div className={styles.placeholder} aria-hidden="true">{placeholder}</div>
      <div className={styles.content}>{ready && children}</div>
    </div>
  );
}
