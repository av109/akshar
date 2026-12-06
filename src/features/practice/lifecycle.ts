import { SessionEngine } from "../typing-engine/session.ts";
import { IDLE_TIMEOUT_MS, TICK_INTERVAL_MS } from "./constants.ts";
import { createClock } from "./clock.ts";
import { buildWords } from "./passageText.ts";
import { buildSessionResult } from "./result.ts";
import type { Level, Material } from "../../stores/practiceSettings.ts";
import type { Session } from "../../lib/storage/schema.ts";
import type { Config, TestMode } from "./types.ts";

export type PracticeState = {
  mode: TestMode;
  seconds: number;
  limit: number;
  customText: string;
  words: string[];
  day: number;
  ended: boolean;
  run: SessionEngine;
  current: string;
  oldValue: string;
  composing: boolean;
  round: number;
  guided: boolean;
};

export function createPracticeLifecycle(options: {
  state: PracticeState;
  clock: ReturnType<typeof createClock>;
  getSettings: () => {
    material: Material;
    level: Level;
    guided: boolean;
  };
  onForceDrillsMaterial: () => void;
  onResetGuided: () => void;
  onFieldReset: (guided: boolean) => void;
  onResetPassage: (words: string[]) => void;
  onPaintInitial: () => void;
  onSetTyping: (active: boolean) => void;
  onCloseDialog: () => void;
  onGuidedState: (active: boolean) => void;
  onMessage: (msg: string) => void;
  onConfig: (c: Config) => void;
  onPublishStats: (
    r: ReturnType<SessionEngine["stats"]>,
    secondsLeft: number,
  ) => void;
  getStats: (last: boolean) => ReturnType<SessionEngine["stats"]>;
  getTopicLabel: () => string;
  hasInProgressGuided: (wordIndex: number) => boolean;
  onFinish: (session: Session) => void;
  onDisposeExtra: () => void;
}) {
  const { state, clock } = options;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let idle: ReturnType<typeof setTimeout> | undefined;

  const isFiniteMode = () => state.mode !== 0;

  function begin() {
    options.onSetTyping(true);
    clearTimeout(idle);
    idle = setTimeout(() => options.onSetTyping(false), IDLE_TIMEOUT_MS);
    if (clock.startIfIdle()) timer = setTimeout(tick, TICK_INTERVAL_MS);
  }

  function finish(last = false) {
    clearTimeout(timer);
    if (state.ended || !clock.started) return;
    state.ended = true;
    options.onSetTyping(false);

    const finalStats = options.getStats(last);
    clock.sample(finalStats, true);
    const session = buildSessionResult({
      finalStats,
      words: state.words,
      done: state.run.done,
      current: state.current,
      guided: state.guided,
      last,
      day: state.day,
      label: options.getTopicLabel(),
      series: clock.samples.slice(),
      hasInProgressGuided: options.hasInProgressGuided,
    });
    options.onPublishStats(finalStats, clock.secondsLeft());
    options.onFinish(session);
  }

  function tick() {
    if (state.ended) return;
    const currentStats = options.getStats(false);
    const left = clock.secondsLeft();
    clock.sample(currentStats);
    options.onPublishStats(currentStats, left);
    if (!isFiniteMode() && !left) return finish();
    if (clock.started) timer = setTimeout(tick, clock.nextTickDelay());
  }

  function restart() {
    clearTimeout(timer);
    options.onSetTyping(false);
    options.onCloseDialog();
    const { guided } = options.getSettings();
    state.guided = guided;
    options.onResetGuided();
    if (guided) options.onGuidedState(true);
    state.ended = state.composing = false;
    clock.configure(state.seconds, isFiniteMode());
    clock.reset();
    state.run = new SessionEngine(state.words, isFiniteMode());
    state.current = state.oldValue = "";
    options.onFieldReset(guided);
    options.onMessage("");
    options.onConfig({
      mode: state.mode,
      amount: state.mode ? state.limit : state.seconds,
    });
    options.onResetPassage(state.words);
    options.onPaintInitial();
    tick();
  }

  function reset(pool?: string[], lessonDay = 0) {
    state.day = lessonDay;
    if (pool) {
      state.mode = 1;
      state.limit = 25;
      options.onForceDrillsMaterial();
    }
    const { material, level } = options.getSettings();
    state.words = buildWords({
      material,
      level,
      mode: state.mode,
      limit: state.limit,
      custom: state.customText,
      pool,
      round: state.round,
      day: lessonDay,
    });
    if (state.mode !== 2) state.round++;
    restart();
  }

  function dispose() {
    controller.abort();
    clearTimeout(timer);
    clearTimeout(idle);
    options.onDisposeExtra();
  }

  return {
    signal: controller.signal,
    begin,
    tick,
    finish,
    restart,
    reset,
    dispose,
  };
}
