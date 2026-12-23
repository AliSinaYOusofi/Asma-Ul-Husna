"use client";

import { CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import type { NameId } from "@/data/names/catalog";
import { useProgress, useProgressHydrated } from "@/stores/StoreProvider";
import styles from "@/features/names/NameActions.module.css";

export function MemorizedButton({ id, name, onUnmark, compact = false, iconOnly = false }: {
  id: NameId; name: string; onUnmark?: (button: HTMLButtonElement) => void; compact?: boolean; iconOnly?: boolean;
}) {
  const t = useTranslations("NameActions");
  const memorized = useProgress((state) => state.progress.memorizedNameIds.includes(id));
  const setMemorized = useProgress((state) => state.setMemorized);
  const hydrated = useProgressHydrated();

  return (
    <button
      type="button"
      className={iconOnly ? styles.control : styles.action}
      data-label={iconOnly ? t("memorized") : undefined}
      data-tooltip={iconOnly ? t(memorized ? "unmarkMemorized" : "markMemorized") : undefined}
      aria-pressed={memorized}
      aria-label={t("markMemorizedName", { name })}
      disabled={!hydrated}
      onClick={event => {
        if (memorized) onUnmark?.(event.currentTarget);
        setMemorized(id, !memorized);
      }}
    >
      <CircleCheck size={17} className={styles.check} aria-hidden="true" />
      {!iconOnly && t(compact ? "memorized" : "markMemorized")}
    </button>
  );
}
