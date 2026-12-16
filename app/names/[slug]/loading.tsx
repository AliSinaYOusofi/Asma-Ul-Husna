import { PendingAutoPlayExit } from "@/features/names/NamePage";
import styles from "@/features/names/NamePages.module.css";

export default function LoadingName() {
  return (
    <PendingAutoPlayExit>
      <main id="main-content" tabIndex={-1} className={styles.namePage} aria-busy="true">
        <p className={styles.loadingName} role="status">Loading name…</p>
      </main>
    </PendingAutoPlayExit>
  );
}
