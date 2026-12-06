const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let frame = 0;
export function stop() {
  cancelAnimationFrame(frame);
}
export function scroll(el: HTMLElement, target: number, smooth: boolean) {
  stop();
  if (!smooth || reduced()) {
    el.scrollTop = target;
    return;
  }
  const start = performance.now(),
    from = el.scrollTop;
  function advance(now: number) {
    const p = Math.max(0, Math.min(1, (now - start) / 125));
    el.scrollTop = from + (target - from) * (1 - (1 - p) ** 3);
    if (p < 1) frame = requestAnimationFrame(advance);
  }
  frame = requestAnimationFrame(advance);
}
export function reveal(dialog: HTMLDialogElement) {
  if (!reduced())
    dialog.animate(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 155, easing: "ease-out" },
    );
}
