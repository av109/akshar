import { layoutName } from "../stores/practiceSettings";
import type { HintState } from "../features/practice/types";

export function ActionBar(props: {
  hint: HintState;
  keyboardVisible: boolean;
  expanded: boolean;
  keyboardRef: (el: HTMLElement) => void;
  onRestart: () => void;
  onFresh: () => void;
  onFinish: () => void;
  onToggleShift: () => void;
  onToggleKeyboard: () => void;
  onToggleExpanded: () => void;
}) {
  return (
    <>
      <footer class="action-bar">
        <label id="hint" classList={{ "is-error": props.hint.error }}>
          {props.hint.text}
        </label>
        <button class="btn" onClick={() => props.onRestart()}>
          ↻ Restart
        </button>
        <button class="btn" onClick={() => props.onFresh()}>
          ⇄ New text
        </button>
        <button class="btn" onClick={() => props.onFinish()}>
          ✓ Finish
        </button>
      </footer>
      <footer class="action-bar">
        ⌨　{layoutName()}　
        <button class="btn" onClick={() => props.onToggleShift()}>
          ⇧ Shift
        </button>
        <button
          class="btn"
          aria-pressed={props.keyboardVisible}
          onClick={() => props.onToggleKeyboard()}
        >
          Keyboard
        </button>
        <button
          class="btn"
          aria-pressed={props.expanded}
          onClick={() => props.onToggleExpanded()}
        >
          Show / hide typed text
        </button>
      </footer>
      <aside
        id="kb"
        ref={(el) => props.keyboardRef(el)}
        hidden={!props.keyboardVisible}
      />
    </>
  );
}
