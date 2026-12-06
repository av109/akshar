import { keyboard } from "../../components/keyboard.ts";
import { lessonPlan } from "../lessons/plan.ts";
import { SessionEngine } from "../typing-engine/session.ts";
import { clean } from "../typing-engine/scoring.ts";
import { map } from "../typing-engine/gail.ts";
import {
  LEVELS,
  MATERIALS,
  practiceSettings,
  updatePracticeSettings,
} from "../../stores/practiceSettings.ts";
import { formatTopicLabel } from "./passageText.ts";
import { createClock } from "./clock.ts";
import { formatStatsSnapshot } from "./stats.ts";
import { GuidedInputController } from "./guided.ts";
import { createRenderer, setBodyClass } from "./renderer.ts";
import { bindPracticeInput } from "./input.ts";
import { createPracticeLifecycle, type PracticeState } from "./lifecycle.ts";
import type { TestMode, TrainerOptions } from "./types.ts";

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

  const progress = (index: number, value: string) =>
    guidedInput.progressFor(index, state.words[index], value, state.guided);

  const keys = keyboard(els.kb, (k) => {
    if (state.ended) return;
    field.focus();
    if (state.guided) return handleGuidedKey(k);
    field.setRangeText(
      map[k],
      field.selectionStart ?? 0,
      field.selectionEnd ?? 0,
      "end",
    );
    sync();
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
      progress: progress(state.run.done.length, state.current),
    }),
  });

  const lifecycle = createPracticeLifecycle({
    state,
    clock,
    getSettings: () => ({
      material: practiceSettings.material,
      level: practiceSettings.level,
      guided: practiceSettings.inputMode === "guided",
    }),
    onForceDrillsMaterial: () => updatePracticeSettings({ material: "drills" }),
    onResetGuided: () => guidedInput.reset(),
    onFieldReset: (guided) => {
      field.dataset.guided = String(guided);
      field.setAttribute(
        "aria-label",
        guided ? "English Remington keys to Hindi" : "Hindi typing area",
      );
      field.value = "";
      field.readOnly = false;
    },
    onResetPassage: (words) => {
      keys.reset();
      renderer.resetPassage(words);
    },
    onPaintInitial: () => {
      renderer.paint(0, "", false, progress(0, ""));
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
        progress(state.run.done.length, state.current)?.complete,
      ),
    getTopicLabel: () =>
      formatTopicLabel({
        day: state.day,
        mode: state.mode,
        material: practiceSettings.material,
        level: practiceSettings.level,
        guided: state.guided,
      }),
    hasInProgressGuided: (i) => Boolean(progress(i, state.current)),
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

  function handleGuidedKey(pressed: string) {
    if (!state.guided || state.ended || dialog.open) return;
    const index = state.run.done.length;
    const result = guidedInput.applyKey({
      key: pressed,
      targetWord: state.words[index],
      nextTargetWord: state.words[index + 1],
      doneCount: index,
      previousWordEnd: state.run.done[index - 1]?.end ?? 0,
      oldValue: state.oldValue,
      allowBackspaceAcrossWords: practiceSettings.backAcrossWords,
    });
    if (!result) return;
    field.value = result.nextValue;
    field.setSelectionRange(field.value.length, field.value.length);
    field.scrollTop = field.scrollHeight;
    sync();
    guidedInput.trim(state.run.done.length);
  }

  function sync() {
    if (state.ended || state.composing) return;
    if (state.mode === 0 && clock.elapsed() >= state.seconds) {
      return lifecycle.finish(false);
    }
    lifecycle.begin();
    const change = state.run.edit(field.value, clock.elapsed(), {
      strict: practiceSettings.strict,
      skip: practiceSettings.allowSkip,
      back: practiceSettings.backAcrossWords,
    });
    callbacks.message(change.message);
    state.oldValue = state.run.value;
    if (field.value !== state.oldValue) field.value = state.oldValue;
    state.current = state.run.current;
    renderer.ensureWordBuffer(state.words, state.run.done.length);
    for (let i = change.first; i < state.run.done.length; i++) {
      renderer.paint(i, state.run.done[i].v, true, null);
    }
    for (let i = state.run.done.length + 1; i <= change.previous; i++) {
      renderer.paint(i, "", false, null);
    }
    renderer.paint(
      state.run.done.length,
      state.current,
      false,
      progress(state.run.done.length, state.current),
    );
    renderer.schedule();
    if (change.finished) lifecycle.finish(true);
  }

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
    onSync: sync,
    onComposingInput: () => {
      state.current = field.value.slice(state.run.offset);
      renderer.paint(state.run.done.length, state.current, false, null);
      renderer.schedule();
    },
    onGuidedKey: handleGuidedKey,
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
      if (practiceSettings.material === "mock") {
        updatePracticeSettings({ material: "passages" });
      }
      lifecycle.reset();
    },
    size(amount: number) {
      if (state.mode) state.limit = amount;
      else {
        state.seconds = amount;
        if (amount !== 900 && practiceSettings.material === "mock") {
          updatePracticeSettings({ material: "passages" });
        }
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
