import { createCaret } from "../../components/caret.ts";
import {
  appendWords,
  paintWord,
  type WordBox,
} from "../../components/passage.ts";
import * as motion from "../../components/motion.ts";
import { key, layout } from "../typing-engine/layout.ts";
import { score, units } from "../typing-engine/scoring.ts";
import { WORD_BUFFER } from "./constants.ts";
import type { HintState } from "./types.ts";

/** Toggles a CSS state class on `document.body` from a single helper. */
export function setBodyClass(className: string, active: boolean): void {
  document.body.classList.toggle(className, active);
}

/** Reads a CSS state class on `document.body` from a single helper. */
export function hasBodyClass(className: string): boolean {
  return document.body.classList.contains(className);
}

export function createRenderer(options: {
  paper: HTMLElement;
  field: HTMLTextAreaElement;
  isSmooth: () => boolean;
  onHint: (hint: HintState) => void;
  highlightKey: (k: string) => void;
  getState: () => {
    words: string[];
    doneCount: number;
    current: string;
    oldValue: string;
    guided: boolean;
    composing: boolean;
    typedKeysForCurrent: string;
    progress: ReturnType<
      import("./guided.ts").GuidedInputController["progressFor"]
    >;
  };
}) {
  const { paper, field, onHint, highlightKey, getState } = options;
  const segmenter = new Intl.Segmenter("hi", { granularity: "grapheme" });
  const cursor = createCaret(paper, field, options.isSmooth, () =>
    hasBodyClass("expanded"),
  );

  let boxes: WordBox[] = [];
  let caretEl: HTMLDivElement | null = null;
  let frame = 0;

  function paint(
    index: number,
    value: string,
    closed: boolean,
    progress: ReturnType<
      import("./guided.ts").GuidedInputController["progressFor"]
    >,
  ) {
    const { words, doneCount, current } = getState();
    paintWord(
      boxes[index],
      words[index],
      value,
      closed,
      !closed && index === doneCount && value === current ? progress : null,
    );
  }

  function position() {
    const {
      words,
      doneCount,
      current,
      oldValue,
      guided,
      composing,
      typedKeysForCurrent,
      progress,
    } = getState();
    const box = boxes[doneCount];
    if (!box || !caretEl) return;

    cursor.position(box, progress?.position ?? units(current).length, caretEl);

    const target = words[doneCount];
    const next = guided
      ? layout.nextKey(target, current, typedKeysForCurrent)
      : "";
    if (guided) highlightKey(next);

    const currentBad = score(target, current, false).bad > 0;
    const hintText = composing
      ? current
      : guided
        ? (current ? current + "　·　" : "") +
          (next ? "Next · " + key(next) : "Check this word · Backspace")
        : !oldValue
          ? "Click the passage and start typing"
          : currentBad
            ? "Typed · " + current
            : "";

    onHint({
      text: hintText,
      error: !progress && currentBad,
    });
  }

  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(position);
  }

  function resetPassage(words: string[]) {
    motion.stop();
    cancelAnimationFrame(frame);
    cursor.reset();
    paper.replaceChildren();
    boxes = [];
    caretEl = document.createElement("div");
    caretEl.id = "cursor";
    paper.append(caretEl);
    appendWords(paper, words, boxes, segmenter);
    paper.scrollTop = 0;
    highlightKey("");
  }

  function ensureWordBuffer(words: string[], doneCount: number) {
    while (
      doneCount + WORD_BUFFER >= boxes.length &&
      boxes.length < words.length
    ) {
      appendWords(paper, words, boxes, segmenter);
    }
  }

  function dispose() {
    cancelAnimationFrame(frame);
    motion.stop();
  }

  return {
    paint,
    position,
    schedule,
    resetPassage,
    ensureWordBuffer,
    dispose,
  };
}
