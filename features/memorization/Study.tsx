"use client";

import { PageLink } from "@/features/navigation/PageTransition";
import { LoadingReveal } from "@/features/navigation/LoadingReveal";
import { ResultSwitch } from "@/features/navigation/ResultSwitch";
import { StatusMessage } from "@/features/navigation/StatusMessage";
import { ArrowRight } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { create } from "zustand";
import type { NameId } from "@/data/names/catalog";
import actions from "@/features/names/NameActions.module.css";
import { progressSelectors } from "@/stores/progress";
import { useProgress, useProgressHydrated } from "@/stores/StoreProvider";
import { DailyGoal } from "./DailyGoal";
import { Flashcard, type StudyName } from "./Flashcard";
import { MemorizedButton } from "./MemorizedButton";
import { buildReviewSchedule, countReviewedToday, localMidnight, readyToReview, type RecallMode } from "./review-schedule";
import styles from "./Study.module.css";

const historyPageSize = 20;

function useReviewDateTime() {
  const format = useFormatter();
  // Review times follow the device clock used by the schedule.
  const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  return (at: number) => format.dateTime(at, { dateStyle: "medium", timeStyle: "short", timeZone });
}

type ReviewSession = {
  ids: readonly NameId[];
  index: number;
  reviewed: number;
  mode: RecallMode;
  initialCount: number;
  revealed?: boolean;
  rating?: { recalled: boolean; recorded: boolean };
  ended?: boolean;
};

// Cached locale routes share one in-memory review. Only IDs cross locales,
// so the active route always supplies the wording for the current card.
const useReview = create<{
  mode: RecallMode;
  session: ReviewSession | null;
  pending: ReviewSession | null;
}>(() => ({ mode: "meaning", session: null, pending: null }));

