"use client";

import { PageLink } from "@/features/navigation/PageTransition";
import { LoadingReveal } from "@/features/navigation/LoadingReveal";
import { ResultSwitch } from "@/features/navigation/ResultSwitch";
import { ArrowRight, Bookmark } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef } from "react";
import { NameCard, useNameCards } from "@/features/names/NameCard";
import { progressSelectors } from "@/stores/progress";
import { useProgress, useProgressHydrated } from "@/stores/StoreProvider";
import cards from "../names/NameDirectory.module.css";
import styles from "./Bookmarks.module.css";

export function BookmarkList() {
  const common = useTranslations("Common");
  const t = useTranslations("Bookmarks");
  const bookmarkedIds = useProgress(progressSelectors.bookmarkedNameIds);
  const hydrated = useProgressHydrated();
  const bookmarkedNames = useNameCards(bookmarkedIds);
  const list = useRef<HTMLUListElement>(null);
  const browse = useRef<HTMLAnchorElement>(null);
  const focusAfterRemoval = useRef<number | null>(null);

  useLayoutEffect(() => {
    const index = focusAfterRemoval.current;
    if (index === null) return;
    focusAfterRemoval.current = null;

    const links = list.current?.querySelectorAll<HTMLAnchorElement>("li > a");
    const next = bookmarkedNames.length ? links?.[Math.min(index, links.length - 1)] : browse.current;
    next?.focus();
  }, [bookmarkedNames]);

  return (
    <div className={styles.collection}>
      <LoadingReveal ready={hydrated} label={t("loading")} placeholder={
        <>
          <div className={styles.countSkeleton} />
          <div className={`${cards.list} ${styles.savedList} ${styles.skeleton}`}>
            <div /><div /><div />
          </div>
        </>
      }>
        <p className={styles.count} role="status">
          <bdi>{t("savedCount", { count: bookmarkedNames.length })}</bdi>
        </p>
        <ResultSwitch empty={!bookmarkedNames.length} fallback={
          <section className={styles.empty} aria-labelledby="bookmarks-empty">
            <Bookmark size={26} strokeWidth={1.4} aria-hidden="true" />
            <h2 id="bookmarks-empty">{t("emptyTitle")}</h2>
            <p><bdi>{t("emptyDescription")}</bdi></p>
            <PageLink ref={browse} className={styles.browse} href="/names">
              {common("browseNames")} <ArrowRight size={16} aria-hidden="true" />
            </PageLink>
          </section>
        }>
          <ul ref={list} className={`${cards.list} ${styles.savedList}`} role="list" data-saved-names>
            {bookmarkedNames.map((name, index) => (
              <NameCard key={name.id} name={name} onBookmarkToggle={() => { focusAfterRemoval.current = index; }} />
            ))}
          </ul>
        </ResultSwitch>
      </LoadingReveal>
    </div>
  );
}
