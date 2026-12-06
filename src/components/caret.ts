import * as motion from "./motion.ts";
import type { WordBox } from "./passage.ts";
import {
  DEFAULT_CARET_HEIGHT,
  LINE_HEIGHT,
  MAX_FIELD_OFFSET,
} from "../features/practice/constants.ts";

export function createCaret(
  paper: HTMLElement,
  field: HTMLElement,
  isSmooth: () => boolean,
  isExpanded: () => boolean = () =>
    document.body.classList.contains("expanded"),
) {
  let lastLine = -1;
  let scrollGoal = 0;

  function lineHeight(): number {
    if (typeof getComputedStyle === "function") {
      const parsed = parseFloat(
        getComputedStyle(paper).getPropertyValue("--line-height-passage"),
      );
      if (parsed > 0) return parsed;
    }
    return LINE_HEIGHT;
  }

  function movePage(y: number): void {
    scrollGoal = Math.min(
      y,
      Math.max(0, paper.scrollHeight - paper.clientHeight),
    );
    motion.scroll(paper, scrollGoal, isSmooth());
  }

  return {
    reset(): void {
      lastLine = -1;
      scrollGoal = 0;
    },
    position(box: WordBox, unitOffset: number, caret: HTMLElement): void {
      const targetEl = box.extra.textContent
        ? box.extra
        : (box.parts.find((part) => part.end > unitOffset)?.element ??
          box.parts.at(-1)?.element);
      if (!targetEl) return;

      let rect = targetEl.getBoundingClientRect();
      const paperRect = paper.getBoundingClientRect();
      if (targetEl === box.extra && targetEl.getClientRects) {
        const lines = targetEl.getClientRects();
        rect = lines[lines.length - 1] || rect;
      }

      const lh = lineHeight();
      const height = caret.offsetHeight || DEFAULT_CARET_HEIGHT;
      const top =
        rect.top - paperRect.top + paper.scrollTop + (rect.height - height) / 2;
      const line = Math.max(0, Math.floor((top + height / 2) / lh));
      caret.classList.toggle("wrap", line !== lastLine);
      lastLine = line;

      const part = box.parts.find((v) => v.end > unitOffset);
      const fraction = part
        ? Math.max(0, (unitOffset - part.start) / (part.end - part.start))
        : 1;
      const x = Math.max(
        0,
        rect.left + (rect.right - rect.left) * fraction - paperRect.left - 1,
      );
      caret.style.setProperty(
        "--cw",
        Math.max(11, part ? (rect.right - rect.left) * (1 - fraction) : 13) +
          "px",
      );

      const y =
        paper.dataset.shape === "underline"
          ? rect.bottom - paperRect.top + paper.scrollTop - 2
          : top;
      caret.style.transform = `translate3d(${x}px,${y}px,0)`;

      if (
        line * lh >= scrollGoal + paper.clientHeight ||
        line * lh < scrollGoal
      ) {
        movePage(Math.max(0, (line - 1) * lh));
      }

      if (!isExpanded()) {
        field.style.left = Math.min(x, paper.clientWidth - 4) + "px";
        field.style.top =
          paper.offsetTop +
          Math.min(MAX_FIELD_OFFSET, Math.max(0, top - scrollGoal)) +
          "px";
      }
    },
  };
}
