import { For, Show } from "solid-js";
import {
  LEVEL_LABELS,
  MATERIAL_LABELS,
} from "../features/practice/passageText";
import {
  LEVELS,
  MATERIALS,
  practiceSettings,
  type Level,
  type Material,
} from "../stores/practiceSettings";
import type { Config, TestMode } from "../features/practice/types";

export function TestControls(props: {
  config: Config;
  custom: () => void;
  choose: (mode: TestMode) => void;
  size: (amount: number) => void;
  setMaterial: (material: Material) => void;
  setLevel: (level: Level) => void;
}) {
  const mode = () => props.config.mode;
  return (
    <section class="toolbar">
      <For each={["Timed", "Words", "Custom"]}>
        {(name, i) => (
          <button
            class="btn"
            classList={{ selected: mode() === i() }}
            aria-pressed={mode() === i()}
            onClick={() =>
              i() === 2 ? props.custom() : props.choose(i() as TestMode)
            }
          >
            {name}
          </button>
        )}
      </For>
      <select
        class="select"
        aria-label="Practice material"
        hidden={mode() === 2}
        value={practiceSettings.material}
        onChange={(e) => props.setMaterial(e.currentTarget.value as Material)}
      >
        <For each={MATERIALS}>
          {(material) => (
            <option value={material}>{MATERIAL_LABELS[material]}</option>
          )}
        </For>
      </select>
      <select
        class="select"
        aria-label="Difficulty"
        hidden={mode() === 2 || practiceSettings.material === "hindi200"}
        value={practiceSettings.level}
        onChange={(e) => props.setLevel(e.currentTarget.value as Level)}
      >
        <For each={LEVELS}>
          {(level) => <option value={level}>{LEVEL_LABELS[level]}</option>}
        </For>
      </select>
      <Show when={mode() !== 2}>
        <div id="times" class="toolbar-times">
          <For
            each={mode() ? [10, 25, 50, 100] : [15, 30, 60, 120, 300, 600, 900]}
          >
            {(n) => (
              <button
                class="btn"
                classList={{ active: props.config.amount === n }}
                aria-pressed={props.config.amount === n}
                onClick={() => props.size(n)}
              >
                {mode() ? n : n <= 120 ? n + "s" : n / 60 + "m"}
              </button>
            )}
          </For>
        </div>
      </Show>
    </section>
  );
}
