"use client";

import { PageLink } from "@/features/navigation/PageTransition";
import { LoadingReveal } from "@/features/navigation/LoadingReveal";
import { ResultSwitch } from "@/features/navigation/ResultSwitch";
import { StatusMessage } from "@/features/navigation/StatusMessage";
import { ArrowRight } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { NameId } from "@/data/names/catalog";
import actions from "@/features/names/NameActions.module.css";
import { progressSelectors } from "@/stores/progress";
import { useProgress, useProgressHydrated } from "@/stores/StoreProvider";
import { DailyGoal } from "./DailyGoal";
import { Flashcard, type StudyName } from "./Flashcard";
import { MemorizedButton } from "./MemorizedButton";
import { buildReviewSchedule, countReviewedToday, localMidnight, readyToReview, type RecallMode } from "./review-schedule";
import styles from "./Study.module.css";

const dateTime = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });
const historyPageSize = 20;

type ReviewSession = {
  ids: readonly NameId[];
  index: number;
  reviewed: number;
  mode: RecallMode;
  initialCount: number;
  ended?: boolean;
};

export function Study({ names }: { names: readonly StudyName[] }) {
  const hydrated = useProgressHydrated();

  // The review queue and day boundaries use the device clock after hydration.
  return (
    <LoadingReveal ready={hydrated} label="Loading study progress…" placeholder={
      <div className={styles.workspace}>
        <div className={`${styles.card} ${styles.review} ${styles.skeleton}`} />
        <div className={`${styles.card} ${styles.skeleton}`} />
        <div className={`${styles.card} ${styles.skeleton}`} />
        <div className={`${styles.card} ${styles.skeleton}`} />
      </div>
    }>
      <StudyWorkspace names={names} />
    </LoadingReveal>
  );
}

