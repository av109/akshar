import { data, hindi200 } from "../lessons/material.ts";
import type { Level, Material } from "../../stores/practiceSettings.ts";
import { INITIAL_TIMED_WORDS } from "./constants.ts";
import type { TestMode } from "./types.ts";

export const MATERIAL_LABELS: Record<Material, string> = {
  passages: "Passages",
  drills: "Word drills",
  mock: "CPCT mock",
  hindi200: "Hindi 200",
};

export const LEVEL_LABELS: Record<Level, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  expert: "Expert",
};

const LEVEL_INDEX: Record<Level, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
  expert: 3,
};

export function buildWords(options: {
  material: Material;
  level: Level;
  mode: TestMode;
  limit: number;
  custom: string;
  pool?: string[];
  round: number;
  day: number;
  random?: () => number;
}): string[] {
  const { material, level, mode, limit, custom, pool, round, day } = options;
  if (mode === 2) return custom.split(" ");

  const rand = options.random ?? Math.random;
  const levelIdx = LEVEL_INDEX[level];
  const bank =
    pool ??
    (material === "hindi200"
      ? hindi200
      : material === "drills"
        ? data[levelIdx].replaceAll("।", "").split(" ")
        : data[levelIdx].split(/(?<=।) /));

  const words: string[] = [];
  const targetCount = mode ? limit : INITIAL_TIMED_WORDS;
  const shuffle = Boolean(round || day);

  while (words.length < targetCount) {
    const remaining = bank.slice();
    while (remaining.length) {
      const index = shuffle ? Math.floor(rand() * remaining.length) : 0;
      words.push(...remaining.splice(index, 1)[0].split(" "));
    }
  }
  if (mode) words.length = limit;
  return words;
}

export function formatTopicLabel(options: {
  day: number;
  mode: TestMode;
  material: Material;
  level: Level;
  guided: boolean;
}): string {
  const { day, mode, material, level, guided } = options;
  const dayPrefix = day ? `Day ${day} · ` : "";
  const sourceLabel =
    mode === 2
      ? "Custom passage"
      : material === "hindi200"
        ? MATERIAL_LABELS.hindi200
        : `${LEVEL_LABELS[level]} · ${MATERIAL_LABELS[material]}`;
  const inputLabel = guided ? "English keys" : "Windows Hindi";
  return `${dayPrefix}${sourceLabel} · ${inputLabel}`;
}
