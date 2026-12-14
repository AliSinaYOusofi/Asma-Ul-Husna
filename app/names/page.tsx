import { getNameTranslation, names } from "@/data/names/catalog";
import { NameCard } from "@/features/names/NameCard";
import styles from "@/features/names/NameDirectory.module.css";
import { publicMetadata } from "@/lib/site-metadata";

export const metadata = publicMetadata("/names", "All 99 Names");

export default function NameDirectoryPage() {
  return (
    <main id="main-content" tabIndex={-1} className={styles.directory}>
      <header className={styles.hero}>
        <p className={styles.heroArabic} lang="ar" dir="rtl">الأسماء الحسنى</p>
        <h1>The 99 Names</h1>
      </header>
      <ol className={styles.list} role="list">
        {names.map((name) => (
          <NameCard key={name.id} name={{ ...name, meaning: getNameTranslation(name, "en")?.meaning?.text }} />
        ))}
      </ol>
    </main>
  );
}
