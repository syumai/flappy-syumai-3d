import assert from "node:assert/strict";
import { test } from "vite-plus/test";
import { selectLocale } from "./locale";

test("Auto uses the first supported browser language, falling back to English", () => {
  assert.equal(selectLocale(["fr", "JA-jp", "en"]), "ja");
  assert.equal(selectLocale(["en-GB", "ja-JP"]), "en");
  assert.equal(selectLocale(["de"]), "en");
  assert.equal(selectLocale([]), "en");
});
