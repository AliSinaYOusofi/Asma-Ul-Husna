"use client";

import { Check } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { StatusMessage } from "@/features/navigation/StatusMessage";
import { useMotionPreference, useProgress, useProgressSaveFailed } from "@/stores/StoreProvider";
import { progressSelectors } from "@/stores/progress";
import styles from "./Study.module.css";

function reviewed(count: number) {
  return `${count} ${count === 1 ? "Name" : "Names"} reviewed today`;
}

function fillOffset(count: number, goal: number | null) {
  return goal ? `${Math.min(1, count / goal) * 100 - 100}%` : "-100%";
}

function GoalProgress({ count, initialCount, goal }: {
  count: number;
  initialCount: number;
  goal: number | null;
}) {
  const motion = useMotionPreference();
  const today = useRef<HTMLSpanElement>(null);
  const target = useRef<HTMLSpanElement>(null);
  const shown = useRef({ count: initialCount, goal: goal ?? 0 });

  // Animate only the visual readout. The live region and native progress bar
  // always expose the final values, even when a second save interrupts a fill.
  useLayoutEffect(() => {
    const label = today.current;
    const number = target.current;
    if (!label || !number) return;

    const from = shown.current;
    const changed = from.count !== count || (goal !== null && from.goal !== goal);
    const animate = changed && motion === "system";
    const start = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const t = animate ? Math.min(1, Math.max(0, now - start) / 460) : 1;
      const ease = 1 - (1 - t) ** 3;
      const next = {
        count: Math.round(from.count + (count - from.count) * ease),
        goal: goal === null ? from.goal : Math.round(from.goal + (goal - from.goal) * ease),
      };
      if (label.textContent !== reviewed(next.count)) label.textContent = reviewed(next.count);
      if (number.textContent !== String(next.goal)) number.textContent = String(next.goal);
      shown.current = next;
      if (t < 1) frame = requestAnimationFrame(draw);
    };
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [count, goal, motion]);

  return (
    <>
      <span className="sr-only" role="status">{reviewed(count)}{goal ? ` · Goal ${goal}` : ""}</span>
      <p className={styles.goalStatus} aria-hidden="true">
        <span ref={today} />
        <span className={styles.goalTarget}>Goal <span ref={target} /></span>
      </p>
      <div className={styles.goalMeter}>
        <div>
          <div className={styles.goalTrack} aria-hidden="true">
            <span style={{
              "--goal-from": fillOffset(initialCount, goal),
              "--goal-to": fillOffset(count, goal),
            } as CSSProperties} />
          </div>
          {goal && (
            <progress className={styles.goalNative} aria-label="Daily review goal" max={goal} value={Math.min(count, goal)} />
          )}
        </div>
      </div>
    </>
  );
}

export function DailyGoal({ count, initialCount, total }: { count: number; initialCount: number; total: number }) {
  const goal = useProgress(progressSelectors.dailyGoal);
  const setDailyGoal = useProgress(state => state.setDailyGoal);
  const saveFailed = useProgressSaveFailed();
  const heading = useRef<HTMLHeadingElement>(null);
  const [feedback, setFeedback] = useState<{ id: number; label: string } | null>(null);
  // The keyed input also resets when the saved goal changes in another tab.
  const [invalidFor, setInvalidFor] = useState<number | null>();
  const invalid = invalidFor === goal;
  if (!invalid && invalidFor !== undefined) setInvalidFor(undefined);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 1400);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  function updateGoal(value: number | null) {
    setDailyGoal(value);
    setFeedback(last => ({ id: (last?.id ?? 0) + 1, label: value === null ? "Cleared" : "Saved" }));
    heading.current?.focus({ preventScroll: true });
  }

  function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(new FormData(event.currentTarget).get("goal"));
    if (Number.isInteger(value) && value >= 1 && value <= total) updateGoal(value);
  }

  return (
    <section className={`${styles.card} ${styles.dailyGoal}`} data-active={goal !== null} aria-labelledby="daily-goal-heading">
      <div className={styles.goalHeader}>
        <h2 id="daily-goal-heading" ref={heading} tabIndex={-1}>Daily goal</h2>
        <span className={styles.goalFeedback} role="status">
          {!saveFailed && ["Saved", "Cleared"].map(label => (
            <span key={label} aria-hidden={feedback?.label !== label}>
              <Check size={15} aria-hidden="true" />
              <span key={feedback?.label === label ? feedback.id : 0}>{label}</span>
            </span>
          ))}
        </span>
      </div>
      <GoalProgress count={count} initialCount={initialCount} goal={goal} />
      {!saveFailed && <small>Progress is saved on this device only.</small>}
      <form className={styles.goalForm} onSubmit={saveGoal}>
        <label htmlFor="study-goal">Names per day</label>
        <input key={goal ?? "unset"} id="study-goal" name="goal" type="number" inputMode="numeric" required
          min="1" max={total} defaultValue={goal ?? ""}
          aria-invalid={invalid || undefined} aria-describedby={invalid ? "study-goal-error" : undefined}
          onInvalid={event => {
            event.preventDefault();
            setFeedback(null);
            setInvalidFor(goal);
            event.currentTarget.focus();
          }}
          onChange={event => {
            if (event.currentTarget.validity.valid) setInvalidFor(undefined);
          }} />
        <button type="submit" className={styles.button}>Save goal</button>
        <div className={styles.goalClear} inert={goal === null}>
          <div>
            <button type="button" className={styles.button} onClick={() => updateGoal(null)}>Clear goal</button>
          </div>
        </div>
      </form>
      <StatusMessage id="study-goal-error" className={styles.goalError}
        message={invalid ? `Enter a whole number from 1 to ${total}.` : null} />
    </section>
  );
}
