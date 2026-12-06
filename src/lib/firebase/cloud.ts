import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  inMemoryPersistence,
  setPersistence,
  signOut,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  setDoc,
} from "firebase/firestore/lite";
import * as z from "zod/mini";
import { save } from "../storage/index";
import { session, type Session } from "../storage/schema";
const settings = z.object({
  projectId: z.string().check(z.regex(/^[a-z0-9-]{4,40}$/)),
  apiKey: z.string().check(z.minLength(12)),
  appId: z.string().check(z.minLength(5)),
});
export async function syncCloud(
  config: string,
  email: string,
  password: string,
  rows: Session[],
) {
  const parsed = settings.safeParse(JSON.parse(config));
  if (!parsed.success)
    return "Invalid Firebase configuration. Check the project ID, API key and app ID.";
  const options = parsed.data;
  const name = options.projectId;
  const app =
    getApps().find((x) => x.name === name) ?? initializeApp(options, name);
  const auth = getAuth(app);
  await setPersistence(auth, inMemoryPersistence);
  try {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    const ref = collection(getFirestore(app), "users", user.uid, "sessions");
    const ids = new Set<string>();
    const local = new Map<string, Session>();
    for (const r of rows) {
      let id = r.id!;
      if (id.startsWith("legacy-")) {
        const bytes = new TextEncoder().encode(
          JSON.stringify([
            r.date,
            r.netWpm,
            r.accuracy,
            r.seconds,
            r.wordsCompleted,
            r.mistakes,
            id,
          ]),
        );
        id =
          "import-" +
          Array.from(
            new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
            (x) => x.toString(16).padStart(2, "0"),
          ).join("");
      }
      local.set(id, r);
    }
    let pulled = 0,
      sent = 0,
      skipped = 0;
    for (const item of (await getDocs(ref)).docs) {
      if (!/^[a-zA-Z0-9-]{1,100}$/.test(item.id)) continue;
      ids.add(item.id);
      if (local.has(item.id)) continue;
      const parsed = session.safeParse({ ...item.data(), id: item.id });
      if (!parsed.success) {
        skipped++;
        continue;
      }
      const r = parsed.data;
      await save(r);
      rows.push(r);
      pulled++;
    }
    for (const [id, r] of local)
      if (!ids.has(id)) {
        await setDoc(doc(ref, id), { ...r, id });
        sent++;
      }
    rows.sort((a, b) => (b.created ?? 0) - (a.created ?? 0));
    return (
      "Uploaded " +
      sent +
      " · downloaded " +
      pulled +
      (skipped ? " · skipped " + skipped + " invalid or newer records" : "")
    );
  } finally {
    await signOut(auth);
  }
}
