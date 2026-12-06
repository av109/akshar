import { test } from "node:test";
import assert from "node:assert/strict";
import { paintWord, type WordBoxLike } from "../src/components/passage.ts";
import { partialProgress } from "../src/features/typing-engine/gail.ts";

test("guided कि lights up on the first key, clears on deletion and preserves error feedback", () => {
  const unitEl = { className: "" };
  const box: WordBoxLike = {
    element: { classList: { toggle() {} } },
    parts: [{ element: unitEl, start: 0, end: 2 }],
    extra: { textContent: "" },
  };
  paintWord(box, "कि", "ि", false, partialProgress("कि", "f", "ि"));
  assert.equal(unitEl.className, "unit partial");
  paintWord(box, "कि", "", false, null);
  assert.equal(unitEl.className.trim(), "unit");
  paintWord(box, "कि", "ग", false, null);
  assert.equal(unitEl.className, "unit err");
  paintWord(box, "कि", "कि", false, null);
  assert.equal(unitEl.className, "unit ok");
});
