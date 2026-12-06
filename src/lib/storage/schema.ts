import { VERSION } from "./version.ts";

export type SessionSample = {
  seconds: number;
  netWpm: number;
  rawWpm: number;
};

export type Session = {
  version: typeof VERSION;
  id?: string;
  date: string;
  day: number;
  netWpm: number;
  rawWpm?: number;
  accuracy: string;
  consistency?: string;
  errors?: number;
  wordsCompleted: number;
  seconds: number;
  label?: string;
  guide?: boolean;
  mistakes: [string, string, string][];
  series: SessionSample[];
  created?: number;
};

const ID_RE = /^[a-zA-Z0-9-]{1,100}$/;
const SPEED_RE = /^\d+(\.\d+)?$/;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === "object" && !Array.isArray(v);

const isNum = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0;

const isOptNum = (v: unknown): v is number | undefined =>
  v === undefined || isNum(v);

const isOptStr = (v: unknown): v is string | undefined =>
  v === undefined || typeof v === "string";

const isMistake = (v: unknown): v is [string, string, string] =>
  Array.isArray(v) &&
  v.length === 3 &&
  typeof v[0] === "string" &&
  typeof v[1] === "string" &&
  typeof v[2] === "string";

function parseV2(r: Record<string, unknown>): Session | null {
  if (
    r.version !== VERSION ||
    (r.id !== undefined && (typeof r.id !== "string" || !ID_RE.test(r.id))) ||
    typeof r.date !== "string" ||
    !isOptNum(r.day) ||
    !isNum(r.netWpm) ||
    !isOptNum(r.rawWpm) ||
    typeof r.accuracy !== "string" ||
    !isOptStr(r.consistency) ||
    !isOptNum(r.errors) ||
    !isNum(r.wordsCompleted) ||
    !isNum(r.seconds) ||
    !isOptStr(r.label) ||
    (r.guide !== undefined && typeof r.guide !== "boolean") ||
    !Array.isArray(r.mistakes) ||
    !r.mistakes.every(isMistake) ||
    !isOptNum(r.created)
  ) {
    return null;
  }

  let series: SessionSample[] = [];
  if (r.series !== undefined) {
    if (!Array.isArray(r.series)) return null;
    series = [];
    for (const item of r.series) {
      if (
        !isRecord(item) ||
        !isNum(item.seconds) ||
        !isNum(item.netWpm) ||
        !isNum(item.rawWpm)
      ) {
        return null;
      }
      series.push({
        seconds: item.seconds,
        netWpm: item.netWpm,
        rawWpm: item.rawWpm,
      });
    }
  }

  return {
    version: VERSION,
    ...(r.id !== undefined ? { id: r.id } : {}),
    date: r.date,
    day: r.day ?? 0,
    netWpm: r.netWpm,
    ...(r.rawWpm !== undefined ? { rawWpm: r.rawWpm } : {}),
    accuracy: r.accuracy,
    ...(r.consistency !== undefined ? { consistency: r.consistency } : {}),
    ...(r.errors !== undefined ? { errors: r.errors } : {}),
    wordsCompleted: r.wordsCompleted,
    seconds: r.seconds,
    ...(r.label !== undefined ? { label: r.label } : {}),
    ...(r.guide !== undefined ? { guide: r.guide } : {}),
    mistakes: r.mistakes,
    series,
    ...(r.created !== undefined ? { created: r.created } : {}),
  };
}

function parseV1AndUpgrade(r: Record<string, unknown>): Session | null {
  if (r.version !== undefined && r.version !== 1) return null;
  const w = isNum(r.w)
    ? r.w
    : typeof r.w === "string" && SPEED_RE.test(r.w)
      ? Number(r.w)
      : null;

  if (
    w === null ||
    (r.id !== undefined && (typeof r.id !== "string" || !ID_RE.test(r.id))) ||
    typeof r.date !== "string" ||
    !isOptNum(r.day) ||
    !isOptNum(r.raw) ||
    typeof r.a !== "string" ||
    !isOptStr(r.c) ||
    !isOptNum(r.bad) ||
    !isNum(r.j) ||
    !isNum(r.t) ||
    !isOptStr(r.label) ||
    (r.guide !== undefined && typeof r.guide !== "boolean") ||
    !Array.isArray(r.e) ||
    !r.e.every(isMistake) ||
    !isOptNum(r.created)
  ) {
    return null;
  }

  const series: SessionSample[] = [];
  if (r.series !== undefined) {
    if (!Array.isArray(r.series)) return null;
    for (const item of r.series) {
      if (
        !isRecord(item) ||
        !isNum(item.s) ||
        !isNum(item.w) ||
        !isNum(item.raw)
      ) {
        return null;
      }
      series.push({
        seconds: item.s,
        netWpm: item.w,
        rawWpm: item.raw,
      });
    }
  }

  return {
    version: VERSION,
    ...(r.id !== undefined ? { id: r.id } : {}),
    date: r.date,
    day: r.day ?? 0,
    netWpm: w,
    ...(r.raw !== undefined ? { rawWpm: r.raw } : {}),
    accuracy: r.a,
    ...(r.c !== undefined ? { consistency: r.c } : {}),
    ...(r.bad !== undefined ? { errors: r.bad } : {}),
    wordsCompleted: r.j,
    seconds: r.t,
    ...(r.label !== undefined ? { label: r.label } : {}),
    ...(r.guide !== undefined ? { guide: r.guide } : {}),
    mistakes: r.e,
    series,
    ...(r.created !== undefined ? { created: r.created } : {}),
  };
}

// Accepts v2 records, v1 records, and unversioned legacy records (upgraded to v2).
export const session = {
  safeParse(
    input: unknown,
  ): { success: true; data: Session } | { success: false } {
    if (!isRecord(input)) return { success: false };
    const data =
      input.version === VERSION ? parseV2(input) : parseV1AndUpgrade(input);
    return data ? { success: true, data } : { success: false };
  },
};

export function validated(
  input: unknown,
  report: (message: string) => void = () => {},
): Session[] {
  if (!Array.isArray(input)) {
    report("Unrecognized history format. The original data was retained.");
    return [];
  }
  const rows: Session[] = [];
  for (const item of input) {
    const parsed = session.safeParse(item);
    if (parsed.success) rows.push(parsed.data);
  }
  if (rows.length < input.length) {
    report(
      "Some history entries are damaged or from a newer version. They were left unchanged.",
    );
  }
  return rows;
}
