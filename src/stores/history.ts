import { createSignal } from "solid-js";
import type { Session } from "../lib/storage/schema";
export const [history, setHistory] = createSignal<Session[]>([]);
export const [notice, warn] = createSignal("");
function read(
  key: string,
  validated: typeof import("../lib/storage/index").validated,
) {
  try {
    return validated(JSON.parse(localStorage.getItem(key) ?? "[]"), warn);
  } catch {
    warn("Some local history could not be read. The original was retained.");
    return [];
  }
}
async function loadHistory() {
  const storage = await import("../lib/storage/index");
  const legacy = [
    ...read("akshar", storage.validated),
    ...read("ak.pending", storage.validated),
  ];
  try {
    setHistory(await storage.migrate(legacy, warn));
    return storage;
  } catch {
    setHistory(legacy);
    warn("Database unavailable. Using browser storage.");
    return null;
  }
}
let pending: ReturnType<typeof loadHistory> | undefined;
export function ensureHistory() {
  return (pending ??= loadHistory().catch(() => {
    pending = undefined;
    warn("History could not load. Please retry.");
    return null;
  }));
}
export async function record(input: Session) {
  const candidate = {
    ...input,
    id: crypto.randomUUID(),
    created: Date.now(),
  };
  const loading = ensureHistory();
  const schema = await import("../lib/storage/schema").catch(() => null);
  if (!schema) {
    savePending(candidate);
    return;
  }
  const result = schema.session.safeParse(candidate);
  if (!result.success) {
    warn("This result could not be validated. Earlier history is unchanged.");
    return;
  }
  const row = result.data;
  const storage = await loading;
  setHistory((old) => [row, ...old]);
  try {
    if (storage && (await storage.save(row))) return;
  } catch {
    /* keep the original database intact */
  }
  savePending(row);
}
function savePending(row: Session) {
  try {
    const pending = JSON.parse(localStorage.getItem("ak.pending") ?? "[]");
    if (!Array.isArray(pending)) throw Error();
    localStorage.setItem("ak.pending", JSON.stringify([row, ...pending]));
    warn("Saved locally. Database unavailable.");
  } catch {
    warn("Could not save locally. Keep this result open.");
  }
}
export async function backup() {
  await ensureHistory();
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(history(), null, 2)], {
      type: "application/json",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "akshar-history.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
