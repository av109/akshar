import { test } from "node:test";
import assert from "node:assert/strict";
import { score, consistency } from "../src/features/typing-engine/scoring.ts";
test("Hindi marks, conjuncts, normalization and corrections", () => {
  assert.equal(score("प्राकृतिक", "प्राकृतिक").bad, 0);
  assert.equal(score("कि", "क").bad, 0);
  assert.equal(score("कि", "क", true).bad, 1);
  assert.equal(score("जल", "जक").bad, 1);
  assert.equal(score("जल", "जल").bad, 0);
  assert.equal(score("क़", "क़").bad, 0);
});
test("consistency only counts complete intervals", () => {
  assert.equal(consistency(9, []), "—");
  assert.equal(
    consistency(12, [
      [1, 4],
      [6, 4],
      [11, 40],
    ]),
    "100%",
  );
  assert.equal(consistency(10, [[1, 4]]), "0%");
});
test("empty speed samples have no consistency", () =>
  assert.equal(consistency(10, []), "—"));