export function Study({ names }: { names: readonly StudyName[] }) {
  const t = useTranslations("Study");
  const hydrated = useProgressHydrated();

  // The review queue and day boundaries use the device clock after hydration.
  return (
    <LoadingReveal ready={hydrated} label={t("loading")} placeholder={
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
  const t = useTranslations("Study");
  const formatReviewTime = useReviewDateTime();
  const id = useId();
  const history = useProgress(progressSelectors.reviewHistory);
  const dailyGoal = useProgress(progressSelectors.dailyGoal);
  const recordReview = useProgress((state) => state.recordReview);
  const [now, setNow] = useState(Date.now);
  const { mode, session, pending } = useReview();
  const setMode = (mode: RecallMode) => useReview.setState({ mode });
  const panel = useRef<HTMLDivElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const returnToReview = useRef(false);
  const namesById = useMemo(() => new Map(names.map((name) => [name.id, name])), [names]);
  const nameIds = useMemo(() => names.filter(({ meaning }) => meaning?.text).map(({ id }) => id), [names]);
  const schedule = useMemo(() => buildReviewSchedule(history, mode), [history, mode]);
  const ready = readyToReview(nameIds, schedule, now, dailyGoal);
  const dueCount = ready.filter(id => schedule.has(id)).length;
  const tomorrow = localMidnight(now, 1);
  const nextDue = Math.min(...nameIds.map((id) => schedule.get(id)?.dueAt ?? tomorrow));
  const card = session && !session.ended ? namesById.get(session.ids[session.index]) : undefined;
  const skipped = session ? session.index - session.reviewed : 0;
  const skippedMessage = skipped > 0 ? t("skipped", { count: skipped }) : "";

  useLayoutEffect(() => {
    if (card) returnToReview.current = true;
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
    // A cached locale can resume with a clock older than the latest rating.
    updateClock();
    const interval = window.setInterval(updateClock, 15_000);
    window.addEventListener("focus", updateClock);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", updateClock);
    };
  }, []);

  function changeSession(next: ReviewSession) {
    if (!panel.current?.closest('[data-animation="system"]') || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      useReview.setState({ session: next, pending: null });
    } else {
      useReview.setState({ pending: next });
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
      useReview.setState({ session: pending, pending: null });
    };
    return () => fade.cancel();
  }, [pending, card]);

  function startSession() {
    const startedAt = Date.now();
    const ids = readyToReview(nameIds, schedule, startedAt, dailyGoal);
    setNow(startedAt);
    if (ids.length) {
      changeSession({ ids, index: 0, reviewed: 0, mode, initialCount: countReviewedToday(history, startedAt) });
    }
  }

  function submitReview(session: ReviewSession, nameId: NameId, recalled: boolean) {
    if (session.rating || useReview.getState().session !== session) return;
    const reviewedAt = Date.now();
    const recorded = recordReview({ nameId, recalled, reviewedAt, mode: session.mode });
    setNow(reviewedAt);
    useReview.setState({ session: { ...session, rating: { recalled, recorded } } });
  }

  function advance(session: ReviewSession) {
    if (!session.rating || useReview.getState().session !== session) return;
    const next = { ...session, revealed: false, rating: undefined,
      index: session.index + 1, reviewed: session.reviewed + Number(session.rating.recorded) };
    if (next.index === session.ids.length) changeSession(next);
    else useReview.setState({ session: next });
  }

  if (session && card) {
    return (
      <div key="session" ref={panel} className={styles.session} inert={!!pending} data-first={session.index === 0}>
        <Flashcard name={card} nextId={session.ids[session.index + 1]}
          mode={session.mode} position={session.index + 1} total={session.ids.length}
          revealed={!!session.revealed} onReveal={() => useReview.setState({ session: { ...session, revealed: true } })}
          onRate={(recalled) => submitReview(session, card.id, recalled)}
          pending={session.rating} onAdvance={() => advance(session)}
          onEnd={() => changeSession({ ...session, ended: true })} />
        <StatusMessage className={styles.reviewNotice} message={skippedMessage} />
      </div>
    );
  }

  return (
    <div key="overview" ref={panel} className={styles.workspace} inert={!!pending} data-returning={!!session}>
      <section className={`${styles.card} ${styles.review}`} aria-labelledby={`review-heading-${id}`}>
        <h2 id={`review-heading-${id}`} ref={reviewHeading} tabIndex={-1}
          aria-describedby={session ? `review-result-${id}` : undefined}>{t("review")}</h2>
        {session && (
          <p id={`review-result-${id}`} role="status">
            {/* Keep both sentences in reading order when fallback text wraps in RTL. */}
            <bdi>
              {t(session.ended ? "ended" : "complete", { count: session.reviewed })}
              {skippedMessage && <> <bdi>{skippedMessage}</bdi></>}
            </bdi>
          </p>
        )}
        <fieldset className={styles.modePicker} aria-describedby={`practice-mode-help-${id}`}>
          <legend>{t("practiceMode")}</legend>
          <label>
            <input type="radio" name={`recall-mode-${id}`} checked={mode === "meaning"} onChange={() => setMode("meaning")} />
            {t("recallMeaning")}
          </label>
          <label>
            <input type="radio" name={`recall-mode-${id}`} checked={mode === "name"} onChange={() => setMode("name")} />
            {t("recallName")}
          </label>
        </fieldset>
        <p id={`practice-mode-help-${id}`} className={styles.modeHelp}><bdi>{t("modeHelp")}</bdi></p>
        <ResultSwitch empty={!ready.length} fallback={
          <p role="status">
            <bdi>{Number.isFinite(nextDue) ? t.rich(nextDue < tomorrow ? "caughtUp" : "doneToday", {
              date: formatReviewTime(nextDue),
              time: value => <time dateTime={new Date(nextDue).toISOString()} dir="auto">{value}</time>,
            }) : t("noMeanings")}</bdi>
          </p>
        }>
          <p className={styles.ready}><bdi>{t.rich("ready", {
            due: dueCount, fresh: ready.length - dueCount, strong: value => <strong>{value}</strong>,
          })}</bdi></p>
          <button type="button" className={styles.primary} onClick={startSession}>
            {t("startReview")} <ArrowRight size={16} aria-hidden="true" />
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

// Share the disclosure state across cached locale routes in this tab.
const useMemorizedOpen = create<boolean>(() => false);

function MemorizedNames({ names }: { names: readonly StudyName[] }) {
  const t = useTranslations("MemorizedNames");
  const open = useMemorizedOpen();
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
    <details className={styles.card} open={open} onToggle={event => {
      const next = event.currentTarget.open;
      if (next !== open) useMemorizedOpen.setState(next);
    }}>
      <summary ref={summary}>
        {t("title")}
        <span className={styles.memorizedCount}>
          <bdi>{t("progress", { count: memorized.length, total: names.length })}</bdi>
        </span>
      </summary>
      <div className={styles.disclosure}>
        <ResultSwitch empty={!memorized.length} fallback={
          <p><bdi>{t("empty")}</bdi></p>
        }>
          <ul className={`${styles.list} ${actions.nameActions} ${actions.subtle}`} role="list">
            {rows.map(name => (
              <li key={name.id} inert={leaving.includes(name.id)}>
                <PageLink href={`/names/${name.slug}`}>
                  <bdi lang="ar-Latn" dir="ltr">{name.transliteration}</bdi>
                </PageLink>
                <MemorizedButton id={name.id} name={name.transliteration} onUnmark={button => unmark(button, name.id)} />
              </li>
            ))}
          </ul>
        </ResultSwitch>
      </div>
    </details>
  );
}

// Keep the same history view across cached locale routes in this tab.
const useHistoryView = create(() => ({ open: false, limit: historyPageSize }));

function ReviewHistory({ names }: { names: ReadonlyMap<NameId, StudyName> }) {
  const t = useTranslations("ReviewHistory");
  const format = useFormatter();
  const formatReviewTime = useReviewDateTime();
  const history = useProgress(progressSelectors.reviewHistory);
  const recent = useMemo(() => [...history].reverse().sort((a, b) => b.reviewedAt - a.reviewedAt), [history]);
  const { open, limit } = useHistoryView();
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
    useHistoryView.setState(state => ({ limit: state.limit + historyPageSize }));
  }

  return (
    <details className={styles.card} open={open} onToggle={event => {
      const next = event.currentTarget.open;
      if (next !== open) useHistoryView.setState({ open: next });
    }}>
      <summary>{t("title")} <span>{format.number(history.length)}</span></summary>
      <div ref={content} className={styles.disclosure}>
        <ResultSwitch empty={!recent.length} fallback={<p><bdi>{t("empty")}</bdi></p>}>
          <ol className={styles.list} role="list">
            {recent.slice(0, limit).map(({ nameId, reviewedAt, recalled, mode }, index) => {
              const name = names.get(nameId);
              if (!name) return null;
              return (
                <li key={`${nameId}:${reviewedAt}:${index}`}>
                  <PageLink href={`/names/${name.slug}`}
                    ref={index === limit - historyPageSize ? firstRevealed : undefined}>
                    <bdi lang="ar-Latn" dir="ltr">{name.transliteration}</bdi>
                  </PageLink>
                  <span className={styles.outcome}>
                    <bdi>{mode === "name"
                      ? t(recalled ? "nameRemembered" : "nameNeedsPractice")
                      : t(recalled ? "meaningRemembered" : "meaningNeedsPractice")}</bdi>
                    <time dateTime={new Date(reviewedAt).toISOString()}>
                      {formatReviewTime(reviewedAt)}
                    </time>
                  </span>
                </li>
              );
            })}
          </ol>
          {recent.length > limit && (
            <button type="button" className={styles.button} onClick={showOlder}>
              {t("showOlder")}
            </button>
          )}
        </ResultSwitch>
      </div>
    </details>
  );
}
