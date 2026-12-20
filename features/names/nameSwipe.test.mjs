import assert from "node:assert/strict";
import { test } from "node:test";
import { measureSwipe, settleDuration } from "./nameSwipe.ts";

test("small drags follow the finger without committing a navigation", () => {
  assert.equal(measureSwipe(4, 0, true, true).offset, 0);
  const left = measureSwipe(-35, 3, true, true);
  const right = measureSwipe(35, 3, true, true);
  assert.equal(left.destination, null);
  assert.equal(left.offset, -35);
  assert.equal(right.offset, -left.offset);
});

test("only decisive horizontal movement changes the Name", () => {
  assert.equal(measureSwipe(-50, 12, true, true).destination, "next");
  assert.equal(measureSwipe(50, 12, true, true).destination, "previous");
  assert.equal(measureSwipe(49, 0, true, true).destination, null);
  assert.equal(measureSwipe(60, 50, true, true).destination, null);
  assert.deepEqual(measureSwipe(-50, 70, true, true), { vertical: true, offset: 0, destination: null });
});

test("the first and last Name resist outward swipes and never wrap", () => {
  for (const edge of [measureSwipe(150, 0, false, true), measureSwipe(-150, 0, true, false)]) {
    assert.equal(edge.destination, null);
    assert.ok(Math.abs(edge.offset) <= 7);
  }
});

test("horizontal drags track the full distance and can reverse through the origin", () => {
  for (const dx of [-240, -155, -4, 0, 3, 65]) {
    const drag = measureSwipe(dx, 28, true, true, true);
    assert.equal(drag.offset, dx);
    assert.equal(drag.vertical, false);
  }
  assert.equal(measureSwipe(-4, 28, true, true, true).destination, null);
  assert.equal(measureSwipe(65, 28, true, true, true).destination, "previous");
});

test("grabbing a moving slide uses its visible position for reversal and release", () => {
  const grab = (dx) => measureSwipe(dx, 0, true, true, true, -180);
  assert.equal(grab(20).offset, -160);
  assert.equal(grab(20).destination, "next");
  assert.equal(grab(155).destination, null);
  assert.equal(grab(235).destination, "previous");
  assert.equal(measureSwipe(30, 0, false, true, true, -100).offset, -70);
  assert.equal(measureSwipe(-20, 0, true, false, true, 100).offset, 80);
  assert.equal(measureSwipe(2, 25, true, true, false, -100).vertical, true);
});

test("settling adapts to remaining distance and velocity in the travel direction", () => {
  const slow = settleDuration(-300, 375, 0);
  assert.ok(settleDuration(-55, 375, 0) < slow);
  assert.ok(settleDuration(-300, 375, -3) < slow);
  assert.equal(settleDuration(-300, 375, 3), slow);
  assert.equal(settleDuration(10, 375, 4), 120);
});
