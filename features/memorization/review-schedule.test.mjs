import assert from "node:assert/strict";
import { test } from "node:test";
import { buildReviewSchedule, countReviewedToday, readyToReview } from "./review-schedule.ts";

const day = 24 * 60 * 60_000;
const minute = 60_000;
const midnight = new Date(2026, 11, 14).getTime();

test("successful recalls space reviews further apart and cap the delay at 30 days", () => {
  const history = [];
  const intervals = [1, 3, 7, 14, 30, 30];
  let reviewedAt = midnight;

  for (const interval of intervals) {
    history.push({ nameId: 1, reviewedAt, recalled: true });
    const next = buildReviewSchedule(history).get(1);
    const expected = new Date(reviewedAt);
    expected.setDate(expected.getDate() + interval);
    assert.equal(next.dueAt, expected.getTime());
    reviewedAt = next.dueAt;
  }
});

test("a missed recall resets the streak and schedules practice again in ten minutes", () => {
  const previous = { nameId: 1, reviewedAt: midnight, recalled: true };
  const missed = { nameId: 1, reviewedAt: midnight + day, recalled: false };
  const schedule = buildReviewSchedule([missed, previous]);

  const retry = missed.reviewedAt + 10 * minute;
  assert.deepEqual(schedule.get(1), { firstReviewedAt: midnight, streak: 0, dueAt: retry });
  assert.deepEqual(readyToReview([1], schedule, retry - 1), []);
  assert.deepEqual(readyToReview([1], schedule, retry), [1]);
  assert.deepEqual(buildReviewSchedule([
    previous, missed, { nameId: 1, reviewedAt: retry, recalled: true },
  ]).get(1), { firstReviewedAt: midnight, streak: 1, dueAt: midnight + 2 * day });
});

test("new Names are capped across sessions, while due reviews always come first", () => {
  const ids = [1, 2, 3, 4, 5, 6, 7];
  assert.deepEqual(readyToReview(ids, new Map(), midnight), [1, 2, 3, 4, 5]);
  const schedule = buildReviewSchedule([
    { nameId: 7, reviewedAt: midnight - minute, recalled: true },
    { nameId: 1, reviewedAt: midnight, recalled: true },
    { nameId: 2, reviewedAt: midnight, recalled: false },
  ]);
  assert.deepEqual(readyToReview(ids, schedule, midnight, 3), [7, 3]);
  assert.deepEqual(readyToReview(ids, schedule, midnight + 10 * minute, 2), [7, 2]);
  assert.deepEqual(readyToReview(ids, schedule, midnight + day, 2), [7, 2, 1, 3, 4]);
});

test("overdue Names come before new ones, and scheduled future Names stay out", () => {
  const schedule = buildReviewSchedule([
    { nameId: 2, reviewedAt: 0, recalled: false },
    { nameId: 3, reviewedAt: 0, recalled: true },
    { nameId: 4, reviewedAt: 2 * day, recalled: true },
  ]);

  assert.deepEqual(readyToReview([1, 3, 4, 2, 5], schedule, 2 * day), [2, 3, 1, 5]);
});

test("the daily goal counts distinct Names within the device's current local day", () => {
  const start = new Date(2026, 11, 14).getTime();
  const now = start + 8 * 60 * minute;
  assert.equal(countReviewedToday([
    { nameId: 1, reviewedAt: start - 1, recalled: true },
    { nameId: 2, reviewedAt: start, recalled: true },
    { nameId: 2, reviewedAt: start + minute, recalled: false, mode: "name" },
    { nameId: 3, reviewedAt: now, recalled: false },
    { nameId: 4, reviewedAt: now + minute, recalled: true },
  ], now), 2);
});

test("recall modes have independent streaks and older reviews count toward meaning", () => {
  const oldReview = { nameId: 1, reviewedAt: midnight, recalled: true };
  assert.deepEqual(readyToReview([1], buildReviewSchedule([oldReview], "name"), midnight), [1]);

  const history = [
    oldReview,
    { nameId: 1, reviewedAt: midnight + minute, recalled: false, mode: "name" },
    { nameId: 1, reviewedAt: midnight + day, recalled: true, mode: "meaning" },
  ];

  assert.deepEqual(buildReviewSchedule(history, "meaning").get(1),
    { firstReviewedAt: midnight, streak: 2, dueAt: midnight + 4 * day });
  assert.deepEqual(buildReviewSchedule(history, "name").get(1),
    { firstReviewedAt: midnight + minute, streak: 0, dueAt: midnight + 11 * minute });
});
