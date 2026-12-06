import type { Session } from "../../lib/storage/schema";
import { Show, For } from "solid-js";
import { Chart } from "./Chart";
export function Review(props: {
  r: Session;
  retry: () => void;
  drill: (words: string[]) => void;
}) {
  return (
    <>
      <h2>Session review</h2>
      {props.r.label}
      <p>
        <b>{props.r.netWpm} net WPM</b>　{props.r.rawWpm ?? "—"} raw WPM
      </p>
      {props.r.accuracy} accuracy · {props.r.consistency ?? "—"} consistency
      <br />
      {props.r.wordsCompleted} words · {props.r.seconds} seconds ·{" "}
      {props.r.errors ?? props.r.mistakes.length} errors
      <Show when={props.r.series?.length > 0}>
        <Chart single rows={[props.r]} />
      </Show>
      <p>
        <button class="btn" onClick={() => props.retry()}>
          Restart current test
        </button>
        <Show when={props.r.mistakes.length}>
          <button
            class="btn active"
            onClick={() =>
              props.drill([...new Set(props.r.mistakes.map((x) => x[0]))])
            }
          >
            Drill missed words
          </button>
        </Show>
      </p>
      <Show when={props.r.mistakes.length} fallback="No remaining errors.">
        <p>Expected → typed</p>
        <For each={props.r.mistakes}>
          {([x, y, z]) => (
            <div>
              {x}
              {props.r.guide ? " (" + y + ")" : ""} → {z}
            </div>
          )}
        </For>
      </Show>
    </>
  );
}
