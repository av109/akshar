import { VERSION } from "../../lib/storage/version.ts";
import type { Session } from "../../lib/storage/schema.ts";
import { layout } from "../typing-engine/layout.ts";
import { score } from "../typing-engine/scoring.ts";
import type { SessionEngine } from "../typing-engine/session.ts";
import type { SpeedSample } from "./clock.ts";

export function collectMistakes(options: {
  words: string[];
  done: SessionEngine["done"];
  current: string;
  guided: boolean;
  last: boolean;
  hasInProgressGuided: (wordIndex: number) => boolean;
}): [string, string, string][] {
  const { words, done, current, guided, last, hasInProgressGuided } = options;
  const mistakes: [string, string, string][] = [];
  for (let i = 0; i <= done.length; i++) {
    const typed = done[i]?.v ?? current;
    const inProgress = i === done.length && !last && hasInProgressGuided(i);
    if (!inProgress && score(words[i], typed, i < done.length || last).bad) {
      mistakes.push([
        words[i],
        guided ? layout.enc(words[i]) : words[i],
        typed || "∅",
      ]);
    }
  }
  return mistakes;
}

export function buildSessionResult(options: {
  finalStats: ReturnType<SessionEngine["stats"]>;
  words: string[];
  done: SessionEngine["done"];
  current: string;
  guided: boolean;
  last: boolean;
  day: number;
  label: string;
  series: SpeedSample[];
  hasInProgressGuided: (wordIndex: number) => boolean;
  date?: string;
}): Session {
  const {
    finalStats,
    words,
    done,
    current,
    guided,
    last,
    day,
    label,
    series,
    hasInProgressGuided,
    date,
  } = options;
  return {
    version: VERSION,
    ...finalStats,
    date: date ?? new Date().toLocaleDateString(),
    day,
    mistakes: collectMistakes({
      words,
      done,
      current,
      guided,
      last,
      hasInProgressGuided,
    }),
    label,
    guide: guided,
    series,
  };
}
