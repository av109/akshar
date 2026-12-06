import { createStore } from "solid-js/store";
import { prefs, remember, type Preferences } from "../lib/storage/preferences";

export type Material = "passages" | "drills" | "mock" | "hindi200";
export type Level = "easy" | "medium" | "hard" | "expert";
const modes = {
  "0": "windows",
  "1": "guided",
  "2": "inscript",
  "3": "inscript-guided",
} as const;
export type InputMode = (typeof modes)[keyof typeof modes];
export const isInScript = () =>
  practiceSettings.inputMode.startsWith("inscript");
export const layoutName = () => (isInScript() ? "InScript" : "Remington GAIL");
export type CaretShape = "line" | "underline" | "outline" | "block";
export type MotionMs = "100" | "85" | "150" | "0";

export const MATERIALS: readonly Material[] = [
  "passages",
  "drills",
  "mock",
  "hindi200",
];

export const LEVELS: readonly Level[] = ["easy", "medium", "hard", "expert"];

export type PracticeSettingsState = {
  material: Material;
  level: Level;
  inputMode: InputMode;
  strict: boolean;
  allowSkip: boolean;
  backAcrossWords: boolean;
  caretShape: CaretShape;
  motionMs: MotionMs;
  smooth: boolean;
  compact: boolean;
};

export const [practiceSettings, setPracticeSettings] =
  createStore<PracticeSettingsState>({
    material: prefs.material,
    level: prefs.level,
    inputMode: modes[prefs.mode],
    strict: prefs.strict,
    allowSkip: prefs.allowSkip,
    backAcrossWords: prefs.backAcrossWords,
    caretShape: prefs.shape,
    motionMs: prefs.speed,
    smooth: prefs.smooth,
    compact: prefs.compact,
  });

export function updatePracticeSettings(
  patch: Partial<PracticeSettingsState>,
): void {
  setPracticeSettings(patch);
  const prefPatch: Partial<Preferences> = {};
  if (patch.material !== undefined) prefPatch.material = patch.material;
  if (patch.level !== undefined) prefPatch.level = patch.level;
  if (patch.inputMode !== undefined)
    prefPatch.mode = (Object.keys(modes) as (keyof typeof modes)[]).find(
      (k) => modes[k] === patch.inputMode,
    )!;
  if (patch.strict !== undefined) prefPatch.strict = patch.strict;
  if (patch.allowSkip !== undefined) prefPatch.allowSkip = patch.allowSkip;
  if (patch.backAcrossWords !== undefined)
    prefPatch.backAcrossWords = patch.backAcrossWords;
  if (patch.caretShape !== undefined) prefPatch.shape = patch.caretShape;
  if (patch.motionMs !== undefined) prefPatch.speed = patch.motionMs;
  if (patch.smooth !== undefined) prefPatch.smooth = patch.smooth;
  if (patch.compact !== undefined) prefPatch.compact = patch.compact;
  if (Object.keys(prefPatch).length > 0) remember(prefPatch);
}
