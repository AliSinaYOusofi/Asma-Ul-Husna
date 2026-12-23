"use client";

import { PageLink } from "@/features/navigation/PageTransition";
import { ArrowRight } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { names, type NameId } from "@/data/names/catalog";
import { getTextAttributes } from "@/i18n/locales";
import { getNameReading } from "./name-route";
import { PronunciationPlayer } from "@/features/audio/PronunciationPlayer";
import { BookmarkButton } from "@/features/bookmarks/BookmarkButton";
import { MemorizedButton } from "@/features/memorization/MemorizedButton";
import actions from "./NameActions.module.css";
import styles from "./NameDirectory.module.css";

// Filter by permanent ID before resolving content, preserving catalog order.
export function useNameCards(ids?: readonly NameId[]) {
  const locale = useLocale();
  return useMemo(() => {
    const selected = ids && new Set(ids);
    const records = selected ? names.filter(name => selected.has(name.id)) : names;
    return records.map(name => {
      const { id, slug, arabic, transliteration, pronunciation } = name;
      const { meaning } = getNameReading(name, locale);
      return { id, slug, arabic, transliteration, pronunciation, meaning };
    });
  }, [ids, locale]);
}

export type NameCardItem = ReturnType<typeof useNameCards>[number];

export function NameDirectoryList() {
  const nameCards = useNameCards();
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
  const t = useTranslations("NameDirectory");
  const format = useFormatter();

  return (
    <li className={styles.card} data-name-card>
      <PageLink className={styles.entry} href={`/names/${slug}`}>
        <span className={styles.index}>{format.number(id, { minimumIntegerDigits: 2 })}</span>
        <span className={styles.arabic} lang="ar" dir="rtl">{arabic}</span>
        <span className={styles.name}><bdi lang="ar-Latn" dir="ltr">{transliteration}</bdi></span>
        {meaning && <span className={styles.meaning}>
          <bdi {...getTextAttributes(meaning.locale)}>{meaning.text}</bdi>
        </span>}
        <ArrowRight className={styles.arrow} size={17} aria-hidden="true" />
      </PageLink>
      <div className={`${actions.nameActions} ${actions.subtle} ${actions.compact} ${styles.controls}`}
        role="group" aria-label={t("actions", { name: transliteration })}>
        {pronunciation && <PronunciationPlayer recording={pronunciation} name={transliteration} compact />}
        <BookmarkButton id={id} name={transliteration} onToggle={onBookmarkToggle} />
        <MemorizedButton id={id} name={transliteration} compact />
      </div>
    </li>
  );
}
