import assert from "node:assert/strict";
import { test } from "node:test";
import { limitedGraphics, nextDriftFrame, scenePixels } from "./renderBudget.ts";

test("small devices get a lower pixel budget without assuming missing hardware hints", () => {
  assert.equal(limitedGraphics({}), false);
  assert.equal(limitedGraphics({ hardwareConcurrency: 8, deviceMemory: 4 }), true);
  assert.equal(limitedGraphics({ hardwareConcurrency: 4 }), true);
  assert.equal(limitedGraphics({ hardwareConcurrency: 8, deviceMemory: 8 }), false);
  for (const mobile of [false, true]) {
    assert.ok(scenePixels(mobile, true) < scenePixels(mobile, false));
  }
  assert.ok(scenePixels(true, false) < scenePixels(false, false));
});

test("slow scenery draws 30 times a second without accumulating refresh-rate drift", () => {
  for (const hz of [60, 90, 120, 144]) {
    let deadline = 0;
    let draws = 0;
    for (let frame = 0; frame < hz * 10; frame++) {
      const now = frame * 1000 / hz;
      if (now < deadline - 1) continue;
      deadline = nextDriftFrame(now, deadline);
      draws++;
    }
    assert.equal(draws, 300);
  }
  assert.equal(nextDriftFrame(5_000, 350), 5_000 + 1000 / 30);
});
