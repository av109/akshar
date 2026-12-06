import { practiceSettings } from "../stores/practiceSettings";

export function PracticeSurface(props: {
  message: string;
  font: string;
  size: string;
  paperRef: (el: HTMLDivElement) => void;
  fieldRef: (el: HTMLTextAreaElement) => void;
}) {
  return (
    <>
      <label id="msg" role="status">
        {props.message}
      </label>
      <div
        id="paper"
        ref={(el) => props.paperRef(el)}
        data-shape={practiceSettings.caretShape}
        lang="hi"
        style={{
          "font-family": props.font + ", Noto Sans Devanagari, sans-serif",
          "font-size": props.size + "px",
        }}
      />
      <textarea
        ref={(el) => props.fieldRef(el)}
        style={{
          "font-family": props.font + ", Noto Sans Devanagari, sans-serif",
        }}
        id="field"
        rows={2}
        lang="hi"
        spellcheck={false}
        autocomplete="off"
        aria-label="Hindi typing area"
        placeholder="यहाँ टाइप करें…"
      />
    </>
  );
}
