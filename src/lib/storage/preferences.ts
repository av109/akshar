const defaults = {
  version: 1 as const,
  font: "Noto Sans Devanagari" as const,
  size: "34" as const,
  mode: "0" as const,
  shape: "line" as const,
  speed: "100" as const,
  smooth: true,
  compact: true,
  material: "passages" as const,
  level: "easy" as const,
  strict: false,
  allowSkip: false,
  backAcrossWords: true,
};

const choices = {
  version: [1],
  font: [
    "Noto Sans Devanagari",
    "Mangal",
    "Nirmala UI",
    "Hind",
    "Mukta",
    "Kalam",
    "Baloo 2",
    "Rozha One",
    "Tiro Devanagari Hindi",
  ],
  size: ["26", "30", "34", "38", "42"],
  mode: ["0", "1", "2", "3"],
  shape: ["line", "underline", "outline", "block"],
  speed: ["0", "85", "100", "150"],
  smooth: [true, false],
  compact: [true, false],
  material: ["passages", "drills", "mock", "hindi200"],
  level: ["easy", "medium", "hard", "expert"],
  strict: [true, false],
  allowSkip: [true, false],
  backAcrossWords: [true, false],
} as const;
export type Preferences = {
  -readonly [K in keyof typeof choices]: (typeof choices)[K][number];
};
function validate(input: unknown): Preferences | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const values: Record<string, unknown> = {
    material: defaults.material,
    level: defaults.level,
    strict: defaults.strict,
    allowSkip: defaults.allowSkip,
    backAcrossWords: defaults.backAcrossWords,
    ...input,
  };
  const clean: Record<string, unknown> = {};
  for (const [key, allowed] of Object.entries(choices)) {
    if (!(allowed as readonly unknown[]).includes(values[key])) return null;
    clean[key] = values[key];
  }
  return clean as Preferences;
}

let writable = true;

export function parsePreferences(
  raw: string | null,
  legacyStorage?: Partial<Record<string, string>>,
): { data: Preferences; valid: boolean } {
  try {
    const input = raw
      ? JSON.parse(raw)
      : {
          ...defaults,
          font: legacyStorage?.akFont || defaults.font,
          size: legacyStorage?.akSize || defaults.size,
          mode: legacyStorage?.akMode || "0",
          shape: legacyStorage?.["ak.shape"] || "line",
          speed: legacyStorage?.["ak.speed"] || "100",
          smooth: legacyStorage?.["ak.smooth"] !== "false",
          compact: legacyStorage?.["ak.compact"] !== "false",
        };
    const result = validate(input);
    if (result) return { data: result, valid: true };
  } catch {
    /* ignore malformed JSON */
  }
  return { data: defaults, valid: false };
}

function load(): Preferences {
  try {
    const s = localStorage;
    const raw = s.getItem("ak.preferences");
    const parsed = parsePreferences(raw, s as Partial<Record<string, string>>);
    if (!parsed.valid && raw) writable = false;
    return parsed.data;
  } catch {
    writable = false;
    return defaults;
  }
}

export const prefs = load();

export function remember(change: Partial<Preferences>) {
  const parsed = validate({ ...prefs, ...change });
  if (!parsed) return;
  Object.assign(prefs, parsed);
  try {
    if (writable) localStorage.setItem("ak.preferences", JSON.stringify(prefs));
  } catch {
    writable = false;
  }
}
