import { lessonPlan } from "./plan";
import type { Session } from "../../lib/storage/schema";
import { For, createSignal } from "solid-js";
export function Lessons(props: {
  rows: Session[];
  start: (d: number) => void;
}) {
  const [offset, set] = createSignal(0);
  return (
    <>
      <h2>Daily lessons</h2>
      <p>Aim for 95% accuracy. Every seventh day is a timed mock.</p>
      <For each={Array.from({ length: 28 }, (_, i) => offset() + i + 1)}>
        {(d) => {
          const { minutes, label, kind } = lessonPlan(d);
          return (
            <button class="btn historyRow" onClick={() => props.start(d)}>
              {props.rows.some((r) => r.day === d && r.seconds >= minutes * 60)
                ? "✓ "
                : ""}
              Day {d} · {label} · {kind} · {minutes}m
            </button>
          );
        }}
      </For>
      <button
        class="btn"
        disabled={!offset()}
        onClick={() => set(offset() - 28)}
      >
        Previous
      </button>
      <button class="btn" onClick={() => set(offset() + 28)}>
        Next 28 days →
      </button>
    </>
  );
}
