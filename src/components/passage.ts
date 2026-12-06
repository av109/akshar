import { units, score } from "../features/typing-engine/scoring.ts";

export type WordPart = {
  element: HTMLSpanElement;
  start: number;
  end: number;
};

export type WordBox = {
  element: HTMLSpanElement;
  parts: WordPart[];
  extra: HTMLSpanElement;
};

export type WordPartLike = {
  element: { className: string };
  start: number;
  end: number;
};

export type WordBoxLike = {
  element: { classList: { toggle(token: string, force?: boolean): void } };
  parts: WordPartLike[];
  extra: { textContent: string | null };
};

export type PartialUnitProgress = {
  complete: number;
  position: number;
};

export function appendWords(
  paper: HTMLElement,
  words: string[],
  boxes: WordBox[],
  segmenter: Intl.Segmenter,
  batchSize = 120,
): void {
  const fragment = document.createDocumentFragment();
  const limit = Math.min(words.length, boxes.length + batchSize);
  for (let i = boxes.length; i < limit; i++) {
    const wordEl = document.createElement("span");
    wordEl.className = "word";
    const parts: WordPart[] = [];
    let offset = 0;
    for (const { segment } of segmenter.segment(words[i])) {
      const unitEl = document.createElement("span");
      unitEl.className = "unit";
      unitEl.textContent = segment;
      wordEl.append(unitEl);
      const length = units(segment).length;
      parts.push({ element: unitEl, start: offset, end: offset + length });
      offset += length;
    }
    const extra = document.createElement("span");
    extra.className = "surplus";
    wordEl.append(extra);
    boxes.push({ element: wordEl, parts, extra });
    fragment.append(wordEl, " ");
  }
  paper.append(fragment);
}

export function paintWord(
  box: WordBoxLike | undefined,
  target: string,
  typed: string,
  closed: boolean,
  partial: PartialUnitProgress | null,
): void {
  if (!box) return;
  const expected = units(target);
  const actual = partial ? expected.slice(0, partial.complete) : units(typed);
  // A correct guided key can advance inside a syllable before Unicode output settles.
  const position = partial?.position ?? actual.length;
  box.element.classList.toggle(
    "missed",
    closed && score(target, typed, true).bad > 0,
  );
  const surplus = actual.slice(expected.length).join("");
  if (box.extra.textContent !== surplus) box.extra.textContent = surplus;
  for (const { element, start, end } of box.parts) {
    const compareEnd = Math.min(end, actual.length);
    let wrong = false;
    for (let k = start; k < compareEnd; k++) {
      if (expected[k] !== actual[k]) wrong = true;
    }
    element.className =
      "unit " +
      (wrong || (closed && actual.length < end)
        ? "err"
        : actual.length >= end
          ? "ok"
          : position > start
            ? "partial"
            : "");
  }
}
