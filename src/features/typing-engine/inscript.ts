// Windows Devanagari InScript, normal and Shift layers.
import { rows, up } from "./gail.ts";
export const map: Record<string, string> = { " ": " " };
function layer(keys: string[], text: string) {
  const values = text.split(" ");
  Array.from(keys.join("")).forEach((k, i) => (map[k] = values[i]));
}
layer(
  rows,
  "ॊ 1 2 3 4 5 6 7 8 9 0 - ृ ौ ै ा ी ू ब ह ग द ज ड ़ ॉ ो े ् ि ु प र क त च ट ॆ ं म न व ल स , . य",
);
layer(
  up,
  "ऒ ऍ ॅ ्र र् ज्ञ त्र क्ष श्र ( ) ः ऋ औ ऐ आ ई ऊ भ ङ घ ध झ ढ ञ ऑ ओ ए अ इ उ फ ऱ ख थ छ ठ ऎ ँ ण ऩ ऴ ळ श ष । य़",
);
const reverse = new Map(
  Object.entries(map).map(([k, v]) => [v.normalize("NFC"), k]),
);
export function decode(keys: string) {
  return Array.from(keys, (k) => map[k] ?? k)
    .join("")
    .normalize("NFC");
}
export function enc(text: string) {
  let rest = text.normalize("NFC"),
    out = "";
  while (rest) {
    let size = Math.min(3, rest.length);
    while (size > 1 && !reverse.has(rest.slice(0, size))) size--;
    const part = rest.slice(0, size);
    out += reverse.get(part) ?? part;
    rest = rest.slice(size);
  }
  return out;
}
export function nextKey(target: string, current: string) {
  target = target.normalize("NFC");
  return current === target
    ? " "
    : target.startsWith(current)
      ? enc(target.slice(current.length))[0]
      : "";
}
// InScript emits Unicode in reading order, including partial conjuncts.
export function partialProgress(target: string, raw: string, current: string) {
  if (
    !raw ||
    !current ||
    current === target ||
    !target.normalize("NFC").startsWith(current)
  )
    return null;
  const complete = Array.from(current).length;
  return { complete, position: complete };
}
