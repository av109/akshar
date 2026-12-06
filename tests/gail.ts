import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decode, enc, nextKey } from "../src/features/typing-engine/gail.ts";
test("English keys produce real Unicode Hindi", () => {
  for (const [keys, word] of Object.entries({
    ty: "जल",
    fd: "कि",
    df: "कि",
    gSa: "हैं",
    mq: "ऊ",
    bZ: "ई",
    "dk;kZy;": "कार्यालय",
    "izkd=frd": "प्राकृतिक",
    "bdV+Bk": "इकट्ठा",
    laXjfgr: "संग्रहित",
    "d=f(e": "कृत्रिम",
    "!": "।",
    "{ks(": "क्षेत्र",
  }))
    assert.equal(decode(keys), word, keys);
});
test("every supplied Hindi practice word has a physical keyboard sequence", () => {
  const source = readFileSync(
    new URL("../src/features/lessons/material.ts", import.meta.url),
    "utf8",
  );
  const words = new Set(source.match(/[\u0900-\u097f]+/gu));
  assert(words.size > 200);
  for (const word of words) {
    const keys = enc(word);
    assert.match(keys, /^[ -~]+$/);
    assert.equal(decode(keys), word.normalize("NFC"), word);
  }
});
test("hints follow incomplete and finished matras", () => {
  assert.equal(nextKey("कि", "ि", "f"), "d");
  assert.equal(nextKey("कि", "कि", "df"), " ");
  assert.equal(nextKey("हैं", "ह", "g"), "S");
});
test("Unicode-order matra stays with its consonant when the next letter arrives", () => {
  assert.equal(decode("dfu", "किन"), "किन");
  assert.equal(decode("fdu", "किन"), "किन");
});
test("shift hints and invalid sequences", async () => {
  const { key, upper } = await import("../src/features/typing-engine/gail.ts");
  assert.equal(key(" "), "Space");
  assert.equal(key("S"), "Shift + s");
  assert.equal(key("a"), "a");
  assert(upper("!"));
  assert(!upper("a"));
  assert.equal(nextKey("जल", "गल", "xy"), "");
  assert.equal(nextKey("जल", "ज", "other"), "y");
  assert.equal(nextKey("का", "क्", "D"), "k");
  assert.equal(decode("🙂"), "🙂");
});
test("every keyboard layer has a defined output and partial hints track syllables", async () => {
  const { map, rows, up, partialProgress } =
    await import("../src/features/typing-engine/gail.ts");
  for (const k of [...rows, ...up].join("")) assert(map[k]);
  assert.equal(partialProgress("जल", "t", "ज")?.complete, 1);
  assert.equal(partialProgress("कि", "f", "ि")?.position, 1);
  assert.equal(partialProgress("कि", "", ""), null);
  assert.equal(partialProgress("कि", "fd", "कि"), null);
  assert.equal(partialProgress("कि", "x", "ग"), null);
  assert.equal(partialProgress("कि", "fd", "क"), null);
});
