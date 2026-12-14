import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { NameRecord } from "@/data/names/catalog";
import { PronunciationPlayer } from "@/features/audio/PronunciationPlayer";
import { BookmarkButton } from "@/features/bookmarks/BookmarkButton";
import { MemorizedButton } from "@/features/memorization/MemorizedButton";
import actions from "./NameActions.module.css";
import styles from "./NameDirectory.module.css";

export type NameCardItem = Pick<NameRecord, "id" | "slug" | "arabic" | "transliteration" | "pronunciation"> & {
  meaning?: string;
};

export function NameCard({ name, onBookmarkToggle }: {
  name: NameCardItem;
  onBookmarkToggle?: () => void;
}) {
  const { id, slug, arabic, transliteration, pronunciation, meaning } = name;

  return (
    <li className={styles.card}>
      <Link className={styles.entry} href={`/names/${slug}`} prefetch={false}>
        <span className={styles.index}>{String(id).padStart(2, "0")}</span>
        <span className={styles.arabic} lang="ar" dir="rtl">{arabic}</span>
        <span className={styles.name}>{transliteration}</span>
        {meaning && <span className={styles.meaning}>{meaning}</span>}
        <ArrowRight className={styles.arrow} size={17} aria-hidden="true" />
      </Link>
      <div className={`${actions.nameActions} ${actions.subtle} ${actions.compact} ${styles.controls}`}
        role="group" aria-label={`Actions for ${transliteration}`}>
        {pronunciation && <PronunciationPlayer recording={pronunciation} name={transliteration} compact />}
        <BookmarkButton id={id} name={transliteration} onToggle={onBookmarkToggle} />
        <MemorizedButton id={id} name={transliteration} compact />
      </div>
    </li>
  );
}
