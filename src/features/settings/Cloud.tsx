import { createSignal } from "solid-js";
import { history, setHistory, ensureHistory } from "../../stores/history";
export function Cloud() {
  const [busy, setBusy] = createSignal(false),
    [status, setStatus] = createSignal("");
  async function sync(form: HTMLFormElement) {
    const fields = new FormData(form);
    form.reset();
    setBusy(true);
    setStatus("Connecting…");
    const rows: ReturnType<typeof history> = [];
    try {
      if (!(await ensureHistory())) throw Error();
      for (const row of history()) rows.push(row);
      const { syncCloud } = await import("../../lib/firebase/cloud");
      setStatus(
        await syncCloud(
          String(fields.get("config")),
          String(fields.get("email")),
          String(fields.get("password")),
          rows,
        ),
      );
    } catch {
      setStatus(
        "Sync incomplete. Check the configuration, account and database permissions. Local history is retained.",
      );
    } finally {
      setHistory((current) => {
        const ids = new Set(rows.map((r) => r.id));
        return [...current.filter((r) => !ids.has(r.id)), ...rows];
      });
      setBusy(false);
    }
  }
  return (
    <details class="text-left">
      <summary>Optional Firebase sync</summary>
      <p>
        Use your own project.{" "}
        <a href="./README.md" target="_blank" rel="noreferrer">
          Setup instructions
        </a>{" "}
        ·{" "}
        <a href="./firestore.rules" download="firestore.rules">
          Security rules
        </a>
      </p>
      <p>Sync copies missing sessions both ways, including typed mistakes.</p>
      <form
        class="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void sync(e.currentTarget);
        }}
      >
        <textarea
          name="config"
          required
          aria-label="Firebase web configuration"
          placeholder="Web app JSON with projectId, apiKey and appId"
        />
        <input
          name="email"
          required
          type="email"
          placeholder="Firebase account email"
        />
        <input
          name="password"
          required
          type="password"
          autocomplete="off"
          placeholder="Firebase account password"
        />
        <button class="btn active" disabled={busy()}>
          Sign in and sync
        </button>
        <p role="status">{status()}</p>
      </form>
    </details>
  );
}
