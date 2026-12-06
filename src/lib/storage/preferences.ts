import * as z from "zod/mini";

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

const schema = z.object({
  version: z.literal(1),
  font: z.enum([
    "Noto Sans Devanagari",
    "Mangal",
    "Nirmala UI",
    "Hind",
    "Mukta",
    "Kalam",
    "Baloo 2",
    "Rozha One",
    "Tiro Devanagari Hindi",
  ]),
  size: z.enum(["26", "30", "34", "38", "42"]),
  mode: z.enum(["0", "1"]),
  shape: z.enum(["line", "underline", "outline", "block"]),
  speed: z.enum(["0", "85", "100", "150"]),
  smooth: z.boolean(),
  compact: z.boolean(),
  material: z._default(
    z.enum(["passages", "drills", "mock", "hindi200"]),
    defaults.material,
  ),
  level: z._default(
    z.enum(["easy", "medium", "hard", "expert"]),
    defaults.level,
  ),
  strict: z._default(z.boolean(), defaults.strict),
  allowSkip: z._default(z.boolean(), defaults.allowSkip),
  backAcrossWords: z._default(z.boolean(), defaults.backAcrossWords),
});

export type Preferences = z.infer<typeof schema>;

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
    const result = schema.safeParse(input);
    if (result.success) return { data: result.data, valid: true };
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
  const parsed = schema.safeParse({ ...prefs, ...change });
  if (!parsed.success) return;
  Object.assign(prefs, parsed.data);
  try {
    if (writable) localStorage.setItem("ak.preferences", JSON.stringify(prefs));
  } catch {
    writable = false;
  }
}
