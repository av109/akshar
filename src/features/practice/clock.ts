import { elapsed as secondsSince } from "../typing-engine/session.ts";
import { TICK_INTERVAL_MS } from "./constants.ts";

export type SpeedSample = {
  seconds: number;
  netWpm: number;
  rawWpm: number;
};

export function formatClock(
  finite: boolean,
  doneCount: number,
  totalWords: number,
  secondsLeft: number,
): string {
  if (finite) return `${doneCount}/${totalWords}`;
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function createClock(
  durationSec: number,
  finite: boolean,
  now: () => number = () => performance.now(),
) {
  let startTime: number | null = null;
  let duration = durationSec;
  let isFinite = finite;
  const samples: SpeedSample[] = [];

  return {
    get started() {
      return startTime !== null;
    },
    get samples() {
      return samples;
    },
    configure(nextDurationSec: number, nextFinite: boolean) {
      duration = nextDurationSec;
      isFinite = nextFinite;
    },
    reset() {
      startTime = null;
      samples.length = 0;
    },
    startIfIdle(): boolean {
      if (startTime !== null) return false;
      startTime = now();
      return true;
    },
    elapsed(): number {
      return secondsSince(startTime, now(), isFinite ? Infinity : duration);
    },
    secondsLeft(): number {
      return Math.max(0, Math.ceil(duration - this.elapsed()));
    },
    nextTickDelay(): number {
      return isFinite
        ? TICK_INTERVAL_MS
        : Math.min(
            TICK_INTERVAL_MS,
            Math.max(1, (duration - this.elapsed()) * 1000),
          );
    },
    sample(
      stats: { seconds: number; netWpm: number; rawWpm: number },
      force = false,
    ): void {
      if (!stats.seconds) return;
      const point: SpeedSample = {
        seconds: stats.seconds,
        netWpm: stats.netWpm,
        rawWpm: stats.rawWpm,
      };
      const prev = samples.at(-1);
      if (prev && Math.floor(prev.seconds) === Math.floor(stats.seconds)) {
        if (force) samples[samples.length - 1] = point;
        return;
      }
      if (force || stats.seconds >= 1) samples.push(point);
    },
  };
}
