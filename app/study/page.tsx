import type { Metadata } from "next";
import { getNameTranslation, names } from "@/data/names/catalog";
import { Study } from "@/features/memorization/Study";
import { PageMain } from "@/features/navigation/PageTransition";
import styles from "@/features/memorization/Study.module.css";

export const metadata: Metadata = { title: "Study the Names", robots: { index: false } };

export default function StudyPage() {
  return (
    <PageMain className={styles.page}>
      <header className={styles.hero}>
        <p lang="ar" dir="rtl">الأسماء الحسنى</p>
        <h1>Study the Names</h1>
      </header>
      <Study names={names.map((name) => {
        const { id, slug, arabic, transliteration } = name;
        return { id, slug, arabic, transliteration, meaning: getNameTranslation(name, "en")?.meaning?.text };
      })} />
    </PageMain>
  );
}
