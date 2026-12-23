import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Bookmark } from "lucide-react";
import { BookmarkList } from "@/features/bookmarks/BookmarkList";
import { PageMain } from "@/features/navigation/PageTransition";
import layout from "@/features/names/NameDirectory.module.css";
import styles from "@/features/bookmarks/Bookmarks.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Navigation");
  return { title: t("bookmarks"), robots: { index: false } };
}

export default async function BookmarksPage() {
  const t = await getTranslations("Navigation");
  return (
    <PageMain className={layout.directory}>
      <header className={styles.hero}>
        <Bookmark size={23} strokeWidth={1.4} aria-hidden="true" />
        <h1>{t("bookmarks")}</h1>
      </header>
      <BookmarkList />
    </PageMain>
  );
}
