import { layout } from "../typing-engine/layout.ts";

type PartialResult = ReturnType<typeof layout.partialProgress>;

export class GuidedInputController {
  private typedKeys: string[] = [""];
  private cache: {
    raw: string;
    target: string;
    current: string;
    result: PartialResult;
  } | null = null;

  reset(): void {
    this.typedKeys = [""];
    this.cache = null;
  }

  keysFor(wordIndex: number): string {
    return this.typedKeys[wordIndex] || "";
  }

  trim(doneCount: number): void {
    if (this.typedKeys.length > doneCount + 1) {
      this.typedKeys.length = doneCount + 1;
    }
  }

  progressFor(
    wordIndex: number,
    targetWord: string | undefined,
    current: string,
    active: boolean,
  ): PartialResult {
    if (!active || targetWord === undefined) return null;
    const raw = this.typedKeys[wordIndex];
    if (
      this.cache &&
      this.cache.raw === raw &&
      this.cache.target === targetWord &&
      this.cache.current === current
    ) {
      return this.cache.result;
    }
    const result = layout.partialProgress(targetWord, raw, current);
    this.cache = { raw, target: targetWord, current, result };
    return result;
  }

  applyKey(params: {
    key: string;
    targetWord: string | undefined;
    nextTargetWord: string | undefined;
    doneCount: number;
    previousWordEnd: number;
    oldValue: string;
    allowBackspaceAcrossWords: boolean;
  }): { nextValue: string } | null {
    const {
      key,
      targetWord,
      nextTargetWord,
      doneCount,
      previousWordEnd,
      oldValue,
      allowBackspaceAcrossWords,
    } = params;
    let index = doneCount;

    if (key === "Backspace") {
      if (this.typedKeys[index]) {
        this.typedKeys[index] = Array.from(this.typedKeys[index])
          .slice(0, -1)
          .join("");
      } else if (index && allowBackspaceAcrossWords) {
        this.typedKeys.pop();
        index--;
      } else {
        return null;
      }
    } else if (key === " ") {
      this.typedKeys.push("");
      index++;
    } else {
      this.typedKeys[index] = (this.typedKeys[index] || "") + key;
    }

    const prefix = oldValue.slice(0, previousWordEnd);
    const activeTarget = index === doneCount ? targetWord : nextTargetWord;
    const nextValue =
      key === " "
        ? oldValue + " "
        : prefix +
          layout.decode(this.typedKeys[index] || "", activeTarget ?? "");

    return { nextValue };
  }
}
