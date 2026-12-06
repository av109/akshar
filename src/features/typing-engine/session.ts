import { clean, units, score, consistency } from "./scoring.ts";
type Rules = { strict: boolean; skip: boolean; back: boolean };
type Word = { v: string; good: number; bad: number; end: number };
export function elapsed(start: number | null, now: number, duration: number) {
  return start === null
    ? 0
    : Math.min(duration, Math.max(0, (now - start) / 1000));
}
function inserted(before: string, after: string) {
  const a = units(before),
    b = units(after);
  let left = 0,
    right = 0;
  while (left < a.length && a[left] === b[left]) left++;
  while (
    right < Math.min(a.length, b.length) - left &&
    a[a.length - 1 - right] === b[b.length - 1 - right]
  )
    right++;
  return b.length - left - right;
}
export class SessionEngine {
  done: Word[] = [];
  value = "";
  current = "";
  raw = 0;
  good = 0;
  bad = 0;
  bins: [number, number][] = [];
  words: string[];
  finite: boolean;
  constructor(words: string[], finite: boolean) {
    this.words = words;
    this.finite = finite;
  }
  get offset() {
    return this.done.at(-1)?.end ?? 0;
  }
  // Normal typing only examines the active suffix. Earlier edits rewind affected words.
  edit(input: string, t: number, rules: Rules) {
    const previous = this.done.length;
    let first = previous;
    if (!input.startsWith(this.value.slice(0, this.offset))) {
      if (!rules.back)
        return {
          first,
          previous,
          message: "Earlier words are locked",
          finished: false,
        };
      first = 0;
      while (
        first < previous &&
        input.startsWith(
          this.done[first].v + " ",
          this.done[first - 1]?.end ?? 0,
        )
      )
        first++;
      while (this.done.length > first) {
        const old = this.done.pop()!;
        this.good -= old.good + 1;
        this.bad -= old.bad;
      }
    }
    const from = this.offset;
    const suffix = input.slice(from).replace(/\s/g, " ");
    let message = "",
      submitted = false,
      pos = 0;
    while (true) {
      const end = suffix.indexOf(" ", pos);
      if (end < 0) {
        this.current = suffix.slice(pos);
        break;
      }
      const i = this.done.length,
        v = suffix.slice(pos, end),
        target = this.words[i];
      this.current = v;
      if (
        rules.strict
          ? clean(v) !== clean(target)
          : !rules.skip && (!v || units(v).length < units(target).length)
      ) {
        message = rules.strict
          ? "Correct this word before Space"
          : "Complete the word or enable skipping";
        break;
      }
      if (this.finite && i === this.words.length - 1) {
        submitted = true;
        break;
      }
      const result = score(target, v, true);
      this.good += result.good + 1;
      this.bad += result.bad;
      this.done.push({ v, ...result, end: from + end + 1 });
      if (!this.finite && i + 40 >= this.words.length)
        this.words.push(...this.words.slice(0, 200));
      pos = end + 1;
    }
    const accepted =
      suffix.slice(0, pos) + this.current + (submitted ? " " : "");
    const delta = inserted(this.value.slice(from), accepted);
    this.value = this.value.slice(0, from) + accepted;
    if (delta) {
      this.raw += delta;
      const slot = Math.floor(t / 5) * 5,
        last = this.bins.at(-1);
      if (last && last[0] === slot) last[1] += delta;
      else this.bins.push([slot, delta]);
    }
    const finished =
      this.finite &&
      this.done.length === this.words.length - 1 &&
      (submitted || clean(this.current) === clean(this.words.at(-1)!));
    return { first, previous, message, finished };
  }
  stats(t: number, finalWord = false, partial?: number) {
    const i = this.done.length,
      target = this.words[i];
    const s =
      partial !== undefined && !finalWord
        ? { good: partial, bad: 0 }
        : score(target, this.current, finalWord);
    const good = this.good + s.good,
      bad = this.bad + s.bad;
    const rate = (n: number) => (t > 0 ? Math.round((n * 12) / t) : 0);
    return {
      netWpm: rate(good),
      rawWpm: rate(this.raw),
      accuracy:
        good + bad ? Math.round((100 * good) / (good + bad)) + "%" : "—",
      errors: bad,
      consistency: consistency(t, this.bins),
      seconds: +t.toFixed(2),
      wordsCompleted:
        i + Number(finalWord || clean(this.current) === clean(target)),
    };
  }
}
