"use client";

import Link from "next/link";
import { ArrowRight, Bookmark } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { NameCard, type NameCardItem } from "@/features/names/NameCard";
import { progressSelectors } from "@/stores/progress";
import { useProgress, useProgressHydrated } from "@/stores/StoreProvider";
import cards from "../names/NameDirectory.module.css";
import styles from "./Bookmarks.module.css";

export function BookmarkList({ names }: { names: readonly NameCardItem[] }) {
  const bookmarkedIds = useProgress(progressSelectors.bookmarkedNameIds);
  const hydrated = useProgressHydrated();
  const bookmarkedNames = names.filter(({ id }) => bookmarkedIds.includes(id));
  const list = useRef<HTMLUListElement>(null);
  const browse = useRef<HTMLAnchorElement>(null);
  const focusAfterRemoval = useRef<number | null>(null);

  useLayoutEffect(() => {
    const index = focusAfterRemoval.current;
    if (index === null) return;
    focusAfterRemoval.current = null;

    const links = list.current?.querySelectorAll<HTMLAnchorElement>("li > a");
    const next = links?.[Math.min(index, links.length - 1)] ?? browse.current;
    next?.focus();
  }, [bookmarkedIds]);

  return (
    <div className={styles.collection}>
      <p className={styles.count} role="status">
        {!hydrated ? "Loading bookmarks…" : `${bookmarkedNames.length} saved ${bookmarkedNames.length === 1 ? "name" : "names"}`}
      </p>
      {hydrated && (bookmarkedNames.length ? (
        <ul ref={list} className={`${cards.list} ${styles.savedList}`} role="list">
          {bookmarkedNames.map((name, index) => (
            <NameCard key={name.id} name={name} onBookmarkToggle={() => { focusAfterRemoval.current = index; }} />
          ))}
        </ul>
      ) : (
        <section className={styles.empty} aria-labelledby="bookmarks-empty">
          <Bookmark size={26} strokeWidth={1.4} aria-hidden="true" />
          <h2 id="bookmarks-empty">No bookmarks yet</h2>
          <p>Bookmark a name to keep it here for later.</p>
          <Link ref={browse} className={styles.browse} href="/names">
            Browse the 99 Names <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      ))}
    </div>
  );
}
