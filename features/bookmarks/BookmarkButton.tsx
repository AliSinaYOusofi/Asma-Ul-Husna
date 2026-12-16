"use client";

import { Bookmark } from "lucide-react";
import type { NameId } from "@/data/names/catalog";
import { useProgress, useProgressHydrated } from "@/stores/StoreProvider";
import styles from "../names/NameActions.module.css";

export function BookmarkButton({ id, name, onToggle, iconOnly = false }: {
  id: NameId; name: string; onToggle?: () => void; iconOnly?: boolean;
}) {
  const bookmarked = useProgress((state) => state.progress.bookmarkedNameIds.includes(id));
  const setBookmarked = useProgress((state) => state.setBookmarked);
  const hydrated = useProgressHydrated();

  return (
    <button
      type="button"
      className={iconOnly ? styles.control : styles.action}
      data-tooltip={iconOnly ? (bookmarked ? "Remove bookmark" : "Bookmark") : undefined}
      aria-pressed={bookmarked}
      aria-label={`Bookmark ${name}`}
      disabled={!hydrated}
      onClick={() => {
        onToggle?.();
        setBookmarked(id, !bookmarked);
      }}
    >
      <Bookmark size={17} fill={bookmarked ? "currentColor" : "none"} aria-hidden="true" />
      {!iconOnly && "Bookmark"}
    </button>
  );
}
