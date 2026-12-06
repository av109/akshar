import {
  rows,
  up,
  layout,
  key,
  upper,
} from "../features/typing-engine/layout.ts";

export function keyboard(container: HTMLElement, press: (key: string) => void) {
  let displayed = layout;
  const buttons = new Map<string, HTMLButtonElement>();
  const layers = [rows, up].map((layerRows) => {
    const layer = document.createElement("div");
    for (const row of [...layerRows, " "]) {
      const line = document.createElement("div");
      for (const k of row) {
        const b = document.createElement("button"),
          caption = document.createElement("small");
        b.title = key(k);
        caption.textContent = k;
        b.append(caption, k === " " ? "Space" : layout.map[k]);
        if (k === " ") b.style.width = "36%";
        b.onclick = () => {
          manual = false;
          press(k);
        };
        line.append(b);
        buttons.set(k === " " && layerRows === up ? "shiftSpace" : k, b);
      }
      layer.append(line);
    }
    return layer;
  });
  let shifted = false,
    manual = false,
    lastKey: string | undefined,
    active: HTMLButtonElement | undefined;
  function show(s: boolean) {
    shifted = s;
    container.replaceChildren(layers[Number(s)]);
  }
  show(false);
  return {
    toggle: () => {
      manual = true;
      show(!shifted);
    },
    setShifted(next: boolean) {
      if (next !== shifted) show(next);
    },
    reset() {
      if (displayed !== layout) {
        displayed = layout;
        for (const [k, b] of buttons)
          if (k !== " " && k !== "shiftSpace")
            b.lastChild!.textContent = layout.map[k];
      }
      manual = false;
      lastKey = undefined;
      active?.classList.remove("lit");
      active = undefined;
      show(false);
    },
    highlight(k: string) {
      if (k && lastKey !== undefined && k !== lastKey) manual = false;
      if (k) lastKey = k;
      if (k && !manual && upper(k) !== shifted) show(!shifted);
      const next = buttons.get(k === " " && shifted ? "shiftSpace" : k);
      if (next === active) return;
      active?.classList.remove("lit");
      next?.classList.add("lit");
      active = next;
    },
  };
}
