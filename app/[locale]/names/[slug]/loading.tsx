import { getTranslations } from "next-intl/server";
import { PendingAutoPlayExit } from "@/features/names/NamePage";
import styles from "@/features/names/NamePages.module.css";

export default async function LoadingName() {
  const t = await getTranslations("Reader");
  return (
    <PendingAutoPlayExit>
      <p className="sr-only" role="status">{t("loading")}</p>
      <main id="main-content" tabIndex={-1} className={styles.namePage} aria-busy="true" data-loading-name />
    </PendingAutoPlayExit>
  );
}
