import test from "node:test";
import assert from "node:assert/strict";
import { playerHeight, renderScale, ringHeight, ringPose } from "./world.js";
import { BODY, SPACING } from "./flight.js";

test("a cleared hoop keeps approaching at course speed while fading", () => {
  const target = { z: 11, y: 1 };
  const pose = (delta) => ringPose(target, { distance: target.z + delta, y: 0.5 });
  const crossing = pose(0);
  assert.equal(crossing.opacity, 1);
  for (const speed of [8, 14]) {
    const step = speed / 60;
    const before = pose(-step);
    const after = pose(step);
    assert.ok(Math.abs(before.depth - crossing.depth - step) < 1e-10);
    assert.ok(Math.abs(crossing.depth - after.depth - step) < 1e-10);
    assert.equal(after.y, crossing.y);
    assert.ok(after.opacity < 1 && after.opacity > 0.5);
  }
  assert.equal(pose(1.5).opacity, 0.5);
  assert.equal(pose(3).opacity, 0);
  assert.equal(pose(4).opacity, 0);
});

test("the visible gap at the scoring plane matches the hitbox at every altitude", () => {
  for (const radius of [2.05, 1.35]) {
    for (const target of [-1.9, 0, 1.9]) {
      for (const delta of [-radius + BODY, 0, radius - BODY]) {
        const y = target + delta;
        const gap = playerHeight(y) - ringHeight(target, y, 0);
        assert.ok(Math.abs(gap - delta) < 1e-10);
      }
    }
  }
});

test("flaps cannot move distant rings", () => {
  for (const remaining of [SPACING, SPACING * 2, SPACING * 3]) {
    assert.equal(ringHeight(1, -2, remaining), ringHeight(1, 2, remaining));
  }
});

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
