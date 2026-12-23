import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { names } from "@/data/names/catalog";
import { getNameReading } from "@/features/names/name-route";
import { Study } from "@/features/memorization/Study";
import { PageMain } from "@/features/navigation/PageTransition";
import styles from "@/features/memorization/Study.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Study");
  return { title: t("title"), robots: { index: false } };
}

export default async function StudyPage() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Study")]);
  return (
    <PageMain className={styles.page}>
      <header className={styles.hero}>
        <p lang="ar" dir="rtl">الأسماء الحسنى</p>
        <h1>{t("title")}</h1>
      </header>
      <Study names={names.map((name) => {
        const { id, slug, arabic, transliteration } = name;
        const { meaning } = getNameReading(name, locale);
        return {
          id, slug, arabic, transliteration,
          meaning: meaning && { text: meaning.text, locale: meaning.locale },
        };
      })} />
    </PageMain>
  );
}
