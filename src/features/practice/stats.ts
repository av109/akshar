import type { SessionEngine } from "../typing-engine/session.ts";
import { formatClock } from "./clock.ts";
import type { Stats } from "./types.ts";

export function formatStatsSnapshot(options: {
  raw: ReturnType<SessionEngine["stats"]>;
  finite: boolean;
  totalWords: number;
  secondsLeft: number;
}): Stats {
  const { raw, finite, totalWords, secondsLeft } = options;
  return {
    clock: formatClock(finite, raw.wordsCompleted, totalWords, secondsLeft),
    ...raw,
  };
}
