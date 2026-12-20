"use client";

import { PageLink } from "@/features/navigation/PageTransition";
import { ArrowRight } from "lucide-react";
import { getNameTranslation, names, type NameRecord } from "@/data/names/catalog";
import { PronunciationPlayer } from "@/features/audio/PronunciationPlayer";
import { BookmarkButton } from "@/features/bookmarks/BookmarkButton";
import { MemorizedButton } from "@/features/memorization/MemorizedButton";
import actions from "./NameActions.module.css";
import styles from "./NameDirectory.module.css";

export type NameCardItem = Pick<NameRecord, "id" | "slug" | "arabic" | "transliteration" | "pronunciation"> & {
  meaning?: string;
};

// The reader already bundles the catalog. Reuse it instead of streaming
// another set of records and 99 expanded card trees on each navigation.
export const nameCards = names.map(name => ({
  ...name, meaning: getNameTranslation(name, "en")?.meaning?.text,
}));

export function NameDirectoryList() {
  return (
    <ol className={styles.list} role="list">
      {nameCards.map(name => <NameCard key={name.id} name={name} />)}
    </ol>
  );
}

export function NameCard({ name, onBookmarkToggle }: {
  name: NameCardItem;
  onBookmarkToggle?: () => void;
}) {
  const { id, slug, arabic, transliteration, pronunciation, meaning } = name;

  return (
    <li className={styles.card} data-name-card>
      <PageLink className={styles.entry} href={`/names/${slug}`}>
        <span className={styles.index}>{String(id).padStart(2, "0")}</span>
        <span className={styles.arabic} lang="ar" dir="rtl">{arabic}</span>
        <span className={styles.name}>{transliteration}</span>
        {meaning && <span className={styles.meaning}>{meaning}</span>}
        <ArrowRight className={styles.arrow} size={17} aria-hidden="true" />
      </PageLink>
      <div className={`${actions.nameActions} ${actions.subtle} ${actions.compact} ${styles.controls}`}
        role="group" aria-label={`Actions for ${transliteration}`}>
        {pronunciation && <PronunciationPlayer recording={pronunciation} name={transliteration} compact />}
        <BookmarkButton id={id} name={transliteration} onToggle={onBookmarkToggle} />
        <MemorizedButton id={id} name={transliteration} compact />
      </div>
    </li>
  );
}
