import test from "node:test";
import assert from "node:assert/strict";
import { courseHeight, renderScale, ringPose, sceneryPose } from "./world.js";
import { BODY, SPACING } from "./flight.js";
import { courseCamera, playerDepth, views } from "./camera.js";

test("every camera lines up the hoop and player at the same scoring plane", () => {
  const target = { z: 13, y: 1.2, radius: 1.65 };
  for (const aspect of [390 / 844, 1, 16 / 9, 844 / 390]) {
    const focal = Math.min(0.98, 0.56 + 0.44 * aspect);
    for (const view of views) {
      const camera = courseCamera(view, aspect, focal);
      const crossing = ringPose(target, target.z, camera);
      assert.equal(crossing.x, camera.x);
      assert.equal(crossing.depth, playerDepth);
      assert.equal(crossing.y, courseHeight(target.y));
      assert.equal(crossing.opacity, 1);
      const next = ringPose(target, target.z - SPACING, camera);
      const x = 0.5 + (next.x * focal) / (aspect * next.depth);
      assert.ok(x >= 0.5 && x < 0.95);
      if (view === "front") assert.equal(next.x, crossing.x);
      else assert.ok(next.x > crossing.x);
      if (view === "side") assert.equal(next.depth, crossing.depth);
      else assert.ok(next.depth > crossing.depth);
    }
  }
});

test("nearby scenery grows and moves outwards faster than distant scenery", () => {
  const far = sceneryPose(0, 32);
  const mid = sceneryPose(8, 32);
  const near = sceneryPose(16, 32);
  assert.ok(far.size < mid.size && mid.size < near.size);
  assert.ok(near.zoom - mid.zoom > mid.zoom - far.zoom);
});

test("passing scenery reappears gradually in the distance", () => {
  const edge = sceneryPose(11, 15);
  const horizon = sceneryPose(11.01, 15);
  assert.equal(edge.depth, 4);
  assert.ok(horizon.depth > 43 && horizon.size < 0.001);
  assert.deepEqual(sceneryPose(40, 15), sceneryPose(0, 15));
});

test("a cleared hoop keeps approaching at course speed while fading", () => {
  const target = { z: 11, y: 1, radius: 2.05 };
  const pose = (delta) => ringPose(target, target.z + delta);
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
    for (const y of [-1.9, 0, 1.9]) {
      const ring = ringPose({ y, z: 11, radius }, 11);
      for (const side of [-1, 1]) {
        const limit = y + side * (radius - BODY);
        const gap = (altitude) => Math.abs(courseHeight(altitude) - ring.y) + BODY - ring.radius;
        assert.ok(Math.abs(gap(limit)) < 1e-10);
        assert.ok(gap(limit - side * 0.01) < 0);
        assert.ok(gap(limit + side * 0.01) > 0);
      }
    }
  }
});

test("approaching and fading rings stay at their course altitude", () => {
  const target = { y: -1.4, radius: 1.35, z: 40 };
  for (const remaining of [SPACING * 2, SPACING, 4, 0.01, 0, -1.5]) {
    const pose = ringPose(target, target.z - remaining);
    assert.equal(pose.y, courseHeight(target.y));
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
