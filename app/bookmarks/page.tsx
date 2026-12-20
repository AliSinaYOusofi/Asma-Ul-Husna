import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import { BookmarkList } from "@/features/bookmarks/BookmarkList";
import { PageMain } from "@/features/navigation/PageTransition";
import layout from "@/features/names/NameDirectory.module.css";
import styles from "@/features/bookmarks/Bookmarks.module.css";

export const metadata: Metadata = { title: "Bookmarks", robots: { index: false } };

export default function BookmarksPage() {
  return (
    <PageMain className={layout.directory}>
      <header className={styles.hero}>
        <Bookmark size={23} strokeWidth={1.4} aria-hidden="true" />
        <h1>Bookmarks</h1>
      </header>
      <BookmarkList />
    </PageMain>
  );
}
