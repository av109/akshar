import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildWords,
  formatTopicLabel,
} from "../src/features/practice/passageText.ts";
import { createClock, formatClock } from "../src/features/practice/clock.ts";
import { GuidedInputController } from "../src/features/practice/guided.ts";
import { createCaret } from "../src/components/caret.ts";
import type { WordBox } from "../src/components/passage.ts";
import { buildSessionResult } from "../src/features/practice/result.ts";
import { formatStatsSnapshot } from "../src/features/practice/stats.ts";
import { keyboard } from "../src/components/keyboard.ts";
import {
  createPracticeLifecycle,
  type PracticeState,
} from "../src/features/practice/lifecycle.ts";
import { SessionEngine } from "../src/features/typing-engine/session.ts";

test("passageText builds word pools and topic labels", () => {
  const custom = buildWords({
    mode: 2,
    material: "passages",
    level: "easy",
    limit: 10,
    custom: "जल घर दिन",
    round: 0,
    day: 0,
  });
  assert.deepEqual(custom, ["जल", "घर", "दिन"]);

  const limited = buildWords({
    mode: 1,
    material: "drills",
    level: "easy",
    limit: 5,
    custom: "",
    pool: ["एक", "दो", "तीन"],
    round: 0,
    day: 0,
  });
  assert.equal(limited.length, 5);

  assert.equal(
    formatTopicLabel({
      day: 3,
      mode: 0,
      material: "passages",
      level: "medium",
      guided: true,
    }),
    "Day 3 · Medium · Passages · English keys",
  );
});

test("clock tracks elapsed time, samples, and formatted clock", () => {
  let now = 1000;
  const clock = createClock(60, false, () => now);
  assert.equal(clock.started, false);
  assert.equal(clock.elapsed(), 0);
  assert.equal(clock.startIfIdle(), true);
  assert.equal(clock.startIfIdle(), false);
  now = 3500;
  assert.equal(clock.elapsed(), 2.5);
  clock.sample({ seconds: 2.5, netWpm: 10, rawWpm: 12 });
  clock.sample({ seconds: 2.8, netWpm: 11, rawWpm: 13 }, true);
  assert.equal(clock.samples.length, 1);
  assert.equal(clock.samples[0].netWpm, 11);
  assert.equal(formatClock(true, 4, 25, 0), "4/25");
  assert.equal(formatClock(false, 0, 100, 65), "1:05");
});

test("GuidedInputController decodes keys, tracks progress, and handles backspace", () => {
  const guided = new GuidedInputController();
  const first = guided.applyKey({
    key: "f",
    targetWord: "कि",
    nextTargetWord: "जल",
    doneCount: 0,
    previousWordEnd: 0,
    oldValue: "",
    allowBackspaceAcrossWords: true,
  });
  assert.equal(first?.nextValue, "ि");
  assert.equal(guided.progressFor(0, "कि", "ि", true)?.complete, 0);

  const back = guided.applyKey({
    key: "Backspace",
    targetWord: "कि",
    nextTargetWord: "जल",
    doneCount: 0,
    previousWordEnd: 0,
    oldValue: "ि",
    allowBackspaceAcrossWords: true,
  });
  assert.equal(back?.nextValue, "");

  const blocked = guided.applyKey({
    key: "Backspace",
    targetWord: "जल",
    nextTargetWord: undefined,
    doneCount: 1,
    previousWordEnd: 3,
    oldValue: "कि ",
    allowBackspaceAcrossWords: false,
  });
  assert.equal(blocked, null);
});

test("createCaret positions caret and tracks wrapping", () => {
  const props: Record<string, string> = {};
  const classes = new Set<string>();
  const paper = {
    scrollTop: 0,
    scrollHeight: 200,
    clientHeight: 100,
    clientWidth: 400,
    offsetTop: 20,
    dataset: { shape: "line" },
    getBoundingClientRect: () => ({
      left: 10,
      top: 20,
      right: 410,
      bottom: 120,
    }),
  } as unknown as HTMLElement;
  const field = { style: { left: "", top: "" } } as unknown as HTMLElement;
  const caretEl = {
    offsetHeight: 36,
    classList: {
      toggle: (name: string, force?: boolean) =>
        force ? classes.add(name) : classes.delete(name),
    },
    style: {
      transform: "",
      setProperty: (k: string, v: string) => {
        props[k] = v;
      },
    },
  } as unknown as HTMLElement;
  const partEl = {
    getBoundingClientRect: () => ({
      left: 50,
      top: 30,
      right: 70,
      bottom: 60,
      height: 30,
    }),
  } as unknown as HTMLSpanElement;
  const box = {
    element: {} as HTMLSpanElement,
    parts: [{ element: partEl, start: 0, end: 2 }],
    extra: { textContent: "" } as unknown as HTMLSpanElement,
  } satisfies WordBox;

  const caret = createCaret(
    paper,
    field,
    () => false,
    () => false,
  );
  caret.position(box, 1, caretEl);
  assert.equal(caretEl.style.transform, "translate3d(49px,7px,0)");
  assert.equal(props["--cw"], "11px");
  assert.equal(classes.has("wrap"), true);
  assert.equal(field.style.left, "49px");

  const expandedCaret = createCaret(
    paper,
    field,
    () => false,
    () => true,
  );
  field.style.left = "keep";
  expandedCaret.position(box, 1, caretEl);
  assert.equal(field.style.left, "keep");
});

