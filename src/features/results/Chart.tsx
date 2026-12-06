import { createEffect, onCleanup, createSignal, Show } from "solid-js";
import type { Session } from "../../lib/storage/schema";
export function Chart(props: { rows: Session[]; single: boolean }) {
  let canvas!: HTMLCanvasElement;
  const [failed, setFailed] = createSignal(false);
  const title = () =>
    props.single
      ? "Average speed over time"
      : "Last 30 sessions · oldest to newest";
  createEffect(() => {
    const rows = props.rows,
      single = props.single;
    let disposed = false,
      chart: { destroy: () => void } | undefined;
    onCleanup(() => {
      disposed = true;
      chart?.destroy();
    });
    void import("./charts")
      .then(({ plot }) => {
        if (!disposed) chart = plot(canvas, rows, single);
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
  });
  return (
    <>
      <h3 class="mt-6 text-sm font-medium">{title()}</h3>
      <Show
        when={!failed()}
        fallback="Chart unavailable. Scores are still available."
      >
        <div class="relative h-56">
          <canvas
            ref={(el) => {
              canvas = el;
            }}
            role="img"
            aria-label={title()}
          />
        </div>
      </Show>
    </>
  );
}
