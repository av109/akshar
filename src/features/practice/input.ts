export type PracticeInputOptions = {
  paper: HTMLElement;
  field: HTMLTextAreaElement;
  dialog: HTMLDialogElement;
  signal: AbortSignal;
  isGuided: () => boolean;
  isEnded: () => boolean;
  isComposing: () => boolean;
  setComposing: (value: boolean) => void;
  onSchedule: () => void;
  onBegin: () => void;
  onSync: () => void;
  onComposingInput: () => void;
  onGuidedKey: (key: string) => void;
  onShift: (down: boolean) => void;
  onCapsLock: (active: boolean) => void;
  onRestart: () => void;
  onMessage: (message: string) => void;
};

export function bindPracticeInput(opts: PracticeInputOptions): void {
  const { paper, field, dialog, signal } = opts;

  document.fonts.addEventListener("loadingdone", opts.onSchedule, { signal });
  window.addEventListener("resize", opts.onSchedule, { signal });
  void document.fonts.ready.then(() => {
    if (!signal.aborted) opts.onSchedule();
  });

  paper.addEventListener("click", () => field.focus({ preventScroll: true }), {
    signal,
  });
  field.addEventListener("focus", opts.onSchedule, { signal });
  field.addEventListener(
    "compositionstart",
    () => {
      opts.setComposing(true);
      opts.onBegin();
    },
    { signal },
  );
  field.addEventListener(
    "compositionend",
    () => {
      opts.setComposing(false);
      opts.onSync();
    },
    { signal },
  );
  field.addEventListener(
    "input",
    (e) => {
      const eventComposing = e instanceof InputEvent && e.isComposing;
      if (!eventComposing && !opts.isComposing()) opts.onSync();
      else opts.onComposingInput();
    },
    { signal },
  );
  field.addEventListener(
    "beforeinput",
    (e) => {
      if (!opts.isGuided() || e.isComposing) return;
      e.preventDefault();
      if (e.inputType === "deleteContentBackward")
        opts.onGuidedKey("Backspace");
      else if (e.inputType === "insertText" && e.data) {
        for (const ch of e.data) opts.onGuidedKey(ch);
      }
    },
    { signal },
  );
  field.addEventListener(
    "paste",
    (e) => {
      e.preventDefault();
      opts.onMessage("Use Custom to paste a passage.");
    },
    { signal },
  );
  field.addEventListener("drop", (e) => e.preventDefault(), { signal });

  document.addEventListener(
    "keydown",
    (e) => {
      if (
        dialog.open ||
        opts.isEnded() ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.target === field ||
        (e.target instanceof Element &&
          e.target.matches("select,input,textarea"))
      ) {
        return;
      }
      if ((e.key.length === 1 && e.key !== " ") || e.key === "Backspace") {
        field.focus({ preventScroll: true });
      }
    },
    { capture: true, signal },
  );

  document.addEventListener(
    "keydown",
    (e) => {
      if (dialog.open || opts.isComposing() || e.isComposing) return;
      if (opts.isGuided()) opts.onCapsLock(e.getModifierState("CapsLock"));
      if (e.key === "Shift" && !e.repeat && !opts.isGuided()) {
        opts.onShift(true);
        return;
      }
      if (e.key === "Escape") return opts.onRestart();
      if (
        opts.isGuided() &&
        !opts.isEnded() &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        (e.target === field || document.activeElement === field)
      ) {
        if (e.key === "Backspace" || e.key === "Enter" || e.key.length === 1) {
          e.preventDefault();
          opts.onGuidedKey(e.key === "Enter" ? " " : e.key);
          return;
        }
      }
      if (e.target === field && !opts.isEnded()) {
        if (e.key === "Enter") {
          e.preventDefault();
          field.setRangeText(
            " ",
            field.selectionStart ?? 0,
            field.selectionEnd ?? 0,
            "end",
          );
          opts.onSync();
        } else if (
          e.key.length === 1 &&
          !e.ctrlKey &&
          !e.altKey &&
          !e.metaKey
        ) {
          opts.onBegin();
        }
      }
    },
    { signal },
  );

  document.addEventListener(
    "keyup",
    (e) => {
      if (opts.isGuided()) opts.onCapsLock(e.getModifierState("CapsLock"));
      if (e.key === "Shift" && !opts.isGuided()) opts.onShift(false);
    },
    { signal },
  );
  window.addEventListener(
    "blur",
    () => {
      if (!opts.isGuided()) opts.onShift(false);
    },
    { signal },
  );
}
