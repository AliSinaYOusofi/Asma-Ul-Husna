"use client";

import Link from "next/link";
import { ArrowUpRight, Check, Eye, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { NameRecord } from "@/data/names/catalog";
import { PreferredNameArt } from "@/features/names/PreferredNameArt";
import actions from "@/features/names/NameActions.module.css";
import { usePreferences } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import { MemorizedButton } from "./MemorizedButton";
import type { RecallMode } from "./review-schedule";
import styles from "./Study.module.css";

export type StudyName = Pick<NameRecord, "id" | "slug" | "arabic" | "transliteration"> & {
  meaning?: string;
};

function focusInView(heading: HTMLHeadingElement | null) {
  if (!heading) return;
  heading.focus({ preventScroll: true });
  const { top, bottom } = heading.getBoundingClientRect();
  if (top < 0 || bottom > window.innerHeight) {
    heading.scrollIntoView({ block: "nearest", behavior: "instant" });
  }
}

export function Flashcard({
  name,
  mode,
  position,
  total,
  onRate,
  onEnd,
}: {
  name: StudyName;
  mode: RecallMode;
  position: number;
  total: number;
  onRate: (recalled: boolean) => () => void;
  onEnd: () => void;
}) {
  const animation = usePreferences(preferenceSelectors.animation);
  const [rating, setRating] = useState<StudyName["id"] | null>(null);
  const outgoing = useRef<Animation | null>(null);
  const ratedName = useRef<StudyName["id"] | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const changing = rating === name.id;

  useEffect(() => {
    focusInView(heading.current);
  }, [position]);

  useEffect(() => () => {
    const exit = outgoing.current;
    outgoing.current = null;
    exit?.cancel();
  }, []);

  async function rate(recalled: boolean) {
    if (ratedName.current === name.id) return;
    ratedName.current = name.id;
    setRating(name.id);
    const advance = onRate(recalled);
    const panel = body.current;
    if (panel && animation === "system" && window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      const exit = panel.animate([{ opacity: getComputedStyle(panel).opacity }, { opacity: 0 }], {
        duration: 150,
        easing: "ease-in",
        fill: "forwards",
      });
      outgoing.current = exit;
      await exit.finished.catch(() => {});
      if (outgoing.current !== exit) return;
      outgoing.current = null;
    }
    advance();
  }

  return (
    <section className={`${styles.card} ${styles.flashcard}`} aria-labelledby="flashcard-heading">
      <div className={styles.sessionBar}>
        <h2 id="flashcard-heading" ref={heading} tabIndex={-1}>Card {position} of {total}</h2>
        <progress className={styles.progress} aria-label="Review position" max={total} value={position} />
        <button type="button" className={styles.button} disabled={changing} onClick={onEnd}>
          <X size={15} aria-hidden="true" /> End review
        </button>
      </div>
      <FlashcardBody key={name.id} name={name} mode={mode} body={body} changing={changing} onRate={(value) => void rate(value)} />
    </section>
  );
}

function FlashcardBody({ name, mode, body, changing, onRate }: {
  name: StudyName;
  mode: RecallMode;
  body: RefObject<HTMLDivElement | null>;
  changing: boolean;
  onRate: (recalled: boolean) => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const answer = useRef<HTMLHeadingElement>(null);
  const recallName = mode === "name";
  const target = recallName ? "name" : "meaning";

  useEffect(() => {
    if (revealed) focusInView(answer.current);
  }, [revealed]);

  return (
    <div ref={body} className={styles.cardBody} inert={changing}>
      <div className={styles.artwork}>
        {recallName && !revealed ? (
          <p className={styles.meaningClue}>{name.meaning}</p>
        ) : (
          <PreferredNameArt name={{ id: name.id, arabic: name.arabic }} />
        )}
      </div>
      <div className={styles.response}>
        {revealed ? (
          <div className={styles.revealed}>
            <h3 ref={answer} tabIndex={-1} className={styles.answer}
              aria-describedby={name.meaning ? "flashcard-meaning" : undefined}>{name.transliteration}</h3>
            {name.meaning && <p id="flashcard-meaning" className={styles.meaning}>{name.meaning}</p>}
            <p id="recall-rating" className={styles.ratingQuestion}>
              {recallName ? "Did you recall this name?" : "Did you recall the meaning in your own words?"}
            </p>
            <div className={styles.ratings} role="group" aria-labelledby="recall-rating">
              <button type="button" className={styles.button} onClick={() => onRate(false)}>
                <RotateCcw size={16} aria-hidden="true" /> Needs practice
              </button>
              <button type="button" className={styles.primary} onClick={() => onRate(true)}>
                <Check size={16} aria-hidden="true" /> I remembered
              </button>
            </div>
            <div className={`${styles.actions} ${actions.nameActions} ${actions.subtle}`}>
              <MemorizedButton id={name.id} name={name.transliteration} />
              <Link className={styles.button} href={`/names/${name.slug}`} prefetch={false}>
                View name <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <h3 className={styles.answer}>{recallName ? "Which name fits this meaning?" : "What does this name mean?"}</h3>
            <p className={styles.meaning}>Think of the {target} or say it aloud, then reveal the answer.</p>
            <button type="button" className={styles.primary} onClick={() => setRevealed(true)}>
              <Eye size={17} aria-hidden="true" /> Reveal answer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
