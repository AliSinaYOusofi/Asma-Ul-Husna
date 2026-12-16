import assert from "node:assert/strict";
import { test } from "node:test";
import { scenePlaybackRate } from "./sceneTransition.ts";

test("returning to either scene reverses or resumes the current dissolve", () => {
  for (const progress of [0, 0.1, 0.5, 0.9, 1]) {
    assert.equal(scenePlaybackRate("sky", "ocean", "sky", progress), -1);
    assert.equal(scenePlaybackRate("sky", "ocean", "ocean", progress), 1);
  }
});

test("a third choice settles toward the nearer scene within a tenth of the duration", () => {
  for (const progress of [0, 0.1, 0.49, 0.5, 0.9, 1]) {
    const rate = scenePlaybackRate("valley", "desert", "ocean", progress);
    assert.equal(Math.sign(rate), progress < 0.5 ? -1 : 1);
    const remaining = rate > 0 ? 1 - progress : progress;
    assert.ok(remaining / Math.abs(rate) <= 0.1);
  }
});
