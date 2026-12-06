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
      <footer>
        <label
          id="hint"
          style={{ color: props.hint.error ? "#ef7583" : "#a5a6a1" }}
        >
          {props.hint.text}
        </label>
        <button onClick={() => props.onRestart()}>↻ Restart</button>
        <button onClick={() => props.onFresh()}>⇄ New text</button>
        <button onClick={() => props.onFinish()}>✓ Finish</button>
      </footer>
      <footer>
        ⌨　Remington GAIL　
        <button onClick={() => props.onToggleShift()}>⇧ Shift</button>
        <button
          aria-pressed={props.keyboardVisible}
          onClick={() => props.onToggleKeyboard()}
        >
          Keyboard
        </button>
        <button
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