test("result builds Session with mistakes and skips in-progress guided word", () => {
  const session = buildSessionResult({
    finalStats: {
      netWpm: 12,
      rawWpm: 14,
      accuracy: "90%",
      errors: 1,
      consistency: "80%",
      seconds: 30,
      wordsCompleted: 1,
    },
    words: ["जल", "कि"],
    done: [{ v: "जक", good: 1, bad: 1, end: 3 }],
    current: "ि",
    guided: true,
    last: false,
    day: 1,
    label: "Day 1 · Easy · Passages · English keys",
    series: [{ seconds: 1, netWpm: 12, rawWpm: 14 }],
    hasInProgressGuided: (i) => i === 1,
    date: "7/12/2026",
  });
  assert.equal(session.version, 2);
  assert.equal(session.mistakes.length, 1);
  assert.deepEqual(session.mistakes[0], ["जल", "ty", "जक"]);
});

test("lifecycle resets, starts, finishes, and cleans up timers", () => {
  const state: PracticeState = {
    mode: 2,
    seconds: 60,
    limit: 25,
    customText: "जल घर",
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
  const clock = createClock(60, false);
  let finishedLabel = "";
  let disposed = false;
  const lc = createPracticeLifecycle({
    state,
    clock,
    getSettings: () => ({
      material: "passages",
      level: "easy",
      guided: false,
    }),
    onForceDrillsMaterial: () => {},
    onResetGuided: () => {},
    onFieldReset: () => {},
    onResetPassage: () => {},
    onPaintInitial: () => {},
    onSetTyping: () => {},
    onCloseDialog: () => {},
    onGuidedState: () => {},
    onMessage: () => {},
    onConfig: () => {},
    onPublishStats: () => {},
    getStats: (last) => state.run.stats(clock.elapsed(), last),
    getTopicLabel: () => "Custom passage · Windows Hindi",
    hasInProgressGuided: () => false,
    onFinish: (s) => {
      finishedLabel = s.label ?? "";
    },
    onDisposeExtra: () => {
      disposed = true;
    },
  });
  lc.reset();
  assert.deepEqual(state.words, ["जल", "घर"]);
  lc.begin();
  lc.finish(true);
  assert.equal(state.ended, true);
  assert.equal(finishedLabel, "Custom passage · Windows Hindi");
  lc.dispose();
  assert.equal(lc.signal.aborted, true);
  assert.equal(disposed, true);
});

test("stats formats snapshot clock for timed and finite modes", () => {
  const timed = formatStatsSnapshot({
    raw: {
      netWpm: 20,
      rawWpm: 22,
      accuracy: "95%",
      errors: 1,
      consistency: "88%",
      seconds: 15,
      wordsCompleted: 5,
    },
    finite: false,
    totalWords: 100,
    secondsLeft: 45,
  });
  assert.equal(timed.clock, "0:45");
  assert.equal(timed.netWpm, 20);
});

test("keyboard preserves manual Shift across focus and wrong keys, and supports reset", () => {
  const prevDoc = globalThis.document;
  const makeEl = () => {
    const classes = new Set<string>();
    const el = {
      children: [] as unknown[],
      style: {} as Record<string, string>,
      title: "",
      textContent: "",
      classList: {
        add: (c: string) => classes.add(c),
        remove: (c: string) => classes.delete(c),
        has: (c: string) => classes.has(c),
      },
      append: (...args: unknown[]) => el.children.push(...args),
      replaceChildren: (...args: unknown[]) => {
        el.children = [...args];
      },
    };
    return el;
  };
  globalThis.document = {
    createElement: makeEl,
  } as unknown as Document;

  try {
    const container = makeEl();
    const kb = keyboard(container as unknown as HTMLElement, () => {});
    const baseLayer = container.children[0];

    kb.toggle();
    const shiftedLayer = container.children[0];
    assert.notEqual(shiftedLayer, baseLayer);

    // Same unshifted key on focus repaint keeps shifted layer.
    kb.highlight("d");
    assert.equal(container.children[0], shiftedLayer);

    // Wrong key (highlight("")) keeps shifted layer.
    kb.highlight("");
    assert.equal(container.children[0], shiftedLayer);

    // Changing to a new expected unshifted key returns to base layer.
    kb.highlight("f");
    assert.equal(container.children[0], baseLayer);

    // Physical Shift setShifted and reset().
    kb.setShifted(true);
    assert.equal(container.children[0], shiftedLayer);
    kb.reset();
    assert.equal(container.children[0], baseLayer);
  } finally {
    globalThis.document = prevDoc;
  }
});
