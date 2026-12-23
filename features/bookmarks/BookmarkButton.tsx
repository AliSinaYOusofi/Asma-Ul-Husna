"use client";

import { Bookmark } from "lucide-react";
import { useTranslations } from "next-intl";
import type { NameId } from "@/data/names/catalog";
import { useProgress, useProgressHydrated } from "@/stores/StoreProvider";
import { removeSavedName } from "@/features/names/removeSavedName";
import styles from "../names/NameActions.module.css";

export function BookmarkButton({ id, name, onToggle, iconOnly = false }: {
  id: NameId; name: string; onToggle?: () => void; iconOnly?: boolean;
}) {
  const t = useTranslations("NameActions");
  const bookmarked = useProgress((state) => state.progress.bookmarkedNameIds.includes(id));
  const setBookmarked = useProgress((state) => state.setBookmarked);
  const hydrated = useProgressHydrated();

  function toggle() {
    onToggle?.();
    setBookmarked(id, !bookmarked);
  }

  return (
    <button
      type="button"
      className={iconOnly ? styles.control : styles.action}
      data-label={iconOnly ? t("bookmark") : undefined}
      data-tooltip={iconOnly ? t(bookmarked ? "removeBookmark" : "bookmark") : undefined}
      aria-pressed={bookmarked}
      aria-label={t("bookmarkName", { name })}
      disabled={!hydrated}
      onClick={event => {
        if (bookmarked && onToggle) removeSavedName(event.currentTarget, toggle);
        else toggle();
      }}
    >
      <Bookmark size={17} fill={bookmarked ? "currentColor" : "transparent"} aria-hidden="true" />
      {!iconOnly && t("bookmark")}
    </button>
  );
}
