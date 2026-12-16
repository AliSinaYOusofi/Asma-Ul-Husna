"use client";

import { Check, Circle, CircleCheck } from "lucide-react";
import type { NameId } from "@/data/names/catalog";
import { useProgress, useProgressHydrated } from "@/stores/StoreProvider";
import styles from "@/features/names/NameActions.module.css";

export function MemorizedButton({ id, name, onToggle, compact = false, iconOnly = false }: {
  id: NameId; name: string; onToggle?: () => void; compact?: boolean; iconOnly?: boolean;
}) {
  const memorized = useProgress((state) => state.progress.memorizedNameIds.includes(id));
  const setMemorized = useProgress((state) => state.setMemorized);
  const hydrated = useProgressHydrated();

  return (
    <button
      type="button"
      className={iconOnly ? styles.control : styles.action}
      data-tooltip={iconOnly ? (memorized ? "Unmark memorized" : "Mark memorized") : undefined}
      aria-pressed={memorized}
      aria-label={`Mark memorized: ${name}`}
      disabled={!hydrated}
      onClick={() => {
        setMemorized(id, !memorized);
        onToggle?.();
      }}
    >
      {iconOnly ? <CircleCheck className={styles.check} aria-hidden="true" /> : (
        <>
          {memorized ? <Check size={17} aria-hidden="true" /> : <Circle size={17} aria-hidden="true" />}
          {compact ? "Memorized" : "Mark memorized"}
        </>
      )}
    </button>
  );
}
