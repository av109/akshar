import { openDB } from "idb";
import { VERSION } from "./version.ts";
import { session, validated, type Session } from "./schema.ts";
export { validated } from "./schema.ts";
export function database() {
  return openDB("akshar-practice", 1, {
    upgrade(db) {
      db.createObjectStore("sessions", { keyPath: "id" });
    },
  });
}
export async function migrate(legacy: Session[], report?: (s: string) => void) {
  const db = await database(),
    tx = db.transaction("sessions", "readwrite");
  const existing = await tx.store.getAll(),
    ids = new Set(existing.map((r) => r.id)),
    needsUpgrade = new Set(
      existing.filter((r) => r.version !== VERSION).map((r) => r.id),
    );
  const rows = validated(existing, report);
  for (const row of rows) if (needsUpgrade.has(row.id)) void tx.store.put(row);
  legacy.forEach((r, i) => {
    const id = r.id ?? "legacy-" + i;
    if (ids.has(id)) return;
    const row = { ...r, id, created: r.created ?? 1e12 - i };
    ids.add(id);
    rows.push(row);
    void tx.store.put(row);
  });
  await tx.done;
  return rows.sort((a, b) => (b.created ?? 0) - (a.created ?? 0));
}
export async function save(value: unknown) {
  const parsed = session.safeParse(value);
  if (!parsed.success || !parsed.data.id) return false;
  await (await database()).put("sessions", parsed.data);
  return true;
}