function StudyWorkspace({ names }: { names: readonly StudyName[] }) {
  const history = useProgress(progressSelectors.reviewHistory);
  const dailyGoal = useProgress(progressSelectors.dailyGoal);
  const recordReview = useProgress((state) => state.recordReview);
  const [now, setNow] = useState(Date.now);
  const [mode, setMode] = useState<RecallMode>("meaning");
  const [session, setSession] = useState<ReviewSession | null>(null);
  const [pending, setPending] = useState<ReviewSession | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const returnToReview = useRef(false);
  const namesById = useMemo(() => new Map(names.map((name) => [name.id, name])), [names]);
  const nameIds = useMemo(() => names.filter(({ meaning }) => meaning).map(({ id }) => id), [names]);
  const schedule = useMemo(() => buildReviewSchedule(history, mode), [history, mode]);
  const ready = readyToReview(nameIds, schedule, now, dailyGoal);
  const dueCount = ready.filter(id => schedule.has(id)).length;
  const tomorrow = localMidnight(now, 1);
  const nextDue = Math.min(...nameIds.map((id) => schedule.get(id)?.dueAt ?? tomorrow));
  const card = session && !session.ended ? namesById.get(session.ids[session.index]) : undefined;
  const skipped = session ? session.index - session.reviewed : 0;
  const skippedMessage = skipped > 0
    ? `${skipped} ${skipped === 1 ? "card was" : "cards were"} skipped because the review was no longer due.`
    : "";

  useLayoutEffect(() => {
    if (!card && returnToReview.current) {
      returnToReview.current = false;
      const heading = reviewHeading.current;
      heading?.focus({ preventScroll: true });
      if (heading && heading.getBoundingClientRect().top < 0) {
        heading.scrollIntoView({ block: "nearest", behavior: "instant" });
      }
    }
  }, [card]);

  useEffect(() => {
    const updateClock = () => setNow(Date.now());
    const interval = window.setInterval(updateClock, 15_000);
    window.addEventListener("focus", updateClock);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", updateClock);
    };
  }, []);

  function changeSession(next: ReviewSession) {
    if (!panel.current?.closest('[data-animation="system"]') || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSession(next);
    } else {
      setPending(next);
    }
  }

  // Only the boundary between the overview and the review moves the whole
  // panel. Each rating is saved immediately, before any outgoing animation.
  useLayoutEffect(() => {
    const node = panel.current;
    if (!pending || !node) return;
    const { opacity, translate, scale } = getComputedStyle(node);
    const fade = node.animate([
      { opacity, translate, scale },
      { opacity: 0, translate: card ? "0 8px" : "0 -8px", scale: .985 },
    ], { duration: 150, easing: "ease-in", fill: "forwards" });
    fade.onfinish = () => {
      setSession(pending);
      setPending(null);
    };
    return () => fade.cancel();
  }, [pending, card]);

  function startSession() {
    const startedAt = Date.now();
    const ids = readyToReview(nameIds, schedule, startedAt, dailyGoal);
    setNow(startedAt);
    if (ids.length) {
      returnToReview.current = true;
      changeSession({ ids, index: 0, reviewed: 0, mode, initialCount: countReviewedToday(history, startedAt) });
    }
  }

  function submitReview(session: ReviewSession, nameId: NameId, recalled: boolean) {
    const reviewedAt = Date.now();
    const recorded = recordReview({ nameId, recalled, reviewedAt, mode: session.mode });
    setNow(reviewedAt);
    const next = { ...session, index: session.index + 1, reviewed: session.reviewed + Number(recorded) };
    return () => {
      if (next.index === session.ids.length) changeSession(next);
      else setSession(current => current === session ? next : current);
    };
  }

  if (session && card) {
    return (
      <div key="session" ref={panel} className={styles.session} inert={!!pending} data-first={session.index === 0}>
        <Flashcard name={card} nextId={session.ids[session.index + 1]}
          mode={session.mode} position={session.index + 1} total={session.ids.length}
          onRate={(recalled) => submitReview(session, card.id, recalled)}
          onEnd={() => changeSession({ ...session, ended: true })} />
        <StatusMessage className={styles.reviewNotice} message={skippedMessage} />
      </div>
    );
  }

  return (
    <div key="overview" ref={panel} className={styles.workspace} inert={!!pending} data-returning={!!session}>
      <section className={`${styles.card} ${styles.review}`} aria-labelledby="review-heading">
        <h2 id="review-heading" ref={reviewHeading} tabIndex={-1}
          aria-describedby={session ? "review-result" : undefined}>Review</h2>
        {session && (
          <p id="review-result" role="status">
            {session.ended ? "Review ended." : "Review complete."} You reviewed {session.reviewed}{" "}
            {session.reviewed === 1 ? "Name" : "Names"}. {skippedMessage}
          </p>
        )}
        <fieldset className={styles.modePicker} aria-describedby="practice-mode-help">
          <legend>Practice mode</legend>
          <label>
            <input type="radio" name="recall-mode" checked={mode === "meaning"} onChange={() => setMode("meaning")} />
            Recall the meaning
          </label>
          <label>
            <input type="radio" name="recall-mode" checked={mode === "name"} onChange={() => setMode("name")} />
            Recall the name
          </label>
        </fieldset>
        <p id="practice-mode-help" className={styles.modeHelp}>Each mode has its own review schedule.</p>
        <ResultSwitch empty={!ready.length} fallback={
          <p role="status">{!nameIds.length ? "No names with meanings are available to review."
            : nextDue < tomorrow ? "You’re caught up for now." : "Done for today in this mode."}{" "}
            {Number.isFinite(nextDue) && <>Next review <time dateTime={new Date(nextDue).toISOString()}>{dateTime.format(nextDue)}</time>.</>}</p>
        }>
          <p className={styles.ready}><strong>{dueCount}</strong> due <strong>{ready.length - dueCount}</strong> new</p>
          <button type="button" className={styles.primary} onClick={startSession}>
            Start review <ArrowRight size={16} aria-hidden="true" />
          </button>
        </ResultSwitch>
      </section>
      <DailyGoal count={countReviewedToday(history, now)} initialCount={session?.initialCount ?? 0} total={names.length} />
      <MemorizedNames names={names} />
      <ReviewHistory names={namesById} />
    </div>
  );
}

function studyMotion(element: HTMLElement) {
  return element.closest('[data-animation="system"]') && matchMedia("(prefers-reduced-motion: no-preference)").matches;
}

