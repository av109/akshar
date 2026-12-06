import { For } from "solid-js";
import {
  faBookOpen,
  faChartLine,
  faCircleQuestion,
  faKeyboard,
} from "@fortawesome/free-solid-svg-icons";
import type { Panel } from "./PanelDialog";

export function Header(props: {
  onPractice: () => void;
  onOpenPanel: (panel: Exclude<Panel, "">) => void;
}) {
  const controls: readonly [
    string,
    typeof faKeyboard,
    Exclude<Panel, ""> | null,
  ][] = [
    ["Practice", faKeyboard, null],
    ["Daily lessons", faBookOpen, "lessons"],
    ["Progress", faChartLine, "progress"],
    ["Guide", faCircleQuestion, "guide"],
  ];

  return (
    <header class="site-header flex flex-wrap items-center py-5 md:py-7">
      <strong class="mr-7 font-sans text-3xl tracking-tight">
        <i class="rounded-lg bg-accent px-2 py-1 not-italic text-bg">अ</i>{" "}
        akshar
      </strong>
      <For each={controls}>
        {([label, icon, target]) => (
          <button
            class="btn"
            classList={{ active: label === "Practice" }}
            onClick={() =>
              target ? props.onOpenPanel(target) : props.onPractice()
            }
          >
            <svg
              aria-hidden="true"
              width="17"
              height="17"
              viewBox={"0 0 " + icon.icon[0] + " " + icon.icon[1]}
            >
              <path fill="currentColor" d={String(icon.icon[4])} />
            </svg>{" "}
            {label}
          </button>
        )}
      </For>
    </header>
  );
}
