import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SessionEngine,
  elapsed,
} from "../src/features/typing-engine/session.ts";
const normal = { strict: false, skip: false, back: true };
test("timestamp timing survives late frames and clamps at expiry", () => {
  assert.equal(elapsed(null, 100, 15), 0);
  assert.equal(elapsed(100, 1334, 15), 1.234);
  assert.equal(elapsed(100, 30000, 15), 15);
});
test("correcting a typo restores accuracy but raw speed retains the attempt", () => {
  const s = new SessionEngine(["जल", "है"], true);
  s.edit("जक", 1, normal);
  assert.equal(s.stats(2).errors, 1);
  s.edit("ज", 2, normal);
  s.edit("जल ", 3, normal);
  assert.equal(s.stats(6).netWpm, 6);
  assert.equal(s.stats(6).rawWpm, 8);
  assert.equal(s.stats(6).accuracy, "100%");
  assert(s.edit("जल है", 7, normal).finished);
  assert.equal(s.stats(7).wordsCompleted, 2);
  assert.equal(s.stats(0).netWpm, 0);
});
test("rewind changes only affected words and reverses their totals", () => {
  const s = new SessionEngine(["जल", "घर", "दिन"], true);
  s.edit("जल गर ", 1, normal);
  assert.equal(s.stats(2).errors, 1);
  assert.match(s.edit("जल ग", 2, { ...normal, back: false }).message, /locked/);
  assert.equal(s.value, "जल गर ");
  assert.equal(s.edit("जल घर ", 3, normal).first, 1);
  assert.equal(s.stats(3).errors, 0);
  s.edit("ज", 4, normal);
  assert.equal(s.good, 0);
  assert.equal(s.offset, 0);
});
test("strict, skip, incomplete suffix and last-word submission", () => {
  const s = new SessionEngine(["जल", "घर"], true);
  assert.equal(s.stats(1).accuracy, "—");
  assert(s.edit("जक ", 1, { ...normal, strict: true }).message);
  assert(s.edit("ज ", 2, normal).message);
  assert(!s.edit(" ", 3, { ...normal, skip: true }).finished);
  assert.equal(s.stats(4).errors, 2);
  assert(s.edit(" घ ", 5, { ...normal, skip: true }).finished);
  assert.equal(s.stats(6, true).errors, 3);
});
test("timed material extends and partial guided clusters do not count as errors", () => {
  const s = new SessionEngine(["कि", "जल"], false);
  assert(!s.edit("कि ", 1, normal).finished);
  assert(s.words.length > 2);
  s.edit("कि ि", 6, normal);
  assert.equal(s.stats(10, false, 0).errors, 0);
  assert.equal(s.stats(10).errors, 1);
});
