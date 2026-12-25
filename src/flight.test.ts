import { test } from "vite-plus/test";
import assert from "node:assert/strict";
import { createFlight, BODY, SPACING } from "./flight";

test("flapping resets vertical speed and gravity is frame-rate independent", () => {
  for (const hz of [30, 60, 120]) {
    const f = createFlight();
    f.flap();
    for (let i = 0; i < hz / 2; i++) f.step(1 / hz);
    assert.ok(Math.abs(f.state.y - 0.5) < 1e-8);
    f.flap();
    assert.equal(f.state.velocity, 5.5);
  }
});

test("center and edge passes both score one point, misses end the run", () => {
  for (const [offset, result] of [
    [0, "pass"],
    [-2.05 + BODY + 0.01, "pass"],
    [2.05 - BODY - 0.01, "pass"],
    [2.05 - BODY + 0.01, "miss"],
  ] as const) {
    const f = createFlight();
    f.state.distance = 10.99;
    f.state.y = offset;
    assert.equal(f.step(1 / 120), result);
    assert.equal(f.state.score, Number(result !== "miss"));
    assert.equal(f.state.over, result === "miss");
    assert.equal(f.state.rings.length, 6);
    assert.equal(f.state.rings[0].z, 11 + f.state.score * SPACING);
  }
});

test("both flight limits end the game and freeze the state", () => {
  for (const dir of [-1, 1]) {
    const f = createFlight();
    for (let i = 0; i < 240; i++) {
      if (dir > 0) f.flap();
      f.step(1 / 120);
    }
    assert.ok(f.state.over);
    const snapshot = structuredClone(f.state);
    f.flap();
    f.step(1 / 120);
    assert.deepEqual(f.state, snapshot);
  }
});

test("a tap-only pilot can clear a changing course at full speed", () => {
  let seed = 32;
  const f = createFlight(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
  const s = f.state;
  for (let i = 0; i < 120 * 60 && !s.over && s.score < 40; i++) {
    const target = s.rings[0].y;
    if (i % 6 === 0 && s.y < target - 0.5 && s.velocity < 2) f.flap();
    f.step(1 / 120);
  }
  assert.equal(s.score, 40);
});
