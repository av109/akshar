import { practiceSettings } from "../../stores/practiceSettings.ts";
import type { createClock } from "./clock.ts";
import type { GuidedInputController } from "./guided.ts";
import type { createRenderer } from "./renderer.ts";
import type { PracticeState } from "./types.ts";

export function createEditSync(options: {
  state: PracticeState;
  field: HTMLTextAreaElement;
  dialog: HTMLDialogElement;
  clock: ReturnType<typeof createClock>;
  guidedInput: GuidedInputController;
  renderer: ReturnType<typeof createRenderer>;
  onBegin: () => void;
  onFinish: (last: boolean) => void;
  onMessage: (message: string) => void;
}) {
  const { state, field, dialog, clock, guidedInput, renderer } = options;
  const progress = (index: number, value: string) =>
    guidedInput.progressFor(index, state.words[index], value, state.guided);

  function sync() {
    if (state.ended || state.composing) return;
    if (state.mode === 0 && clock.elapsed() >= state.seconds) {
      return options.onFinish(false);
    }
    options.onBegin();
    const change = state.run.edit(field.value, clock.elapsed(), {
      strict: practiceSettings.strict,
      skip: practiceSettings.allowSkip,
      back: practiceSettings.backAcrossWords,
    });
    options.onMessage(change.message);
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
    if (change.finished) options.onFinish(true);
  }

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

  return { sync, handleGuidedKey, progress };
}
