import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { test } from "vite-plus/test";

test("ships the WebGL entry point, stylesheet, and Japanese social preview", () => {
  const html = readFileSync("dist/index.html", "utf8");
  assert.match(html, /<canvas\b/);
  assert.match(html, /property="og:locale" content="ja_JP"/);
  assert.match(html, /property="og:image" content="https:\/\/flappy3d\.syum\.ai\/og\.png"/);
  const script = html.match(/src="\/(assets\/[^"]+\.js)"/);
  const style = html.match(/href="\/(assets\/[^"]+\.css)"/);
  assert.ok(script && style);
  for (const file of [script[1], style[1], "logo.svg", "icon.png", "favicon.ico", "og.png"]) {
    assert.ok(statSync(`dist/${file}`).size > 0, file);
  }
});
