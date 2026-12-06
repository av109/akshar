import { rows, up, map, key, upper } from "../features/typing-engine/gail";
export function keyboard(container: HTMLElement, press: (key: string) => void) {
  const buttons = new Map<string, HTMLButtonElement>();
  const layers = [rows, up].map((layout) => {
    const layer = document.createElement("div");
    for (const row of [...layout, " "]) {
      const line = document.createElement("div");
      for (const k of row) {
        const b = document.createElement("button"),
          caption = document.createElement("small");
        b.title = key(k);
        caption.textContent = k;
        b.append(caption, k === " " ? "Space" : map[k]);
        if (k === " ") b.style.width = "36%";
        b.onclick = () => press(k);
        line.append(b);
        buttons.set(k === " " && layout === up ? "shiftSpace" : k, b);
      }
      layer.append(line);
    }
    return layer;
  });
  let shifted = false,
    active: HTMLButtonElement | undefined;
  function show(s: boolean) {
    shifted = s;
    container.replaceChildren(layers[Number(s)]);
  }
  show(false);
  return {
    toggle: () => show(!shifted),
    highlight(k: string) {
      if (upper(k) !== shifted) show(!shifted);
      const next = buttons.get(k === " " && shifted ? "shiftSpace" : k);
      if (next === active) return;
      active?.classList.remove("lit");
      next?.classList.add("lit");
      active = next;
    },
  };
}
