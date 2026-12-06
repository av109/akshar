import { test } from "node:test";
import assert from "node:assert/strict";
import {
  decode,
  enc,
  nextKey,
} from "../src/features/typing-engine/inscript.ts";
test("InScript vowels, conjuncts, Shift and hints", () => {
  assert.equal(decode("pn kf & >"), "जल कि क्ष ।");
  assert.equal(nextKey("कि", "क"), "f");
  for (const word of ["हिन्दी", "प्रकाश", "क्षेत्र", "ज्ञान", "श्रद्धा", "किताब"])
    assert.equal(decode(enc(word)), word);
});
