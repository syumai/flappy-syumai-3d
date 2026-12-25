import { test } from "vite-plus/test";
import assert from "node:assert/strict";
import { drawMilestone, milestone } from "./milestones";

test("every tenth ring celebrates, with extra fireworks every hundredth", () => {
  for (const score of [0, 1, 9, 11, 99, 101]) assert.equal(milestone(score), null);
  for (const score of [10, 20, 90, 110]) assert.equal(milestone(score), "stars");
  for (const score of [100, 200]) assert.equal(milestone(score), "fireworks");
});

test("stars and fireworks leave the flight path clear and then disappear", () => {
  for (const aspect of [390 / 844, 16 / 9]) {
    for (const score of [10, 100]) {
      const models = new Set();
      function draw(model: string, x: number, y: number, depth: number, size: number) {
        assert.ok(x > 0 && x < 1 && Math.abs(x - 0.5) > 0.15);
        assert.ok(y > 0 && y < 1 && depth > 0 && size > 0);
        models.add(model);
      }
      const effect = milestone(score);
      assert.ok(effect);
      const render = (time: number) => drawMilestone(draw, "star", ["spark"], aspect, time, effect);
      for (let frame = 0; frame <= 100; frame++) render(frame / 60);
      assert.deepEqual(models, new Set(score === 100 ? ["star", "spark"] : ["star"]));
      models.clear();
      render(1.7);
      assert.equal(models.size, 0);
    }
  }
});
