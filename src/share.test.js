import assert from "node:assert/strict";
import test from "node:test";
import { shareUrl } from "./share.js";

test("share the current run using the original Flappy syumai X intent", () => {
  for (const score of [0, 42, 1]) {
    const intent = new URL(shareUrl(score));
    assert.equal(intent.origin + intent.pathname, "https://twitter.com/intent/tweet");
    assert.deepEqual(Object.fromEntries(intent.searchParams), {
      text: `Flappy syumai 3Dで${score}点を獲得しました！ #flappysyumai3d`,
      url: "https://flappy3d.syum.ai/",
    });
  }
});
