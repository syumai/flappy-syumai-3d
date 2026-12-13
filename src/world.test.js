import test from "node:test";
import assert from "node:assert/strict";
import { renderScale } from "./world.js";

test("phone rendering uses up to 3x in both orientations", () => {
  for (const [w, h] of [
    [393, 852],
    [852, 393],
  ]) {
    assert.equal(renderScale(w, h, 2), 2);
    assert.equal(renderScale(w, h, 2.75), 2.75);
    assert.equal(renderScale(w, h, 3), 3);
    assert.equal(renderScale(w, h, 4), 3);
  }
});

test("large phones cap pixel count and desktop resolution stays unchanged", () => {
  const scale = renderScale(430, 932, 3);
  assert.ok(scale > 2.8 && scale < 3);
  assert.equal(scale, renderScale(932, 430, 3));
  assert.equal(renderScale(1024, 600, 3), 2);
  assert.equal(renderScale(1920, 1080, 2), Math.sqrt(2_600_000 / (1920 * 1080)));
});
