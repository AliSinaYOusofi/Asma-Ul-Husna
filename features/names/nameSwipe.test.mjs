import assert from "node:assert/strict";
import { test } from "node:test";
import { measureSwipe } from "./nameSwipe.ts";

test("small drags follow the finger without committing a navigation", () => {
  assert.equal(measureSwipe(4, 0, true, true).offset, 0);
  const left = measureSwipe(-35, 3, true, true);
  const right = measureSwipe(35, 3, true, true);
  assert.equal(left.destination, null);
  assert.ok(left.offset < 0);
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
  assert.ok(Math.abs(measureSwipe(500, 0, true, true).offset) <= 24);
});
