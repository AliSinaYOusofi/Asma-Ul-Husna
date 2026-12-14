import assert from "node:assert/strict";
import { test } from "node:test";
import { buildReviewSchedule, countReviewedToday, readyToReview } from "./review-schedule.ts";

const day = 24 * 60 * 60_000;
const minute = 60_000;

test("successful recalls space reviews further apart and cap the delay at 30 days", () => {
  const history = [];
  const intervals = [1, 3, 7, 14, 30, 30];
  let reviewedAt = 0;

  for (const interval of intervals) {
    history.push({ nameId: 1, reviewedAt, recalled: true });
    const next = buildReviewSchedule(history).get(1);
    assert.equal(next.dueAt, reviewedAt + interval * day);
    reviewedAt = next.dueAt;
  }
});

test("a missed recall resets the streak and schedules practice again in ten minutes", () => {
  const previous = { nameId: 1, reviewedAt: 0, recalled: true };
  const missed = { nameId: 1, reviewedAt: day, recalled: false };
  const schedule = buildReviewSchedule([missed, previous]);

  assert.deepEqual(schedule.get(1), { streak: 0, dueAt: day + 10 * minute });
  assert.deepEqual(readyToReview([1], schedule, day + 10 * minute - 1), []);
  assert.deepEqual(readyToReview([1], schedule, day + 10 * minute), [1]);
  assert.deepEqual(buildReviewSchedule([
    previous, missed, { nameId: 1, reviewedAt: day + 10 * minute, recalled: true },
  ]).get(1), { streak: 1, dueAt: 2 * day + 10 * minute });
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
  const oldReview = { nameId: 1, reviewedAt: 0, recalled: true };
  assert.deepEqual(readyToReview([1], buildReviewSchedule([oldReview], "name"), 0), [1]);

  const history = [
    oldReview,
    { nameId: 1, reviewedAt: minute, recalled: false, mode: "name" },
    { nameId: 1, reviewedAt: day, recalled: true, mode: "meaning" },
  ];

  assert.deepEqual(buildReviewSchedule(history, "meaning").get(1), { streak: 2, dueAt: 4 * day });
  assert.deepEqual(buildReviewSchedule(history, "name").get(1), { streak: 0, dueAt: 11 * minute });
});