function MemorizedNames({ names }: { names: readonly StudyName[] }) {
  const memorized = useProgress(progressSelectors.memorizedNameIds);
  const [leaving, setLeaving] = useState<NameId[]>([]);
  const rows = names.filter(({ id }) => memorized.includes(id) || leaving.includes(id));
  const summary = useRef<HTMLElement>(null);

  function unmark(button: HTMLButtonElement, id: NameId) {
    const row = button.closest("li");
    if (!row?.parentElement) return;
    const buttons = Array.from(row.parentElement.querySelectorAll<HTMLButtonElement>("li:not([inert]) button"));
    const index = buttons.indexOf(button);
    const next = buttons[index + 1] ?? buttons[index - 1] ?? summary.current;
    next?.focus({ preventScroll: true });
    if (buttons.length === 1 || !studyMotion(row)) return;

    // Save immediately, retaining only the inert row until its space closes.
    setLeaving(current => [...current, id]);
    const exit = row.animate([
      { height: `${row.offsetHeight}px`, opacity: 1 },
      { opacity: 0, offset: .6 },
      { height: "0px", paddingBlock: "0px", borderBlockStartWidth: "0px", opacity: 0 },
    ], { duration: 280, easing: "cubic-bezier(.32,0,.2,1)", fill: "forwards" });
    const finish = () => setLeaving(current => current.filter(item => item !== id));
    void exit.finished.then(finish, finish);
  }

  return (
    <details className={styles.card}>
      <summary ref={summary}>Memorized Names <span>{memorized.length} of {names.length}</span></summary>
      <div className={styles.disclosure}>
        <ResultSwitch empty={!memorized.length} fallback={
          <p>Mark a Name as memorized from its page or a revealed flashcard.</p>
        }>
          <ul className={`${styles.list} ${actions.nameActions} ${actions.subtle}`} role="list">
            {rows.map(name => (
              <li key={name.id} inert={leaving.includes(name.id)}>
                <PageLink href={`/names/${name.slug}`}>{name.transliteration}</PageLink>
                <MemorizedButton id={name.id} name={name.transliteration} onUnmark={button => unmark(button, name.id)} />
              </li>
            ))}
          </ul>
        </ResultSwitch>
      </div>
    </details>
  );
}

function ReviewHistory({ names }: { names: ReadonlyMap<NameId, StudyName> }) {
  const history = useProgress(progressSelectors.reviewHistory);
  const recent = useMemo(() => [...history].reverse().sort((a, b) => b.reviewedAt - a.reviewedAt), [history]);
  const [limit, setLimit] = useState(historyPageSize);
  const firstRevealed = useRef<HTMLAnchorElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const previousHeight = useRef<number | null>(null);

  useLayoutEffect(() => {
    const panel = content.current;
    const from = previousHeight.current;
    previousHeight.current = null;
    if (!panel || from === null) return;
    firstRevealed.current?.focus({ preventScroll: true });
    if (!studyMotion(panel)) return;
    const expand = panel.animate([{ height: `${from}px` }, { height: `${panel.offsetHeight}px` }], {
      duration: 360, easing: "cubic-bezier(.22,.75,.25,1)",
    });
    return () => expand.cancel();
  }, [limit]);

  function showOlder() {
    previousHeight.current = content.current?.offsetHeight ?? null;
    setLimit(current => current + historyPageSize);
  }

  return (
    <details className={styles.card}>
      <summary>Review history <span>{history.length}</span></summary>
      <div ref={content} className={styles.disclosure}>
        <ResultSwitch empty={!recent.length} fallback={<p>Your completed reviews will appear here.</p>}>
          <ol className={styles.list} role="list">
            {recent.slice(0, limit).map(({ nameId, reviewedAt, recalled, mode }, index) => {
              const name = names.get(nameId);
              if (!name) return null;
              return (
                <li key={`${nameId}:${reviewedAt}:${index}`}>
                  <PageLink href={`/names/${name.slug}`}
                    ref={index === limit - historyPageSize ? firstRevealed : undefined}>{name.transliteration}</PageLink>
                  <span className={styles.outcome}>
                    {mode === "name" ? "Name" : "Meaning"} · {recalled ? "Remembered" : "Needs practice"}
                    <time dateTime={new Date(reviewedAt).toISOString()}>{dateTime.format(reviewedAt)}</time>
                  </span>
                </li>
              );
            })}
          </ol>
          {recent.length > limit && (
            <button type="button" className={styles.button} onClick={showOlder}>
              Show older reviews
            </button>
          )}
        </ResultSwitch>
      </div>
    </details>
  );
}
