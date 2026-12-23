import { getLocale, getTranslations } from "next-intl/server";
import { names } from "@/data/names/catalog";
import { getPathname } from "@/i18n/navigation";
import { NameDirectoryList } from "@/features/names/NameCard";
import styles from "@/features/names/NameDirectory.module.css";
import { publicMetadata } from "@/lib/site-metadata";
import { PageMain } from "@/features/navigation/PageTransition";

export async function generateMetadata() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Navigation")]);
  return publicMetadata(getPathname({ locale, href: "/names" }), t("names"));
}

export default async function NameDirectoryPage() {
  const t = await getTranslations("NameDirectory");
  return (
    <PageMain className={styles.directory}>
      <header className={styles.hero}>
        <p className={styles.heroArabic} lang="ar" dir="rtl">الأسماء الحسنى</p>
        <h1>{t("title", { count: names.length })}</h1>
      </header>
      <NameDirectoryList />
    </PageMain>
  );
}
