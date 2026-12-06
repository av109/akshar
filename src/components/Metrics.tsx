import type { Stats } from "../features/practice/types";
export function Metrics(props: { stats: Stats; words: boolean }) {
  return (
    <article class="metrics">
      <div>
        <b>{props.stats.clock}</b>
        {props.words ? "words" : "time"}
      </div>
      <div>
        <b>{props.stats.netWpm}</b>net WPM
      </div>
      <div>
        <b>{props.stats.rawWpm}</b>raw WPM
      </div>
      <div>
        <b>{props.stats.accuracy}</b>accuracy
      </div>
      <div>
        <b>{props.stats.consistency}</b>consistency
      </div>
      <div>
        <b>{props.stats.errors}</b>errors
      </div>
    </article>
  );
}
