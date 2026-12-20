import { NameDirectoryList } from "@/features/names/NameCard";
import styles from "@/features/names/NameDirectory.module.css";
import { publicMetadata } from "@/lib/site-metadata";
import { PageMain } from "@/features/navigation/PageTransition";

export const metadata = publicMetadata("/names", "All 99 Names");

export default function NameDirectoryPage() {
  return (
    <PageMain className={styles.directory}>
      <header className={styles.hero}>
        <p className={styles.heroArabic} lang="ar" dir="rtl">الأسماء الحسنى</p>
        <h1>The 99 Names</h1>
      </header>
      <NameDirectoryList />
    </PageMain>
  );
}
