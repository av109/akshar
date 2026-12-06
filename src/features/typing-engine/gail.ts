// Unicode Remington GAIL. Each physical key produces a letter, mark or
// half-form. Recompose only the current word so Backspace can undo one key.
export const rows = [
  "`1234567890-=",
  "qwertyuiop[]\\",
  "asdfghjkl;'",
  "zxcvbnm,./",
];
export const up = [
  "~!@#$%^&*()_+",
  "QWERTYUIOP{}|",
  'ASDFGHJKL:"',
  "ZXCVBNM<>?",
];
export const map: Record<string, string> = { " ": " " };
function add(keys: string[], values: string) {
  const chars = values.split(" ");

  Array.from(keys.join("")).forEach((k, i) => (map[k] = chars[i]));
}
add(
  rows,
  "़ 1 2 3 4 5 6 7 8 9 0 ; ृ ु ू म त ज ल न प व च ख् , ( ं े क ि ह ी र ा स य श् ्र ग ब अ इ द उ ए ण् ध्",
);
add(
  up,
  "द्य । / ः * - ‘ ’ द्ध त्र ऋ . ् फ ॅ म् त् ज् ल् न् प् व् च् क्ष् द्व ) ा ै क् थ् ळ भ् श्र ज्ञ स् रू ष् र् ग् ब् ट ठ छ ड ढ झ घ्",
);
const reverse: Record<string, string> = {
  ...Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k])),
  "ा": "k",
  आ: "vk",
  ई: "bZ",
  ऊ: "mq",
  ऐ: ",s",
  ओ: "vks",
  औ: "vkS",
  ऑ: "vkW",
  ऍ: ",W",
  "ो": "ks",
  "ौ": "kS",
  "ॉ": "kW",
  "ँ": "Wa",
  ऋ: ")",
  प्र: "iz",
  क्ष: "{k",
  "॥": "!!",
  "“": "^^",
  "”": "&&",
  "ॄ": "==",
  "्र": "z",
};
for (const [k, v] of Object.entries(map))
  if (v.endsWith("्") && v.length === 2 && k !== "Z" && !reverse[v[0]])
    reverse[v[0]] = k + "k";
const tokens = Object.keys(reverse).sort((a, b) => b.length - a.length);
const split = new Intl.Segmenter("hi", { granularity: "grapheme" });
const cluster = "[क-ह]़?(?:्[क-ह]़?)*";
const preI = new RegExp("(" + cluster + ")ि", "gu");
const reph = new RegExp("^र्(" + cluster + "[ा-ौँं़]*)$", "u");
export function enc(text: string): string {
  let out = "";
  for (const { segment } of split.segment(text.normalize("NFC"))) {
    let s = segment.replace(reph, "$1Z").replace(preI, "ि$1");
    while (s) {
      const t = tokens.find((x) => s.startsWith(x)) || s[0];
      out += reverse[t] ?? t;
      s = s.slice(t.length);
    }
  }
  return out;
}
const combine: Record<string, string> = {
  अा: "आ",
  आे: "ओ",
  आै: "औ",
  आॅ: "ऑ",
  एे: "ऐ",
  एॅ: "ऍ",
  उु: "ऊ",
  इZ: "ई",
  "ाे": "ो",
  "ाै": "ौ",
  "ाॅ": "ॉ",
  "ॅं": "ँ",
  "ंॅ": "ँ",
  "ॉं": "ाँ",
  "ृृ": "ॄ",
  "।।": "॥",
  "‘‘": "“",
  "’’": "”",
  "्ा": "",
};
const moveI = new RegExp("ि(" + cluster + "्?)", "gu");
const moveR = new RegExp("(" + cluster + "[ा-ौँं़]*)Z", "gu");
export function decode(keys: string, target = ""): string {
  let s = "";
  for (const k of keys) {
    s += k === "Z" ? "Z" : (map[k] ?? k);
    const pair = s.slice(-2);
    if (Object.hasOwn(combine, pair)) s = s.slice(0, -2) + combine[pair];
  }
  // Also accept Unicode-order ि and reph when that order fits the word.
  const logical = s.replaceAll("Z", "र्").normalize("NFC");
  const visual = s
    .replace(moveR, "र्$1")
    .replaceAll("Z", "र्")
    .replace(moveI, "$1ि")
    .normalize("NFC");
  return target.startsWith(logical) && !target.startsWith(visual)
    ? logical
    : visual;
}
export function upper(k: string) {
  return !!k && up.join("").includes(k);
}
export function key(k: string) {
  const i = up.join("").indexOf(k);
  return k === " " ? "Space" : i < 0 ? k : "Shift + " + rows.join("")[i];
}
export function nextKey(target: string, typed: string, keys: string) {
  if (target === typed) return " ";
  const expected = enc(target);
  if (expected.startsWith(keys)) return expected.charAt(keys.length);
  if (target.startsWith(typed))
    return enc(target.slice(typed.length)).charAt(0);
  // Alternate spellings can finish the same grapheme with different keys.
  for (const k of Object.keys(map))
    if (target.startsWith(decode(keys + k))) return k;
  return "";
}

export function partialProgress(target: string, raw: string, current: string) {
  if (!raw || current === target || !enc(target).startsWith(raw)) return null;
  let count = 0,
    keys = 0;
  for (const { segment } of split.segment(target)) {
    const length = enc(segment).length;
    if (keys + length > raw.length)
      return {
        complete: count,
        position:
          count + (Array.from(segment).length * (raw.length - keys)) / length,
      };
    count += Array.from(segment).length;
    keys += length;
  }
  return null;
}
