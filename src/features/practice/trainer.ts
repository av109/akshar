import { keyboard } from "../../components/keyboard.ts";
import { lessonPlan } from "../lessons/plan.ts";
import { VERSION, type Session } from "../../lib/storage/schema.ts";
import { score, clean } from "../typing-engine/scoring.ts";
import { SessionEngine } from "../typing-engine/session.ts";
import { map, enc } from "../typing-engine/gail.ts";
import {
  LEVELS,
  MATERIALS,
  practiceSettings,
  updatePracticeSettings,
} from "../../stores/practiceSettings.ts";
import { buildWords, formatTopicLabel } from "./passageText.ts";
import { createClock, formatClock } from "./clock.ts";
import { IDLE_TIMEOUT_MS, TICK_INTERVAL_MS } from "./constants.ts";
import { GuidedInputController } from "./guided.ts";
import { createRenderer, setBodyClass } from "./renderer.ts";
import { bindPracticeInput } from "./input.ts";
import type { TestMode, TrainerOptions } from "./types.ts";

export type { Config, HintState, Stats, TestMode } from "./types.ts";

export function mountTrainer(options: TrainerOptions) {
  const { els, callbacks } = options;
  const { paper, field, dialog } = els;
  const controller = new AbortController();
  const guidedInput = new GuidedInputController();
  const clock = createClock(60, false);

  let mode: TestMode = 0;
  let seconds = 60;
  let limit = 25;
  let customText = "";
  let words: string[] = [];
  let day = 0;
  let ended = false;
  let run!: SessionEngine;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let idle: ReturnType<typeof setTimeout> | undefined;
  let current = "";
  let oldValue = "";
  let composing = false;
  let round = 0;
  let guided = false;

  const isFiniteMode = () => mode !== 0;
  const progress = (index: number, value: string) =>
    guidedInput.progressFor(index, words[index], value, guided);

  const keys = keyboard(els.kb, (k) => {
    if (ended) return;
    field.focus();
    if (guided) return handleGuidedKey(k);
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
      words,
      doneCount: run.done.length,
      current,
      oldValue,
      guided,
      composing,
      typedKeysForCurrent: guidedInput.keysFor(run.done.length),
      progress: progress(run.done.length, current),
    }),
  });

  function begin() {
    setBodyClass("typing", true);
    clearTimeout(idle);
    idle = setTimeout(() => setBodyClass("typing", false), IDLE_TIMEOUT_MS);
    if (clock.startIfIdle()) timer = setTimeout(tick, TICK_INTERVAL_MS);
  }

  function handleGuidedKey(pressed: string) {
    if (!guided || ended || dialog.open) return;
    const index = run.done.length;
    const result = guidedInput.applyKey({
      key: pressed,
      targetWord: words[index],
      nextTargetWord: words[index + 1],
      doneCount: index,
      previousWordEnd: run.done[index - 1]?.end ?? 0,
      oldValue,
      allowBackspaceAcrossWords: practiceSettings.backAcrossWords,
    });
    if (!result) return;
    field.value = result.nextValue;
    field.setSelectionRange(field.value.length, field.value.length);
    field.scrollTop = field.scrollHeight;
    sync();
    guidedInput.trim(run.done.length);
  }

  function sync() {
    if (ended || composing) return;
    if (!isFiniteMode() && clock.elapsed() >= seconds) return finish(false);
    begin();
    const change = run.edit(field.value, clock.elapsed(), {
      strict: practiceSettings.strict,
      skip: practiceSettings.allowSkip,
      back: practiceSettings.backAcrossWords,
    });
    callbacks.message(change.message);
    oldValue = run.value;
    if (field.value !== oldValue) field.value = oldValue;
    current = run.current;
    renderer.ensureWordBuffer(words, run.done.length);
    for (let i = change.first; i < run.done.length; i++) {
      renderer.paint(i, run.done[i].v, true, null);
    }
    for (let i = run.done.length + 1; i <= change.previous; i++) {
      renderer.paint(i, "", false, null);
    }
    renderer.paint(
      run.done.length,
      current,
      false,
      progress(run.done.length, current),
    );
    renderer.schedule();
    if (change.finished) finish(true);
  }

  function stats(last = false) {
    return run.stats(
      clock.elapsed(),
      last,
      progress(run.done.length, current)?.complete,
    );
  }

  function publishStats(
    r: ReturnType<SessionEngine["stats"]>,
    secondsLeft: number,
  ) {
    callbacks.stats({
      clock: formatClock(
        isFiniteMode(),
        r.wordsCompleted,
        words.length,
        secondsLeft,
      ),
      ...r,
    });
  }

  function tick() {
    if (ended) return;
    const currentStats = stats();
    const left = clock.secondsLeft();
    clock.sample(currentStats);
    publishStats(currentStats, left);
    if (!isFiniteMode() && !left) return finish();
    if (clock.started) timer = setTimeout(tick, clock.nextTickDelay());
  }

  function finish(last = false) {
    clearTimeout(timer);
    if (ended || !clock.started) return;
    ended = true;
    setBodyClass("typing", false);
    field.readOnly = true;

    const mistakes: [string, string, string][] = [];
    for (let i = 0; i <= run.done.length; i++) {
      const typed = run.done[i]?.v ?? current;
      const inProgressGuided =
        i === run.done.length && !last && progress(i, current);
      if (
        !inProgressGuided &&
        score(words[i], typed, i < run.done.length || last).bad
      ) {
        mistakes.push([
          words[i],
          guided ? enc(words[i]) : words[i],
          typed || "∅",
        ]);
      }
    }

    const finalStats = stats(last);
    clock.sample(finalStats, true);
    const session: Session = {
      version: VERSION,
      ...finalStats,
      date: new Date().toLocaleDateString(),
      day,
      mistakes,
      label: formatTopicLabel({
        day,
        mode,
        material: practiceSettings.material,
        level: practiceSettings.level,
        guided,
      }),
      guide: guided,
      series: clock.samples.slice(),
    };
    publishStats(finalStats, clock.secondsLeft());
    callbacks.finish(session);
  }

  function restart() {
    clearTimeout(timer);
    setBodyClass("typing", false);
    if (dialog.open) dialog.close();
    guided = practiceSettings.inputMode === "guided";
    guidedInput.reset();
    if (guided) callbacks.guided(true);
    field.dataset.guided = String(guided);
    field.setAttribute(
      "aria-label",
      guided ? "English Remington keys to Hindi" : "Hindi typing area",
    );
    ended = composing = false;
    clock.configure(seconds, isFiniteMode());
    clock.reset();
    run = new SessionEngine(words, isFiniteMode());
    current = oldValue = field.value = "";
    field.readOnly = false;
    callbacks.message("");
    callbacks.config({ mode, amount: mode ? limit : seconds });
    renderer.resetPassage(words);
    renderer.paint(0, "", false, progress(0, ""));
    renderer.position();
    tick();
    field.focus({ preventScroll: true });
  }

  function reset(pool?: string[], lessonDay = 0) {
    day = lessonDay;
    if (pool) {
      mode = 1;
      limit = 25;
      updatePracticeSettings({ material: "drills" });
    }
    words = buildWords({
      material: practiceSettings.material,
      level: practiceSettings.level,
      mode,
      limit,
      custom: customText,
      pool,
      round,
      day: lessonDay,
    });
    if (mode !== 2) round++;
    restart();
  }

  bindPracticeInput({
    paper,
    field,
    dialog,
    signal: controller.signal,
    isGuided: () => guided,
    isEnded: () => ended,
    isComposing: () => composing,
    setComposing: (value) => {
      composing = value;
    },
    onSchedule: renderer.schedule,
    onBegin: begin,
    onSync: sync,
    onComposingInput: () => {
      current = field.value.slice(run.offset);
      renderer.paint(run.done.length, current, false, null);
      renderer.schedule();
    },
    onGuidedKey: handleGuidedKey,
    onRestart: restart,
    onMessage: callbacks.message,
  });

  reset();

  return {
    choose(nextMode: TestMode) {
      mode = nextMode;
      if (practiceSettings.material === "mock") {
        updatePracticeSettings({ material: "passages" });
      }
      reset();
    },
    size(amount: number) {
      if (mode) limit = amount;
      else {
        seconds = amount;
        if (amount !== 900 && practiceSettings.material === "mock") {
          updatePracticeSettings({ material: "passages" });
        }
      }
      reset();
    },
    setMaterial(material: (typeof MATERIALS)[number]) {
      updatePracticeSettings({ material });
      if (material === "mock") {
        mode = 0;
        seconds = 900;
      }
      reset();
    },
    setLevel(level: (typeof LEVELS)[number]) {
      updatePracticeSettings({ level });
      reset();
    },
    reset,
    restart,
    lesson(lessonDay: number) {
      mode = 0;
      const plan = lessonPlan(lessonDay);
      updatePracticeSettings({
        level: LEVELS[plan.level] ?? "easy",
        material: MATERIALS[plan.material] ?? "passages",
      });
      seconds = plan.minutes * 60;
      reset(undefined, lessonDay);
    },
    useCustom(value: string) {
      const text = clean(value).trim().replace(/\s+/g, " ");
      if (!text) return;
      customText = text;
      mode = 2;
      reset();
    },
    fresh() {
      if (mode === 2) callbacks.custom(customText);
      else reset();
    },
    finish: () => finish(),
    toggleShift: keys.toggle,
    schedule: renderer.schedule,
    focus: () => field.focus({ preventScroll: true }),
    dispose() {
      controller.abort();
      clearTimeout(timer);
      clearTimeout(idle);
      renderer.dispose();
      setBodyClass("typing", false);
      setBodyClass("expanded", false);
    },
  };
}
