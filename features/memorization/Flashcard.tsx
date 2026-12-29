"use client";

import { PageLink } from "@/features/navigation/PageTransition";
import { ArrowUpRight, Check, Eye, RotateCcw, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef } from "react";
import type { NameRecord } from "@/data/names/catalog";
import { getTextAttributes, type Locale } from "@/i18n/locales";
import { resolveNameArtwork } from "@/features/names/display-styles";
import NameArt from "@/features/names/NameArt";
import actions from "@/features/names/NameActions.module.css";
import { usePreferences, useMotionPreference } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import { MemorizedButton } from "./MemorizedButton";
import type { RecallMode } from "./review-schedule";
import styles from "./Study.module.css";

export type StudyName = Pick<NameRecord, "id" | "slug" | "arabic" | "transliteration"> & {
  meaning?: Readonly<{ text: string; locale: Locale }>;
};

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
  revealed,
  onReveal,
  onRate,
  pending,
  onAdvance,
  onEnd,
}: {
  name: StudyName;
  nextId?: StudyName["id"];
  mode: RecallMode;
  position: number;
  total: number;
  revealed: boolean;
  onReveal: () => void;
  onRate: (recalled: boolean) => void;
  pending?: { recalled: boolean };
  onAdvance: () => void;
  onEnd: () => void;
}) {
  const motionEnabled = useMotionPreference() === "system";
  const id = useId();
  const displayStyle = usePreferences(preferenceSelectors.displayStyle);
  const advance = useEffectEvent(onAdvance);
  const previous = useRef<{ body: number; artwork: number } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const artwork = useRef<HTMLDivElement>(null);
  const recallName = mode === "name";
  const { meaning } = name;
  const meaningLanguage = meaning && getTextAttributes(meaning.locale);
  const t = useTranslations("Flashcard");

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
        duration: 220, easing: "cubic-bezier(.22,.72,.2,1)",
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
    onReveal();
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
            duration: 110, easing: "ease-in", fill: "forwards",
          });
        });
        await Promise.allSettled(exit.map(item => item.finished));
        if (cancelled) return;
        measure();
      }
      advance();
    });
    return () => {
      cancelled = true;
      exit.forEach(item => item.cancel());
    };
  }, [pending, position, total, motionEnabled]);

  return (
    <section className={`${styles.card} ${styles.flashcard}`} aria-labelledby={`flashcard-heading-${id}`}>
      <div className={styles.sessionBar}>
        <h2 id={`flashcard-heading-${id}`} ref={heading} tabIndex={-1}>{t("position", { position, total })}</h2>
        <progress className={styles.progress} aria-label={t("progress")} max={total} value={position} />
        <button type="button" className={styles.button} disabled={!!pending} onClick={onEnd}>
          <X size={15} aria-hidden="true" /> {t("endReview")}
        </button>
      </div>
      <div key={name.id} ref={body} className={styles.cardBody} inert={!!pending}>
        <div ref={artwork} className={styles.artwork}>
          <div className={styles.artFace} data-card-face>
            {recallName && meaning && (
              <p className={styles.meaningClue} inert={revealed} {...meaningLanguage}>{meaning.text}</p>
            )}
            <div className={styles.ink} inert={recallName && !revealed}>
              <NameArt name={name} displayStyle={displayStyle} />
            </div>
          </div>
        </div>
        <div className={styles.response} data-card-face>
          <div className={styles.prompt} inert={revealed}>
            <h3 className={styles.answer}><bdi>{t(recallName ? "namePrompt" : "meaningPrompt")}</bdi></h3>
            <p className={styles.meaning}><bdi>{t(recallName ? "nameHint" : "meaningHint")}</bdi></p>
            <button type="button" className={styles.primary} onClick={reveal}>
              <Eye size={17} aria-hidden="true" /> {t("reveal")}
            </button>
          </div>
          {revealed && (
            <div className={styles.revealed}>
              <h3 ref={answer} tabIndex={-1} className={styles.answer}
                aria-describedby={meaning ? `flashcard-meaning-${id}` : undefined}>
                <bdi lang="ar-Latn" dir="ltr">{name.transliteration}</bdi>
              </h3>
              {meaning && <p id={`flashcard-meaning-${id}`} className={styles.meaning} {...meaningLanguage}>{meaning.text}</p>}
              <p id={`recall-rating-${id}`} className={styles.ratingQuestion}>
                <bdi>{t(recallName ? "nameRating" : "meaningRating")}</bdi>
              </p>
              <div className={styles.ratings} role="group" aria-labelledby={`recall-rating-${id}`}>
                <button type="button" className={styles.button} data-rated={pending ? !pending.recalled : undefined}
                  onClick={() => onRate(false)}>
                  <RotateCcw size={16} aria-hidden="true" /> {t("needsPractice")}
                </button>
                <button type="button" className={styles.primary} data-rated={pending?.recalled}
                  onClick={() => onRate(true)}>
                  <Check size={16} aria-hidden="true" /> {t("remembered")}
                </button>
              </div>
              <div className={`${styles.actions} ${actions.nameActions} ${actions.subtle}`}>
                <MemorizedButton id={name.id} name={name.transliteration} />
                <PageLink className={styles.button} href={`/names/${name.slug}`}>
                  {t("viewName")} <ArrowUpRight size={15} aria-hidden="true" />
                </PageLink>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
