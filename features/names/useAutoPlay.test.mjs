import assert from "node:assert/strict";
import { test } from "node:test";
import { autoPlayPaces, defaultAutoPlaySettings, getAutoPlayReadingMs, getCustomAutoPlayReadingMs } from "./autoPlaySettings.ts";
import { createReadingClock } from "./useAutoPlay.ts";

const autoPlayReadingMs = getAutoPlayReadingMs(defaultAutoPlaySettings);

function setup(canRun, readingMs = autoPlayReadingMs) {
  let now = 0;
  let pending;
  let elapsed = 0;
  const clock = createReadingClock(readingMs, () => elapsed++, {
    now: () => now,
    schedule(callback, delay) {
      pending = { callback, deadline: now + delay };
      return () => { pending = undefined; };
    },
  }, canRun);

  return {
    ...clock,
    elapsed: () => elapsed,
    nextDelay: () => pending?.deadline - now,
    tick(ms) {
      now += ms;
      if (pending && now >= pending.deadline) {
        const { callback } = pending;
        pending = undefined;
        callback();
      }
    },
  };
}

test("a reading interval starts on resume and elapses only once", () => {
  const clock = setup();
  clock.tick(20_000);
  clock.resume();
  clock.tick(autoPlayReadingMs - 1);
  assert.equal(clock.elapsed(), 0);
  clock.tick(1);
  clock.resume();
  clock.tick(autoPlayReadingMs);
  assert.equal(clock.elapsed(), 1);
});

test("arch timing follows the actual reading clock across pauses and completion", () => {
  const clock = setup(undefined, 2_500);
  clock.resume();
  clock.tick(750);
  assert.deepEqual(clock.timing(), { durationMs: 2_500, remainingMs: 1_750, running: true });
  clock.pause();
  clock.tick(15_000);
  assert.deepEqual(clock.timing(), { durationMs: 2_500, remainingMs: 1_750, running: false });
  clock.resume();
  clock.tick(1_749);
  assert.equal(clock.timing().remainingMs, 1);
  clock.tick(1);
  assert.deepEqual(clock.timing(), { durationMs: 2_500, remainingMs: 0, running: false });
});

test("custom pace converts seconds, minutes, and hours to reading time", () => {
  assert.equal(getAutoPlayReadingMs(defaultAutoPlaySettings), 6_000);
  for (const [amount, unit, expected] of [[2.5, "seconds", 2_500], [2, "minutes", 120_000], [1.5, "hours", 5_400_000]]) {
    const customPace = { amount, unit };
    assert.equal(getAutoPlayReadingMs({ ...defaultAutoPlaySettings, pace: "custom", customPace }), expected);
    const clock = setup(undefined, expected);
    clock.resume();
    clock.tick(expected - 1);
    assert.equal(clock.elapsed(), 0);
    clock.tick(1);
    assert.equal(clock.elapsed(), 1);
  }
});

test("nonpositive, unrepresentable, and nonfinite custom durations are invalid", () => {
  for (const amount of [0, -1, 0.0001, Infinity, NaN, Number.MAX_SAFE_INTEGER]) {
    assert.equal(getCustomAutoPlayReadingMs({ amount, unit: "seconds" }), null);
  }
});

test("a custom pace longer than the browser timeout limit is scheduled in chunks", () => {
  const clock = setup(undefined, getCustomAutoPlayReadingMs({ amount: 600, unit: "hours" }));
  clock.resume();
  assert.equal(clock.nextDelay(), 2_147_483_647);
  clock.tick(clock.nextDelay());
  assert.equal(clock.elapsed(), 0);
  assert.equal(clock.nextDelay(), 12_516_353);
  clock.tick(clock.nextDelay());
  assert.equal(clock.elapsed(), 1);
});

test("the selected pace is kept through a pause", () => {
  const clock = setup(undefined, autoPlayPaces.relaxed.readingMs);
  clock.resume();
  clock.tick(3_000);
  clock.pause();
  clock.tick(20_000);
  clock.resume();
  clock.tick(5_999);
  assert.equal(clock.elapsed(), 0);
  clock.tick(1);
  assert.equal(clock.elapsed(), 1);
});

test("overlapping manual and visibility pauses preserve remaining reading time", () => {
  let hidden = false;
  let manuallyPaused = false;
  const clock = setup(() => !hidden && !manuallyPaused);
  clock.resume();
  clock.tick(2_000);
  manuallyPaused = true;
  clock.pause();
  hidden = true;
  clock.pause();
  clock.tick(10_000);
  hidden = false;
  clock.resume();
  clock.tick(10_000);
  assert.equal(clock.elapsed(), 0);
  manuallyPaused = false;
  clock.resume();
  clock.tick(autoPlayReadingMs - 2_001);
  assert.equal(clock.elapsed(), 0);
  clock.tick(1);
  assert.equal(clock.elapsed(), 1);
});

test("a timer that fires while hidden waits until visibility returns", () => {
  let visible = true;
  const clock = setup(() => visible);
  clock.resume();
  visible = false;
  clock.tick(autoPlayReadingMs);
  assert.equal(clock.elapsed(), 0);
  visible = true;
  clock.resume();
  clock.tick(0);
  assert.equal(clock.elapsed(), 1);
});

test("cancelling the pending timer stops a discarded reading interval", () => {
  const clock = setup();
  clock.resume();
  clock.pause();
  clock.tick(autoPlayReadingMs * 2);
  assert.equal(clock.elapsed(), 0);
});
