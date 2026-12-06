import type { Session } from "../../lib/storage/schema";
import { For, Show } from "solid-js";
import { Cloud } from "../settings/Cloud";
import { history, backup } from "../../stores/history";
import { Chart } from "./Chart";
export function Progress(props: { review: (r: Session) => void }) {
  return (
    <>
      <h2>Your progress</h2>
      <Cloud />
      <Show
        when={history().length}
        fallback={<p>Finish a session to see your history here.</p>}
      >
        <div class="grid grid-cols-2 gap-3">
          <div class="metric">
            Best speed<b>{Math.max(...history().map((r) => r.netWpm))} WPM</b>
          </div>
          <div class="metric">
            Sessions<b>{history().length}</b>
          </div>
        </div>
        <Show when={history()} keyed>
          {(list) => <Chart rows={list} single={false} />}
        </Show>
        <button class="btn" onClick={backup}>
          Download history ↓
        </button>
        <p>Select a session to review mistakes.</p>
        <For each={history()}>
          {(r) => (
            <button class="btn historyRow" onClick={() => props.review(r)}>
              {r.date} · {r.netWpm} WPM · {r.accuracy}
            </button>
          )}
        </For>
      </Show>
    </>
  );
}
