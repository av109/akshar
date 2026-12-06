import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { validated, migrate, save } from "../src/lib/storage/index.ts";
import { VERSION } from "../src/lib/storage/version.ts";
import { parsePreferences } from "../src/lib/storage/preferences.ts";

const legacy = {
  date: "6/12/2026",
  w: "9",
  a: "96%",
  t: 60,
  j: 10,
  e: [["जल", "जल", "जक"]],
};

test("accept v1/legacy scores, upgrade to v2, and reject broken data", () => {
  const rows = validated([
    legacy,
    { ...legacy, version: 1 },
    null,
    { ...legacy, t: -1 },
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].version, VERSION);
  assert.equal(rows[0].netWpm, 9);
  assert.equal(rows[1].version, VERSION);
});

test("migration is repeatable and new charts persist", async () => {
  await migrate(validated([legacy]));
  assert.equal((await migrate(validated([legacy]))).length, 1);
  const series = [{ seconds: 2, netWpm: 8, rawWpm: 11 }];
  await save({
    version: VERSION,
    id: "new",
    created: Date.now(),
    date: "6/12/2026",
    netWpm: 9,
    accuracy: "96%",
    seconds: 60,
    wordsCompleted: 10,
    mistakes: [["जल", "जल", "जक"]],
    series,
  });
  const result = await migrate([]);
  assert.equal(result.length, 2);
  assert.deepEqual(result[0].series, series);
  assert.equal(result[1].netWpm, 9);
});

test("upgrade unversioned and v1 records in place and retain unknown future versions", async () => {
  const { database } = await import("../src/lib/storage/index.ts");
  const db = await database();
  await db.put("sessions", { ...legacy, id: "before" });
  await db.put("sessions", { ...legacy, version: 1, id: "v1-rec" });
  await db.put("sessions", { ...legacy, id: "future", version: 99 });
  const notices: string[] = [];
  const rows = await migrate([], (text) => notices.push(text));
  assert.equal((await db.get("sessions", "before")).version, VERSION);
  assert.equal((await db.get("sessions", "v1-rec")).version, VERSION);
  assert.equal((await db.get("sessions", "future")).version, 99);
  assert(!rows.some((x) => x.id === "future"));
  assert(notices.length);
  assert.equal(await save({ ...legacy, version: 99, id: "bad" }), false);
  assert.equal(await save(null), false);
});

test("preferences migration loads old v1 preferences with defaults for new fields", () => {
  const oldPrefs = JSON.stringify({
    version: 1,
    font: "Hind",
    size: "30",
    mode: "1",
    shape: "block",
    speed: "85",
    smooth: false,
    compact: false,
  });
  const parsed = parsePreferences(oldPrefs);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.data.font, "Hind");
  assert.equal(parsed.data.material, "passages");
  assert.equal(parsed.data.backAcrossWords, true);
});
