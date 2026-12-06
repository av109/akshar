import { createEffect, createSignal, onCleanup, onMount } from "solid-js";
import { TestControls } from "../components/TestControls";
import { Metrics } from "../components/Metrics";
import { Header } from "../components/Header";
import { PracticeSurface } from "../components/PracticeSurface";
import { ActionBar } from "../components/ActionBar";
import { PanelDialog, type Panel } from "../components/PanelDialog";
import {
  mountTrainer,
  type Config,
  type HintState,
  type Stats,
} from "../features/practice/trainer";
import { practiceSettings } from "../stores/practiceSettings";
import { setBodyClass } from "../features/practice/renderer";
import { ensureHistory, record, history, notice } from "../stores/history";
import { prefs, remember, type Preferences } from "../lib/storage/preferences";
import { reveal } from "../components/motion";
import type { Session } from "../lib/storage/schema";
import Settings from "../features/settings/Settings";

export function App() {
  let engine: ReturnType<typeof mountTrainer>,
    dialog!: HTMLDialogElement,
    paperEl!: HTMLDivElement,
    fieldEl!: HTMLTextAreaElement,
    keyboardEl!: HTMLElement;

  const [panel, setPanel] = createSignal<Panel>(""),
    [selected, select] = createSignal<Session>(),
    [custom, setCustom] = createSignal(""),
    [keyboard, setKeyboard] = createSignal(false),
    [expanded, setExpanded] = createSignal(false),
    [message, setMessage] = createSignal(""),
    [hint, setHint] = createSignal<HintState>({ text: "", error: false });
  const [font, setFont] = createSignal<string>(prefs.font),
    [size, setSize] = createSignal<string>(prefs.size);
  const [config, setConfig] = createSignal<Config>({ mode: 0, amount: 60 });
  const [stats, setStats] = createSignal<Stats>({
    clock: "1:00",
    netWpm: 0,
    rawWpm: 0,
    accuracy: "—",
    consistency: "—",
    errors: 0,
  });

  function open(p: Panel) {
    if (p === "progress" || p === "lessons") void ensureHistory();
    setPanel(p);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    reveal(dialog);
  }

  function review(r: Session) {
    select(r);
    open("review");
  }

  onMount(() => {
    engine = mountTrainer({
      els: {
        paper: paperEl,
        field: fieldEl,
        kb: keyboardEl,
        dialog,
      },
      callbacks: {
        guided: setKeyboard,
        stats: setStats,
        config: setConfig,
        custom: (s) => {
          setCustom(s);
          open("custom");
        },
        finish: (r) => {
          void record(r);
          review(r);
        },
        message: setMessage,
        hint: setHint,
      },
    });
  });

  onCleanup(() => engine?.dispose());

  createEffect(() => {
    remember({
      font: font() as Preferences["font"],
      size: size() as Preferences["size"],
    });
    document.documentElement.style.setProperty(
      "--speed",
      practiceSettings.motionMs + "ms",
    );
    setBodyClass("compact", practiceSettings.compact);
    engine?.schedule();
  });

  createEffect(() => setBodyClass("expanded", expanded()));

  const mode = () => config().mode;

  return (
    <>
      <Header onPractice={() => engine.reset()} onOpenPanel={(p) => open(p)} />
      <main class="relative mx-auto mt-[clamp(24px,7vh,90px)] mb-9">
        <TestControls
          config={config()}
          custom={() => open("custom")}
          choose={(n) => engine.choose(n)}
          size={(n) => engine.size(n)}
          setMaterial={(m) => engine.setMaterial(m)}
          setLevel={(l) => engine.setLevel(l)}
        />
        <Settings
          font={font()}
          size={size()}
          setFont={(value) => {
            setFont(value);
            engine.focus();
          }}
          setSize={(value) => {
            setSize(value);
            engine.focus();
          }}
          onInputModeChange={() => engine.restart()}
          onFocusField={() => engine.focus()}
          onToggle={() => engine?.schedule()}
        />
        <Metrics stats={stats()} words={mode() !== 0} />
        <PracticeSurface
          message={message()}
          font={font()}
          size={size()}
          paperRef={(el) => {
            paperEl = el;
          }}
          fieldRef={(el) => {
            fieldEl = el;
          }}
        />
        <ActionBar
          hint={hint()}
          keyboardVisible={keyboard()}
          expanded={expanded()}
          keyboardRef={(el) => {
            keyboardEl = el;
          }}
          onRestart={() => engine.restart()}
          onFresh={() => engine.fresh()}
          onFinish={() => engine.finish()}
          onToggleShift={() => {
            setKeyboard(true);
            engine.toggleShift();
            engine.focus();
          }}
          onToggleKeyboard={() => {
            setKeyboard(!keyboard());
            engine.focus();
          }}
          onToggleExpanded={() => {
            setExpanded(!expanded());
            engine.focus();
          }}
        />
      </main>
      <div class="text-center text-accent" role="status">
        {notice()}
      </div>
      <div id="credit" class="credit py-6 text-center text-xs text-muted">
        Akshar · adapted from{" "}
        <a href="https://github.com/monkeytypegame/monkeytype">Monkeytype</a> ·{" "}
        <a href="./NOTICE.txt">Credits</a> · <a href="./LICENSE.txt">GPL v3</a>{" "}
        ·{" "}
        <a href="./akshar-source.zip" download="akshar-source.zip">
          Download source
        </a>
      </div>
      <PanelDialog
        panel={panel()}
        selected={selected()}
        custom={custom()}
        history={history()}
        dialogRef={(el) => {
          dialog = el;
        }}
        onClose={() => {
          if (!dialog.open) {
            setPanel("");
            engine.focus();
          }
        }}
        onRequestClose={() => dialog.close()}
        onCustomInput={setCustom}
        onStartCustom={() => engine.useCustom(custom())}
        onStartLesson={(d) => engine.lesson(d)}
        onRetry={() => engine.restart()}
        onDrill={(words) => engine.reset(words)}
        onReview={review}
      />
    </>
  );
}
