"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { NameId } from "@/data/names/catalog";
import actions from "@/features/names/NameActions.module.css";
import { progressSelectors } from "@/stores/progress";
import { useProgress, useProgressHydrated } from "@/stores/StoreProvider";
import { Flashcard, type StudyName } from "./Flashcard";
import { MemorizedButton } from "./MemorizedButton";
import { buildReviewSchedule, countReviewedToday, readyToReview, type RecallMode } from "./review-schedule";
import styles from "./Study.module.css";

const dateTime = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });
const historyPageSize = 20;

type ReviewSession = { ids: readonly NameId[]; index: number; reviewed: number; mode: RecallMode; ended?: boolean };

export function Study({ names }: { names: readonly StudyName[] }) {
  const hydrated = useProgressHydrated();

  // The review queue and day boundaries use the device clock after hydration.
  if (!hydrated) return <p role="status">Loading study progress…</p>;

  return <StudyWorkspace names={names} />;
}

function StudyWorkspace({ names }: { names: readonly StudyName[] }) {
  const history = useProgress(progressSelectors.reviewHistory);
  const recordReview = useProgress((state) => state.recordReview);
  const [now, setNow] = useState(Date.now);
  const [mode, setMode] = useState<RecallMode>("meaning");
  const [session, setSession] = useState<ReviewSession | null>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const returnToReview = useRef(false);
  const namesById = useMemo(() => new Map(names.map((name) => [name.id, name])), [names]);
  const nameIds = useMemo(() => names.filter(({ meaning }) => meaning).map(({ id }) => id), [names]);
  const schedule = useMemo(() => buildReviewSchedule(history, mode), [history, mode]);
  const ready = readyToReview(nameIds, schedule, now);
  const nextDue = Math.min(...nameIds.map((id) => schedule.get(id)?.dueAt ?? Infinity));
  const card = session && !session.ended ? namesById.get(session.ids[session.index]) : undefined;
  const skipped = session ? session.index - session.reviewed : 0;
  const skippedMessage = skipped > 0
    ? `${skipped} ${skipped === 1 ? "card was" : "cards were"} skipped because the review was no longer due.`
    : "";

  useEffect(() => {
    if (!card && returnToReview.current) {
      returnToReview.current = false;
      reviewHeading.current?.focus();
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

  function startSession() {
    const startedAt = Date.now();
    const ids = readyToReview(nameIds, schedule, startedAt);
    setNow(startedAt);
    if (ids.length) {
      returnToReview.current = true;
      setSession({ ids, index: 0, reviewed: 0, mode });
    }
  }

  function submitReview(session: ReviewSession, nameId: NameId, recalled: boolean) {
    const reviewedAt = Date.now();
    const recorded = recordReview({ nameId, recalled, reviewedAt, mode: session.mode });
    setNow(reviewedAt);
    return () => setSession((current) => current === session ? {
      ...current,
      index: current.index + 1,
      reviewed: current.reviewed + Number(recorded),
    } : current);
  }

  if (session && card) {
    return (
      <>
        <Flashcard name={card} mode={session.mode} position={session.index + 1} total={session.ids.length}
          onRate={(recalled) => submitReview(session, card.id, recalled)}
          onEnd={() => setSession({ ...session, ended: true })} />
        <p className={styles.reviewNotice} role="status">{skippedMessage}</p>
      </>
    );
  }

  return (
    <div className={styles.workspace}>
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
        {ready.length ? (
          <>
            <p className={styles.ready}><strong>{ready.length}</strong> {ready.length === 1 ? "name" : "names"} ready to review</p>
            <button type="button" className={styles.primary} onClick={startSession}>
              Start review <ArrowRight size={16} aria-hidden="true" />
            </button>
          </>
        ) : (
          <p>{nameIds.length ? "You’re caught up in this mode." : "No names with meanings are available to review."}{" "}
            {Number.isFinite(nextDue) && <>Next review <time dateTime={new Date(nextDue).toISOString()}>{dateTime.format(nextDue)}</time>.</>}</p>
        )}
      </section>
      <DailyGoal count={countReviewedToday(history, now)} total={names.length} />
      <MemorizedNames names={names} />
      <ReviewHistory names={namesById} />
    </div>
  );
}

function DailyGoal({ count, total }: { count: number; total: number }) {
  const goal = useProgress(progressSelectors.dailyGoal);
  const setDailyGoal = useProgress((state) => state.setDailyGoal);
  const heading = useRef<HTMLHeadingElement>(null);

  function updateGoal(value: number | null) {
    setDailyGoal(value);
    heading.current?.focus();
  }

  function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(new FormData(event.currentTarget).get("goal"));
    if (Number.isInteger(value) && value >= 1 && value <= total) updateGoal(value);
  }

  return (
    <section className={styles.card} aria-labelledby="daily-goal-heading">
      <h2 id="daily-goal-heading" ref={heading} tabIndex={-1}>Daily goal</h2>
      <p role="status">{count} {count === 1 ? "Name" : "Names"} reviewed today{goal ? ` · Goal ${goal}` : ""}</p>
      {goal && (
        <progress className={styles.progress} aria-label="Daily review goal" max={goal} value={Math.min(count, goal)} />
      )}
      <form key={goal ?? "unset"} className={styles.goalForm} onSubmit={saveGoal}>
        <label htmlFor="study-goal">Names per day</label>
        <input id="study-goal" name="goal" type="number" inputMode="numeric" required
          min="1" max={total} defaultValue={goal ?? ""} />
        <button type="submit" className={styles.button}>Save goal</button>
        {goal && <button type="button" className={styles.button} onClick={() => updateGoal(null)}>Clear goal</button>}
      </form>
    </section>
  );
}

function MemorizedNames({ names }: { names: readonly StudyName[] }) {
  const memorized = useProgress(progressSelectors.memorizedNameIds);
  const marked = names.filter(({ id }) => memorized.includes(id));
  const summary = useRef<HTMLElement>(null);

  return (
    <details className={styles.card}>
      <summary ref={summary}>Memorized Names <span>{marked.length} of {names.length}</span></summary>
      {marked.length ? (
        <ul className={`${styles.list} ${actions.nameActions} ${actions.subtle}`} role="list">
          {marked.map((name) => (
            <li key={name.id}>
              <Link href={`/names/${name.slug}`} prefetch={false}>{name.transliteration}</Link>
              <MemorizedButton id={name.id} name={name.transliteration} onToggle={() => summary.current?.focus()} />
            </li>
          ))}
        </ul>
      ) : <p>Mark a Name as memorized from its page or a revealed flashcard.</p>}
    </details>
  );
}

function ReviewHistory({ names }: { names: ReadonlyMap<NameId, StudyName> }) {
  const history = useProgress(progressSelectors.reviewHistory);
  const recent = useMemo(() => [...history].reverse().sort((a, b) => b.reviewedAt - a.reviewedAt), [history]);
  const [limit, setLimit] = useState(historyPageSize);
  const firstRevealed = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (limit > historyPageSize) firstRevealed.current?.focus();
  }, [limit]);

  return (
    <details className={styles.card}>
      <summary>Review history <span>{history.length}</span></summary>
      {recent.length ? (
        <>
          <ol className={styles.list} role="list">
            {recent.slice(0, limit).map(({ nameId, reviewedAt, recalled, mode }, index) => {
              const name = names.get(nameId);
              if (!name) return null;
              return (
                <li key={`${nameId}:${reviewedAt}:${index}`}>
                  <Link href={`/names/${name.slug}`} prefetch={false}
                    ref={index === limit - historyPageSize ? firstRevealed : undefined}>{name.transliteration}</Link>
                  <span className={styles.outcome}>
                    {mode === "name" ? "Name" : "Meaning"} · {recalled ? "Remembered" : "Needs practice"}
                    <time dateTime={new Date(reviewedAt).toISOString()}>{dateTime.format(reviewedAt)}</time>
                  </span>
                </li>
              );
            })}
          </ol>
          {recent.length > limit && (
            <button type="button" className={styles.button} onClick={() => setLimit(limit + historyPageSize)}>
              Show older reviews
            </button>
          )}
        </>
      ) : <p>Your completed reviews will appear here.</p>}
    </details>
  );
}
