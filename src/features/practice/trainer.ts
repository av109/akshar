import { keyboard } from "../../components/keyboard.ts";
import { lessonPlan } from "../lessons/plan.ts";
import { SessionEngine } from "../typing-engine/session.ts";
import { clean } from "../typing-engine/scoring.ts";
import { layout, selectLayout } from "../typing-engine/layout.ts";
import {
  isInScript,
  layoutName,
  LEVELS,
  MATERIALS,
  practiceSettings,
  updatePracticeSettings,
} from "../../stores/practiceSettings.ts";
import { formatTopicLabel } from "./passageText.ts";
import { createClock } from "./clock.ts";
import { GuidedInputController } from "./guided.ts";
import { createRenderer, setBodyClass } from "./renderer.ts";
import { bindPracticeInput } from "./input.ts";
import { createPracticeLifecycle } from "./lifecycle.ts";
import { createEditSync } from "./editSync.ts";
import { formatStatsSnapshot } from "./stats.ts";
import type { PracticeState, TestMode, TrainerOptions } from "./types.ts";

export type { Config, HintState, Stats, TestMode } from "./types.ts";

export function mountTrainer(options: TrainerOptions) {
  const { els, callbacks } = options;
  const { paper, field, dialog } = els;
  const guidedInput = new GuidedInputController();
  const clock = createClock(60, false);
  let capsWarning = false;

  const state: PracticeState = {
    mode: 0,
    seconds: 60,
    limit: 25,
    customText: "",
    words: [],
    day: 0,
    ended: false,
    run: new SessionEngine([], false),
    current: "",
    oldValue: "",
    composing: false,
    round: 0,
    guided: false,
  };

  const keys = keyboard(els.kb, (k) => {
    if (state.ended) return;
    field.focus();
    if (state.guided) return editSync.handleGuidedKey(k);
    field.setRangeText(
      layout.map[k],
      field.selectionStart ?? 0,
      field.selectionEnd ?? 0,
      "end",
    );
    editSync.sync();
  });

  const renderer = createRenderer({
    paper,
    field,
    isSmooth: () => practiceSettings.smooth,
    onHint: callbacks.hint,
    highlightKey: keys.highlight,
    getState: () => ({
      words: state.words,
      doneCount: state.run.done.length,
      current: state.current,
      oldValue: state.oldValue,
      guided: state.guided,
      composing: state.composing,
      typedKeysForCurrent: guidedInput.keysFor(state.run.done.length),
      progress: editSync.progress(state.run.done.length, state.current),
    }),
  });

  const lifecycle = createPracticeLifecycle({
    state,
    clock,
    getSettings: () => ({
      material: practiceSettings.material,
      level: practiceSettings.level,
      guided: practiceSettings.inputMode.endsWith("guided"),
    }),
    onForceDrillsMaterial: () => updatePracticeSettings({ material: "drills" }),
    onResetGuided: () => guidedInput.reset(),
    onFieldReset: (guided) => {
      selectLayout(isInScript());
      field.dataset.guided = String(guided);
      field.setAttribute(
        "aria-label",
        guided ? `English ${layoutName()} keys to Hindi` : "Hindi typing area",
      );
      field.value = "";
      field.readOnly = false;
    },
    onResetPassage: (words) => {
      keys.reset();
      renderer.resetPassage(words);
    },
    onPaintInitial: () => {
      renderer.paint(0, "", false, editSync.progress(0, ""));
      renderer.position();
      field.focus({ preventScroll: true });
    },
    onSetTyping: (active) => setBodyClass("typing", active),
    onCloseDialog: () => {
      if (dialog.open) dialog.close();
    },
    onGuidedState: callbacks.guided,
    onMessage: callbacks.message,
    onConfig: callbacks.config,
    onPublishStats: (raw, secondsLeft) =>
      callbacks.stats(
        formatStatsSnapshot({
          raw,
          finite: state.mode !== 0,
          totalWords: state.words.length,
          secondsLeft,
        }),
      ),
    getStats: (last) =>
      state.run.stats(
        clock.elapsed(),
        last,
        editSync.progress(state.run.done.length, state.current)?.complete,
      ),
    getTopicLabel: () =>
      formatTopicLabel({
        day: state.day,
        mode: state.mode,
        material: practiceSettings.material,
        level: practiceSettings.level,
        guided: state.guided,
      }),
    hasInProgressGuided: (i) => Boolean(editSync.progress(i, state.current)),
    onFinish: (session) => {
      field.readOnly = true;
      callbacks.finish(session);
    },
    onDisposeExtra: () => {
      renderer.dispose();
      setBodyClass("typing", false);
      setBodyClass("expanded", false);
    },
  });

  const editSync = createEditSync({
    state,
    field,
    dialog,
    clock,
    guidedInput,
    renderer,
    onBegin: lifecycle.begin,
    onFinish: lifecycle.finish,
    onMessage: callbacks.message,
  });

  bindPracticeInput({
    paper,
    field,
    dialog,
    signal: lifecycle.signal,
    isGuided: () => state.guided,
    isEnded: () => state.ended,
    isComposing: () => state.composing,
    setComposing: (value) => {
      state.composing = value;
    },
    onSchedule: renderer.schedule,
    onBegin: lifecycle.begin,
    onSync: editSync.sync,
    onComposingInput: () => {
      state.current = field.value.slice(state.run.offset);
      renderer.paint(state.run.done.length, state.current, false, null);
      renderer.schedule();
    },
    onGuidedKey: editSync.handleGuidedKey,
    onShift: keys.setShifted,
    onCapsLock: (active) => {
      if (active) {
        capsWarning = true;
        callbacks.message("Caps Lock is on");
      } else if (capsWarning) {
        capsWarning = false;
        callbacks.message("");
      }
    },
    onRestart: lifecycle.restart,
    onMessage: callbacks.message,
  });

  lifecycle.reset();

  return {
    choose(nextMode: TestMode) {
      state.mode = nextMode;
      if (practiceSettings.material === "mock")
        updatePracticeSettings({ material: "passages" });
      lifecycle.reset();
    },
    size(amount: number) {
      if (state.mode) state.limit = amount;
      else {
        state.seconds = amount;
        if (amount !== 900 && practiceSettings.material === "mock")
          updatePracticeSettings({ material: "passages" });
      }
      lifecycle.reset();
    },
    setMaterial(material: (typeof MATERIALS)[number]) {
      updatePracticeSettings({ material });
      if (material === "mock") {
        state.mode = 0;
        state.seconds = 900;
      }
      lifecycle.reset();
    },
    setLevel(level: (typeof LEVELS)[number]) {
      updatePracticeSettings({ level });
      lifecycle.reset();
    },
    reset: lifecycle.reset,
    restart: lifecycle.restart,
    lesson(lessonDay: number) {
      state.mode = 0;
      const plan = lessonPlan(lessonDay);
      updatePracticeSettings({
        level: LEVELS[plan.level] ?? "easy",
        material: MATERIALS[plan.material] ?? "passages",
      });
      state.seconds = plan.minutes * 60;
      lifecycle.reset(undefined, lessonDay);
    },
    useCustom(value: string) {
      const text = clean(value).trim().replace(/\s+/g, " ");
      if (!text) return;
      state.customText = text;
      state.mode = 2;
      lifecycle.reset();
    },
    fresh() {
      if (state.mode === 2) callbacks.custom(state.customText);
      else lifecycle.reset();
    },
    finish: () => lifecycle.finish(),
    toggleShift: keys.toggle,
    schedule: renderer.schedule,
    focus: () => field.focus({ preventScroll: true }),
    dispose: lifecycle.dispose,
  };
}
