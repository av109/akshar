import * as z from "zod/mini";

import { VERSION } from "./version.ts";

const number = z.number().check(z.nonnegative());
const idField = z.optional(z.string().check(z.regex(/^[a-zA-Z0-9-]{1,100}$/)));
const speed = z.union([number, z.string().check(z.regex(/^\d+(\.\d+)?$/))]);
const mistakeTuple = z.tuple([z.string(), z.string(), z.string()]);

const v2Sample = z.object({
  seconds: number,
  netWpm: number,
  rawWpm: number,
});

const v2Session = z.object({
  version: z.literal(VERSION),
  id: idField,
  date: z.string(),
  day: z._default(number, 0),
  netWpm: number,
  rawWpm: z.optional(number),
  accuracy: z.string(),
  consistency: z.optional(z.string()),
  errors: z.optional(number),
  wordsCompleted: number,
  seconds: number,
  label: z.optional(z.string()),
  guide: z.optional(z.boolean()),
  mistakes: z.array(mistakeTuple),
  series: z._default(z.array(v2Sample), []),
  created: z.optional(number),
});

const v1Sample = z.object({ s: number, w: number, raw: number });

const v1Session = z.object({
  version: z.optional(z.literal(1)),
  id: idField,
  date: z.string(),
  day: z._default(number, 0),
  w: z.pipe(speed, z.transform(Number)),
  raw: z.optional(number),
  a: z.string(),
  c: z.optional(z.string()),
  bad: z.optional(number),
  j: number,
  t: number,
  label: z.optional(z.string()),
  guide: z.optional(z.boolean()),
  e: z.array(mistakeTuple),
  series: z._default(z.array(v1Sample), []),
  created: z.optional(number),
});

export type Session = z.infer<typeof v2Session>;

const v1ToV2 = z.pipe(
  v1Session,
  z.transform((r): Session => ({
    version: VERSION,
    ...(r.id !== undefined ? { id: r.id } : {}),
    date: r.date,
    day: r.day,
    netWpm: r.w,
    ...(r.raw !== undefined ? { rawWpm: r.raw } : {}),
    accuracy: r.a,
    ...(r.c !== undefined ? { consistency: r.c } : {}),
    ...(r.bad !== undefined ? { errors: r.bad } : {}),
    wordsCompleted: r.j,
    seconds: r.t,
    ...(r.label !== undefined ? { label: r.label } : {}),
    ...(r.guide !== undefined ? { guide: r.guide } : {}),
    mistakes: r.e,
    series: r.series.map((p) => ({
      seconds: p.s,
      netWpm: p.w,
      rawWpm: p.raw,
    })),
    ...(r.created !== undefined ? { created: r.created } : {}),
  })),
);

// Accepts v2 records, v1 records, and unversioned legacy records (upgraded to v2).
export const session = z.union([v2Session, v1ToV2]);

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
