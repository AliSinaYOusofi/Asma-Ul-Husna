"use client";

import { useTranslations } from "next-intl";
import { PageLink, PageMain } from "@/features/navigation/PageTransition";
import styles from "@/features/names/NamePages.module.css";

export default function PageError({ retry }: { retry: () => void }) {
  const t = useTranslations();
  return (
    <PageMain className={styles.directory}>
      <div role="alert"><h1 className={styles.title}>{t("PageError.title")}</h1></div>
      <div className="mt-4 flex flex-wrap items-center gap-4 wrap-anywhere">
        <button type="button" className="min-h-11 cursor-pointer rounded-lg border px-4" onClick={() => retry()}>
          {t("PageError.retry")}
        </button>
        <PageLink className="underline underline-offset-4" href="/names">{t("Common.browseNames")}</PageLink>
      </div>
    </PageMain>
  );
}
