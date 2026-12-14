"use client";

import { Check, Circle } from "lucide-react";
import type { NameId } from "@/data/names/catalog";
import { useProgress, useProgressHydrated } from "@/stores/StoreProvider";
import styles from "@/features/names/NameActions.module.css";

export function MemorizedButton({ id, name, onToggle, compact = false }: {
  id: NameId; name: string; onToggle?: () => void; compact?: boolean;
}) {
  const memorized = useProgress((state) => state.progress.memorizedNameIds.includes(id));
  const setMemorized = useProgress((state) => state.setMemorized);
  const hydrated = useProgressHydrated();

  return (
    <button
      type="button"
      className={styles.action}
      aria-pressed={memorized}
      aria-label={`Mark memorized: ${name}`}
      disabled={!hydrated}
      onClick={() => {
        setMemorized(id, !memorized);
        onToggle?.();
      }}
    >
      {memorized ? <Check size={17} aria-hidden="true" /> : <Circle size={17} aria-hidden="true" />}
      {compact ? "Memorized" : "Mark memorized"}
    </button>
  );
}
