import type { NameId } from "../../data/names/catalog";
import type { Review } from "../../stores/progress";

const minute = 60_000;
const intervals = [1, 3, 7, 14, 30] as const;
export type RecallMode = "meaning" | "name";

type ScheduledReview = Readonly<{
  firstReviewedAt: number;
  streak: number;
  dueAt: number;
}>;

export function localMidnight(time: number, daysAhead = 0) {
  const midnight = new Date(time).setHours(24 * daysAhead, 0, 0, 0);
  return Number.isNaN(midnight) ? 8.64e15 : midnight;
}

export function buildReviewSchedule(
  history: readonly Review[],
  mode: RecallMode = "meaning",
): ReadonlyMap<NameId, ScheduledReview> {
  const schedule = new Map<NameId, ScheduledReview>();
  const chronological = history.filter((review) => (review.mode ?? "meaning") === mode)
    .sort((a, b) => a.reviewedAt - b.reviewedAt);

  for (const { nameId, reviewedAt, recalled } of chronological) {
    const previous = schedule.get(nameId);
    const streak = recalled ? Math.min((previous?.streak ?? 0) + 1, intervals.length) : 0;
    const dueAt = streak > 0 ? localMidnight(reviewedAt, intervals[streak - 1]) : Math.min(reviewedAt + 10 * minute, 8.64e15);

    schedule.set(nameId, { firstReviewedAt: previous?.firstReviewedAt ?? reviewedAt, streak, dueAt });
  }

  return schedule;
}

export function readyToReview(
  ids: readonly NameId[],
  schedule: ReadonlyMap<NameId, ScheduledReview>,
  now: number,
  dailyGoal: number | null = null,
): NameId[] {
  const start = localMidnight(now);
  let remaining = dailyGoal ?? 5;
  for (const { firstReviewedAt } of schedule.values()) {
    if (firstReviewedAt >= start && firstReviewedAt <= now) remaining--;
  }
  const due = ids.filter((id) => (schedule.get(id)?.dueAt ?? Infinity) <= now);
  due.sort((a, b) => (schedule.get(a)?.dueAt ?? 0) - (schedule.get(b)?.dueAt ?? 0));
  const unseen = ids.filter((id) => !schedule.has(id)).slice(0, Math.max(0, remaining));
  return [...due, ...unseen];
}

export function countReviewedToday(history: readonly Review[], now: number): number {
  const startOfDay = localMidnight(now);
  const ids = new Set<NameId>();

  for (const { nameId, reviewedAt } of history) {
    if (reviewedAt >= startOfDay && reviewedAt <= now) ids.add(nameId);
  }

  return ids.size;
}
