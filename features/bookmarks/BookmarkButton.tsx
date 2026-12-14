"use client";

import { Bookmark } from "lucide-react";
import type { NameId } from "@/data/names/catalog";
import { useProgress, useProgressHydrated } from "@/stores/StoreProvider";
import styles from "../names/NameActions.module.css";

export function BookmarkButton({ id, name, onToggle }: { id: NameId; name: string; onToggle?: () => void }) {
  const bookmarked = useProgress((state) => state.progress.bookmarkedNameIds.includes(id));
  const setBookmarked = useProgress((state) => state.setBookmarked);
  const hydrated = useProgressHydrated();

  return (
    <button
      type="button"
      className={styles.action}
      aria-pressed={bookmarked}
      aria-label={`Bookmark ${name}`}
      disabled={!hydrated}
      onClick={() => {
        onToggle?.();
        setBookmarked(id, !bookmarked);
      }}
    >
      <Bookmark size={17} fill={bookmarked ? "currentColor" : "none"} aria-hidden="true" />
      Bookmark
    </button>
  );
}
