import type { NameId } from "../../data/names/catalog";
import type { Review } from "../../stores/progress";

const minute = 60_000;
const day = 24 * 60 * minute;
const intervals = [1, 3, 7, 14, 30] as const;
export type RecallMode = "meaning" | "name";

type ScheduledReview = Readonly<{
  streak: number;
  dueAt: number;
}>;

export function buildReviewSchedule(
  history: readonly Review[],
  mode: RecallMode = "meaning",
): ReadonlyMap<NameId, ScheduledReview> {
  const schedule = new Map<NameId, ScheduledReview>();
  const chronological = history.filter((review) => (review.mode ?? "meaning") === mode)
    .sort((a, b) => a.reviewedAt - b.reviewedAt);

  for (const { nameId, reviewedAt, recalled } of chronological) {
    const previousStreak = schedule.get(nameId)?.streak ?? 0;
    const streak = recalled ? Math.min(previousStreak + 1, intervals.length) : 0;
    const delay = streak > 0 ? intervals[streak - 1] * day : 10 * minute;

    schedule.set(nameId, { streak, dueAt: Math.min(reviewedAt + delay, 8.64e15) });
  }

  return schedule;
}

export function readyToReview(
  ids: readonly NameId[],
  schedule: ReadonlyMap<NameId, ScheduledReview>,
  now: number,
): NameId[] {
  const due = ids.filter((id) => (schedule.get(id)?.dueAt ?? Infinity) <= now);
  due.sort((a, b) => (schedule.get(a)?.dueAt ?? 0) - (schedule.get(b)?.dueAt ?? 0));
  return [...due, ...ids.filter((id) => !schedule.has(id))];
}

export function countReviewedToday(history: readonly Review[], now: number): number {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const startOfDay = start.getTime();
  const ids = new Set<NameId>();

  for (const { nameId, reviewedAt } of history) {
    if (reviewedAt >= startOfDay && reviewedAt <= now) ids.add(nameId);
  }

  return ids.size;
}
