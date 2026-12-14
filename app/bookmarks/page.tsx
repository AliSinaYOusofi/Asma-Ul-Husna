import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import { getNameTranslation, names } from "@/data/names/catalog";
import { BookmarkList } from "@/features/bookmarks/BookmarkList";
import layout from "@/features/names/NameDirectory.module.css";
import styles from "@/features/bookmarks/Bookmarks.module.css";

export const metadata: Metadata = { title: "Bookmarks", robots: { index: false } };

export default function BookmarksPage() {
  return (
    <main id="main-content" tabIndex={-1} className={layout.directory}>
      <header className={styles.hero}>
        <Bookmark size={23} strokeWidth={1.4} aria-hidden="true" />
        <h1>Bookmarks</h1>
      </header>
      <BookmarkList names={names.map((name) => {
        const { id, slug, arabic, transliteration, pronunciation } = name;
        return { id, slug, arabic, transliteration, pronunciation, meaning: getNameTranslation(name, "en")?.meaning?.text };
      })} />
    </main>
  );
}
