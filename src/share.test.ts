import assert from "node:assert/strict";
import { test } from "vite-plus/test";
import { shareUrl } from "./share";

test("share the current run using the original Flappy syumai X intent", () => {
  for (const score of [0, 42, 1]) {
    const intent = new URL(shareUrl(score, "ja"));
    assert.equal(intent.origin + intent.pathname, "https://twitter.com/intent/tweet");
    assert.deepEqual(Object.fromEntries(intent.searchParams), {
      text: `Flappy syumai 3Dで${score}点を獲得しました！ #flappysyumai3d`,
      url: "https://flappy3d.syum.ai/",
    });
  }
});

test("English shares use the right plural and the 3D hashtag", () => {
  for (const score of [0, 1, 2]) {
    const intent = new URL(shareUrl(score, "en"));
    assert.equal(
      intent.searchParams.get("text"),
      `I scored ${score} ${score === 1 ? "point" : "points"} in Flappy syumai 3D! #flappysyumai3d`,
    );
  }
});
