import { layoutName } from "../../stores/practiceSettings";
import { For, createEffect, createSignal } from "solid-js";
import {
  practiceSettings,
  updatePracticeSettings,
  type CaretShape,
  type InputMode,
  type MotionMs,
} from "../../stores/practiceSettings";

export default function Settings(props: {
  font: string;
  size: string;
  setFont: (v: string) => void;
  setSize: (v: string) => void;
  onInputModeChange: () => void;
  onFocusField: () => void;
  onToggle?: () => void;
}) {
  const [notice, setNotice] = createSignal("");
  createEffect(() => {
    const name = props.font;
    setNotice("");
    if (name === "Mangal" || name === "Nirmala UI") {
      new FontFace("LocalCheck", 'local("' + name + '")')
        .load()
        .then(() => {
          if (props.font === name) setNotice(name + " is available locally.");
        })
        .catch(() => {
          if (props.font === name)
            setNotice(
              name +
                " could not be verified in this browser. Noto Sans Devanagari is the fallback.",
            );
        });
    }
  });
  return (
    <details class="disclosure" onToggle={() => props.onToggle?.()}>
      <summary class="disclosure-summary">
        ⌨　Hindi · {layoutName()}　⚙ Settings　⌄
      </summary>
      <div id="entry" class="settings-panel">
        Input　
        <select
          class="select"
          aria-label="Keyboard input"
          value={practiceSettings.inputMode}
          onChange={(e) => {
            updatePracticeSettings({
              inputMode: e.currentTarget.value as InputMode,
            });
            props.onInputModeChange();
          }}
        >
          <option value="windows">Windows Hindi · Remington GAIL</option>
          <option value="guided">English guided · Remington GAIL</option>
          <option value="inscript">Windows Hindi · InScript</option>
          <option value="inscript-guided">English guided · InScript</option>
        </select>{" "}
        <select
          class="select"
          aria-label="Error handling"
          value={practiceSettings.strict ? "1" : "0"}
          onChange={(e) => {
            updatePracticeSettings({ strict: e.currentTarget.value === "1" });
            props.onFocusField();
          }}
        >
          <option value="0">Allow errors</option>
          <option value="1">Correct before space</option>
        </select>
        <label>
          <input
            type="checkbox"
            checked={practiceSettings.allowSkip}
            disabled={practiceSettings.strict}
            onChange={(e) => {
              updatePracticeSettings({ allowSkip: e.currentTarget.checked });
              props.onFocusField();
            }}
          />{" "}
          Allow skipping
        </label>
        <label>
          <input
            type="checkbox"
            checked={practiceSettings.backAcrossWords}
            onChange={(e) => {
              updatePracticeSettings({
                backAcrossWords: e.currentTarget.checked,
              });
              props.onFocusField();
            }}
          />{" "}
          Backspace across words
        </label>
        <label>
          Caret{" "}
          <select
            class="select"
            value={practiceSettings.caretShape}
            onChange={(e) => {
              updatePracticeSettings({
                caretShape: e.currentTarget.value as CaretShape,
              });
              props.onFocusField();
            }}
          >
            <option value="line">Line</option>
            <option value="underline">Underline</option>
            <option value="outline">Outline</option>
            <option value="block">Block</option>
          </select>
        </label>
        <label>
          Motion{" "}
          <select
            class="select"
            value={practiceSettings.motionMs}
            onChange={(e) => {
              updatePracticeSettings({
                motionMs: e.currentTarget.value as MotionMs,
              });
              props.onFocusField();
            }}
          >
            <option value="100">Medium</option>
            <option value="85">Fast</option>
            <option value="150">Slow</option>
            <option value="0">Off</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={practiceSettings.smooth}
            onChange={(e) => {
              updatePracticeSettings({ smooth: e.currentTarget.checked });
              props.onFocusField();
            }}
          />{" "}
          Smooth scrolling
        </label>
        <label>
          <input
            type="checkbox"
            checked={practiceSettings.compact}
            onChange={(e) => {
              updatePracticeSettings({ compact: e.currentTarget.checked });
              props.onFocusField();
            }}
          />{" "}
          Fade controls while typing
        </label>
        <label>
          Hindi font{" "}
          <select
            class="select"
            value={props.font}
            onChange={(e) => props.setFont(e.currentTarget.value)}
          >
            <option value="Noto Sans Devanagari">Noto Sans Devanagari</option>
            <option value="Hind">Hind</option>
            <option value="Mukta">Mukta</option>
            <option value="Tiro Devanagari Hindi">Tiro Devanagari Hindi</option>
            <option value="Kalam">Kalam</option>
            <option value="Baloo 2">Baloo 2</option>
            <option value="Rozha One">Rozha One</option>
            <option value="Mangal">Mangal (local)</option>
            <option value="Nirmala UI">Nirmala UI (local)</option>
          </select>
        </label>
        <label>
          Size{" "}
          <select
            class="select"
            value={props.size}
            onChange={(e) => props.setSize(e.currentTarget.value)}
          >
            <For each={["26", "30", "34", "38", "42"]}>
              {(n) => <option value={n}>{n} px</option>}
            </For>
          </select>
        </label>
        <div class="fontPreview">
          <div
            lang="hi"
            style={{
              "font-family": props.font + ", Noto Sans Devanagari, sans-serif",
              "font-size": props.size + "px",
            }}
          >
            प्राकृतिक संसाधन और शिक्षा
          </div>
          <div role="status">{notice()}</div>
        </div>
      </div>
    </details>
  );
}
