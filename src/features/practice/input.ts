export function bindPracticeInput(options: {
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
}): void {
  const {
    paper,
    field,
    dialog,
    signal,
    isGuided,
    isEnded,
    isComposing,
    setComposing,
    onSchedule,
    onBegin,
    onSync,
    onComposingInput,
    onGuidedKey,
    onShift,
    onCapsLock,
    onRestart,
    onMessage,
  } = options;

  document.fonts.addEventListener("loadingdone", onSchedule, { signal });
  window.addEventListener("resize", onSchedule, { signal });
  void document.fonts.ready.then(() => {
    if (!signal.aborted) onSchedule();
  });

  paper.addEventListener("click", () => field.focus({ preventScroll: true }), {
    signal,
  });
  field.addEventListener("focus", onSchedule, { signal });
  field.addEventListener(
    "compositionstart",
    () => {
      setComposing(true);
      onBegin();
    },
    { signal },
  );
  field.addEventListener(
    "compositionend",
    () => {
      setComposing(false);
      onSync();
    },
    { signal },
  );
  field.addEventListener(
    "input",
    (e) => {
      const eventComposing = e instanceof InputEvent && e.isComposing;
      if (!eventComposing && !isComposing()) onSync();
      else onComposingInput();
    },
    { signal },
  );
  field.addEventListener(
    "beforeinput",
    (e) => {
      if (!isGuided() || e.isComposing) return;
      e.preventDefault();
      if (e.inputType === "deleteContentBackward") onGuidedKey("Backspace");
      else if (e.inputType === "insertText" && e.data) {
        for (const ch of e.data) onGuidedKey(ch);
      }
    },
    { signal },
  );
  field.addEventListener(
    "paste",
    (e) => {
      e.preventDefault();
      onMessage("Use Custom to paste a passage.");
    },
    { signal },
  );
  field.addEventListener("drop", (e) => e.preventDefault(), { signal });

  document.addEventListener(
    "keydown",
    (e) => {
      if (
        dialog.open ||
        isEnded() ||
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
      if (dialog.open || isComposing() || e.isComposing) return;
      if (isGuided()) onCapsLock(e.getModifierState("CapsLock"));
      if (e.key === "Shift" && !e.repeat && !isGuided()) {
        onShift(true);
        return;
      }
      if (e.key === "Escape") {
        onRestart();
        return;
      }
      if (
        isGuided() &&
        !isEnded() &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        (e.target === field || document.activeElement === field)
      ) {
        if (e.key === "Backspace" || e.key === "Enter" || e.key.length === 1) {
          e.preventDefault();
          onGuidedKey(e.key === "Enter" ? " " : e.key);
          return;
        }
      }
      if (e.target === field && !isEnded()) {
        if (e.key === "Enter") {
          e.preventDefault();
          field.setRangeText(
            " ",
            field.selectionStart ?? 0,
            field.selectionEnd ?? 0,
            "end",
          );
          onSync();
        } else if (
          e.key.length === 1 &&
          !e.ctrlKey &&
          !e.altKey &&
          !e.metaKey
        ) {
          onBegin();
        }
      }
    },
    { signal },
  );

  document.addEventListener(
    "keyup",
    (e) => {
      if (isGuided()) onCapsLock(e.getModifierState("CapsLock"));
      if (e.key === "Shift" && !isGuided()) onShift(false);
    },
    { signal },
  );
  window.addEventListener(
    "blur",
    () => {
      if (!isGuided()) onShift(false);
    },
    { signal },
  );
}
