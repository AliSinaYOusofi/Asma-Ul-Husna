import { test } from "node:test";
import assert from "node:assert/strict";
import { fillAmbience } from "./ambience.ts";

for (const sound of ["rain", "wind", "water"]) {
  test(`${sound} is audible and has headroom at the loop boundary`, () => {
    let seed = 103;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    const samples = new Float32Array(11 * 24000);
    fillAmbience(samples, 24000, sound, random);
    let energy = 0;
    let peak = 0;
    let maxStep = 0;
    for (const [i, value] of samples.entries()) {
      energy += value ** 2;
      peak = Math.max(peak, Math.abs(value));
      if (i) maxStep = Math.max(maxStep, Math.abs(value - samples[i - 1]));
    }
    const rms = Math.sqrt(energy / samples.length);
    assert.ok(rms > 0.04 && rms < 0.18);
    assert.ok(peak < 1);
    assert.ok(Math.abs(samples[0] - samples.at(-1)) < maxStep);
  });
}
