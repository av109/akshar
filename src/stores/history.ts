import { createSignal } from "solid-js";
import { validated, migrate, save } from "../lib/storage/index";
import { session, type Session } from "../lib/storage/schema";
export const [notice, warn] = createSignal("");
function read(key: string) {
  try {
    return validated(JSON.parse(localStorage.getItem(key) ?? "[]"), warn);
  } catch {
    warn("Some local history could not be read. The original was retained.");
    return [];
  }
}
const legacy = [...read("akshar"), ...read("ak.pending")];
export const [history, setHistory] = createSignal<Session[]>(legacy);
export const ready = migrate(legacy, warn)
  .then((saved) => {
    const ids = new Set(saved.map((x) => x.id));
    setHistory((current) => [
      ...current.filter((x) => x.id && !ids.has(x.id)),
      ...saved,
    ]);
    return true;
  })
  .catch(() => {
    warn("Database unavailable. Using browser storage.");
    return false;
  });
export async function record(input: Session) {
  const result = session.safeParse({
    ...input,
    id: crypto.randomUUID(),
    created: Date.now(),
  });
  if (!result.success) {
    warn("This result could not be validated. Earlier history is unchanged.");
    return;
  }
  const row = result.data;
  setHistory((old) => [row, ...old]);
  try {
    if ((await ready) && (await save(row))) return;
  } catch {
    /* keep the original database intact */
  }
  try {
    const pending = JSON.parse(localStorage.getItem("ak.pending") ?? "[]");
    if (!Array.isArray(pending)) throw Error();
    localStorage.setItem("ak.pending", JSON.stringify([row, ...pending]));
    warn("Saved locally. Database unavailable.");
  } catch {
    warn("Session is only in memory. Download history before closing.");
  }
}
export function backup() {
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
