export const clean = (s: string) =>
  s.normalize("NFC").replace(/[\u200c\u200d]/g, "");
export const units = (s: string) => Array.from(clean(s));
export function score(target: string, value: string, closed = false) {
  const a = units(target),
    b = units(value);
  let good = 0,
    bad = 0;
  for (let i = 0; i < (closed ? Math.max(a.length, b.length) : b.length); i++) {
    if (a[i] === b[i]) good++;
    else bad++;
  }
  return { good, bad };
}
export function consistency(t: number, events: [number, number][]) {
  const n = Math.floor(t / 5);
  if (n < 2) return "—";
  const bins: number[] = Array(n).fill(0);
  for (const [s, k] of events) if (s < n * 5) bins[Math.floor(s / 5)] += k;
  const mean = bins.reduce((a, b) => a + b, 0) / n;
  if (!mean) return "—";
  const sd = Math.sqrt(bins.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  return Math.round(100 * Math.max(0, 1 - sd / mean)) + "%";
}
