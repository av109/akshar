import type { Session } from "../../lib/storage/schema.ts";
import type { SessionEngine } from "../typing-engine/session.ts";

export type TestMode = 0 | 1 | 2;

export type PracticeState = {
  mode: TestMode;
  seconds: number;
  limit: number;
  customText: string;
  words: string[];
  day: number;
  ended: boolean;
  run: SessionEngine;
  current: string;
  oldValue: string;
  composing: boolean;
  round: number;
  guided: boolean;
};

export type Stats = {
  clock: string;
  netWpm: number;
  rawWpm: number;
  accuracy: string;
  consistency: string;
  errors: number;
};

export type Config = {
  mode: TestMode;
  amount: number;
};

export type HintState = {
  text: string;
  error: boolean;
};

export type TrainerElements = {
  paper: HTMLElement;
  field: HTMLTextAreaElement;
  kb: HTMLElement;
  dialog: HTMLDialogElement;
  hint?: HTMLElement;
  msg?: HTMLElement;
  topic?: HTMLElement;
};

export type TrainerCallbacks = {
  guided: (active: boolean) => void;
  stats: (s: Stats) => void;
  config: (c: Config) => void;
  custom: (s: string) => void;
  finish: (r: Session) => void;
  message: (msg: string) => void;
  hint: (h: HintState) => void;
};

export type TrainerOptions = {
  els: TrainerElements;
  callbacks: TrainerCallbacks;
};
