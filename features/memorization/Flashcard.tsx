"use client";

import { PageLink } from "@/features/navigation/PageTransition";
import { ArrowUpRight, Check, Eye, RotateCcw, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { NameRecord } from "@/data/names/catalog";
import { resolveNameArtwork } from "@/features/names/display-styles";
import NameArt from "@/features/names/NameArt";
import actions from "@/features/names/NameActions.module.css";
import { usePreferences, useMotionPreference } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import { MemorizedButton } from "./MemorizedButton";
import type { RecallMode } from "./review-schedule";
import styles from "./Study.module.css";

export type StudyName = Pick<NameRecord, "id" | "slug" | "arabic" | "transliteration"> & {
  meaning?: string;
};

type Rating = { id: StudyName["id"]; recalled: boolean; advance: () => void };

function focusInView(heading: HTMLHeadingElement | null) {
  if (!heading) return;
  heading.focus({ preventScroll: true });
  const { top, bottom } = heading.getBoundingClientRect();
  if (top < 0 || bottom > window.innerHeight) {
    const smooth = heading.closest('[data-animation="system"]') && matchMedia("(prefers-reduced-motion: no-preference)").matches;
    heading.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "instant" });
  }
}

export function Flashcard({
  name,
  nextId,
  mode,
  position,
  total,
  onRate,
  onEnd,
}: {
  name: StudyName;
  nextId?: StudyName["id"];
  mode: RecallMode;
  position: number;
  total: number;
  onRate: (recalled: boolean) => () => void;
  onEnd: () => void;
}) {
  const motionEnabled = useMotionPreference() === "system";
  const displayStyle = usePreferences(preferenceSelectors.displayStyle);
  const [rating, setRating] = useState<Rating | null>(null);
  const [revealedId, setRevealedId] = useState<StudyName["id"] | null>(null);
  const previous = useRef<{ body: number; artwork: number } | null>(null);
  const ratedName = useRef<StudyName["id"] | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const artwork = useRef<HTMLDivElement>(null);
  const pending = rating?.id === name.id ? rating : null;
  const revealed = revealedId === name.id;
  const recallName = mode === "name";
  const target = recallName ? "name" : "meaning";

  // The next meaning prompt shows its artwork immediately. In name mode it
  // can load behind the visible clue instead.
  useEffect(() => {
    if (recallName || !nextId) return;
    const src = resolveNameArtwork(displayStyle, nextId);
    if (!src) return;
    const image = new Image();
    image.src = src;
    void image.decode().catch(() => {});
  }, [displayStyle, nextId, recallName]);

  function measure() {
    if (body.current && artwork.current) {
      previous.current = { body: body.current.offsetHeight, artwork: artwork.current.offsetHeight };
    }
  }

  // Read the natural layout after the swap and before paint. Animate the boxes,
  // leaving the text and calligraphy at their intrinsic size throughout.
  useLayoutEffect(() => {
    const panel = body.current;
    const art = artwork.current;
    const from = previous.current;
    previous.current = null;
    if (!motionEnabled || !panel || !art || !from) return;
    const to = { body: panel.offsetHeight, artwork: art.offsetHeight };
    const animations: Animation[] = [];
    function resize(element: HTMLElement, start: number, end: number) {
      if (start === end) return;
      animations.push(element.animate([{ height: `${start}px` }, { height: `${end}px` }], {
        duration: 340, easing: "cubic-bezier(.22,.72,.2,1)",
      }));
    }
    resize(panel, from.body, to.body);
    resize(art, from.artwork, to.artwork);
    return () => animations.forEach(item => item.cancel());
  }, [name.id, revealed, motionEnabled]);

  useEffect(() => {
    focusInView(revealed ? answer.current : heading.current);
  }, [position, revealed]);

  function reveal() {
    if (motionEnabled) measure();
    setRevealedId(name.id);
  }

  function rate(recalled: boolean) {
    if (ratedName.current === name.id) return;
    ratedName.current = name.id;
    const advance = onRate(recalled);
    if (!motionEnabled) return advance();
    setRating({ id: name.id, recalled, advance });
  }

  // The review is already saved. Let the chosen icon finish before the
  // card fades, including when the session itself handles the last exit.
  useLayoutEffect(() => {
    const panel = body.current;
    if (!pending || !panel) return;
    const icon = panel.querySelector('[data-rated="true"] svg');
    let cancelled = false;
    let exit: Animation[] = [];
    void Promise.allSettled((icon?.getAnimations() ?? []).map(item => item.finished)).then(async () => {
      if (cancelled) return;
      if (position < total && motionEnabled) {
        exit = Array.from(panel.querySelectorAll("[data-card-face]"), face => {
          const { opacity, translate } = getComputedStyle(face);
          return face.animate([{ opacity, translate }, { opacity: 0, translate: "0 -6px" }], {
            duration: 150, easing: "ease-in", fill: "forwards",
          });
        });
        await Promise.allSettled(exit.map(item => item.finished));
        if (cancelled) return;
        measure();
      }
      pending.advance();
    });
    return () => {
      cancelled = true;
      exit.forEach(item => item.cancel());
    };
  }, [pending, position, total, motionEnabled]);

  return (
    <section className={`${styles.card} ${styles.flashcard}`} aria-labelledby="flashcard-heading">
      <div className={styles.sessionBar}>
        <h2 id="flashcard-heading" ref={heading} tabIndex={-1}>Card {position} of {total}</h2>
        <progress className={styles.progress} aria-label="Review position" max={total} value={position} />
        <button type="button" className={styles.button} disabled={!!pending} onClick={onEnd}>
          <X size={15} aria-hidden="true" /> End review
        </button>
      </div>
      <div key={name.id} ref={body} className={styles.cardBody} inert={!!pending}>
        <div ref={artwork} className={styles.artwork}>
          <div className={styles.artFace} data-card-face>
            {recallName && <p className={styles.meaningClue} inert={revealed}>{name.meaning}</p>}
            <div className={styles.ink} inert={recallName && !revealed}>
              <NameArt name={name} displayStyle={displayStyle} />
            </div>
          </div>
        </div>
        <div className={styles.response} data-card-face>
          <div className={styles.prompt} inert={revealed}>
            <h3 className={styles.answer}>{recallName ? "Which name fits this meaning?" : "What does this name mean?"}</h3>
            <p className={styles.meaning}>Think of the {target} or say it aloud, then reveal the answer.</p>
            <button type="button" className={styles.primary} onClick={reveal}>
              <Eye size={17} aria-hidden="true" /> Reveal answer
            </button>
          </div>
          {revealed && (
            <div className={styles.revealed}>
              <h3 ref={answer} tabIndex={-1} className={styles.answer}
                aria-describedby={name.meaning ? "flashcard-meaning" : undefined}>{name.transliteration}</h3>
              {name.meaning && <p id="flashcard-meaning" className={styles.meaning}>{name.meaning}</p>}
              <p id="recall-rating" className={styles.ratingQuestion}>
                {recallName ? "Did you recall this name?" : "Did you recall the meaning in your own words?"}
              </p>
              <div className={styles.ratings} role="group" aria-labelledby="recall-rating">
                <button type="button" className={styles.button} data-rated={pending ? !pending.recalled : undefined}
                  onClick={() => rate(false)}>
                  <RotateCcw size={16} aria-hidden="true" /> Needs practice
                </button>
                <button type="button" className={styles.primary} data-rated={pending?.recalled}
                  onClick={() => rate(true)}>
                  <Check size={16} aria-hidden="true" /> I remembered
                </button>
              </div>
              <div className={`${styles.actions} ${actions.nameActions} ${actions.subtle}`}>
                <MemorizedButton id={name.id} name={name.transliteration} />
                <PageLink className={styles.button} href={`/names/${name.slug}`}>
                  View name <ArrowUpRight size={15} aria-hidden="true" />
                </PageLink>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
