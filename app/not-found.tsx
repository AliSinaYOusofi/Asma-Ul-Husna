import Link from "next/link";
import styles from "@/features/names/NamePages.module.css";

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className={styles.directory}>
      <h1 className={styles.title}>Page not found</h1>
      <p className={styles.bookmarkStatus}><Link href="/names">Browse the 99 Names</Link></p>
    </main>
  );
}
