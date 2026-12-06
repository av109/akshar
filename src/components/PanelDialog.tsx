import { Match, Show, Switch } from "solid-js";
import type { Session } from "../lib/storage/schema";
import { Lessons } from "../features/lessons/Lessons";
import { Review } from "../features/results/Review";
import { Progress } from "../features/results/Progress";
import Guide from "../pages/Guide";

export type Panel = "lessons" | "progress" | "guide" | "custom" | "review" | "";

export function PanelDialog(props: {
  panel: Panel;
  selected: Session | undefined;
  custom: string;
  history: Session[];
  dialogRef: (el: HTMLDialogElement) => void;
  onClose: () => void;
  onRequestClose: () => void;
  onCustomInput: (value: string) => void;
  onStartCustom: () => void;
  onStartLesson: (day: number) => void;
  onRetry: () => void;
  onDrill: (words: string[]) => void;
  onReview: (session: Session) => void;
}) {
  return (
    <dialog
      id="dlg"
      class="dialog"
      ref={(el) => props.dialogRef(el)}
      onClose={() => props.onClose()}
    >
      <button
        aria-label="Close"
        class="btn float-right"
        onClick={() => props.onRequestClose()}
      >
        ✕
      </button>
      <Switch>
        <Match when={props.panel === "guide"}>
          <Guide />
        </Match>
        <Match when={props.panel === "lessons"}>
          <Lessons rows={props.history} start={(d) => props.onStartLesson(d)} />
        </Match>
        <Match when={props.panel === "custom"}>
          <h2>Custom text</h2>
          <p>Paste a Hindi passage. The test ends at the last word.</p>
          <textarea
            class="custom-text"
            aria-label="Custom Hindi passage"
            value={props.custom}
            onInput={(e) => props.onCustomInput(e.currentTarget.value)}
          />
          <button
            class="btn active"
            disabled={!props.custom.trim()}
            onClick={() => props.onStartCustom()}
          >
            Start practice
          </button>
        </Match>
        <Match when={props.panel === "review"}>
          <Show when={props.selected} keyed>
            {(r) => (
              <Review
                r={r}
                retry={() => props.onRetry()}
                drill={props.onDrill}
              />
            )}
          </Show>
        </Match>
        <Match when={props.panel === "progress"}>
          <Progress review={props.onReview} />
        </Match>
      </Switch>
    </dialog>
  );
}
