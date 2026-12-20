import { PageLink, PageMain } from "@/features/navigation/PageTransition";
import styles from "@/features/names/NamePages.module.css";

export default function NotFound() {
  return (
    <PageMain className={styles.directory}>
      <h1 className={styles.title}>Page not found</h1>
      <p className={styles.bookmarkStatus}><PageLink href="/names">Browse the 99 Names</PageLink></p>
    </PageMain>
  );
}
