import { getTranslations } from "next-intl/server";
import { PageLink, PageMain } from "@/features/navigation/PageTransition";
import styles from "@/features/names/NamePages.module.css";

export async function generateMetadata() {
  const t = await getTranslations("NotFound");
  return { title: t("title"), description: null };
}

export default async function NotFound() {
  const t = await getTranslations();
  return (
    <PageMain className={styles.directory}>
      <h1 className={styles.title}>{t("NotFound.title")}</h1>
      <p className={styles.bookmarkStatus}><PageLink href="/names">{t("Common.browseNames")}</PageLink></p>
    </PageMain>
  );
}
