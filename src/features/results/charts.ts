import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
} from "chart.js";
import type { Session } from "../../lib/storage/schema";
Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
);
export function plot(
  canvas: HTMLCanvasElement,
  rows: Session[],
  single: boolean,
) {
  const points = single
    ? rows[0].series.map((p) => ({
        label: p.seconds + "s",
        w: p.netWpm,
        raw: p.rawWpm,
      }))
    : rows
        .slice(0, 30)
        .reverse()
        .map((p, i) => ({
          label: i + 1 + " · " + p.date,
          w: p.netWpm,
          raw: p.rawWpm,
        }));
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;
  const ink = token("--color-text", "#d1d0c5");
  const grid = token("--color-chart-grid", "#404346");
  const accent = token("--color-accent", "#e2b714");
  const rawColor = token("--color-chart-raw", "#91b9cd");
  return new Chart(canvas, {
    type: "line",
    data: {
      labels: points.map((p) => p.label),
      datasets: [
        {
          label: "Net WPM",
          data: points.map((p) => p.w),
          borderColor: accent,
          backgroundColor: accent + "12",
          fill: false,
        },
        {
          label: "Raw WPM",
          data: points.map((p) => p.raw ?? null),
          borderColor: rawColor,
          borderDash: [5, 4],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? false
        : { duration: 280 },
      interaction: { mode: "index", intersect: false },
      elements: {
        line: { borderWidth: 2, tension: 0.18 },
        point: { radius: points.length > 50 ? 0 : 3, hoverRadius: 4 },
      },
      plugins: { legend: { labels: { color: ink, usePointStyle: true } } },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: grid },
          ticks: { color: ink, precision: 0 },
        },
        x: {
          grid: { display: false },
          ticks: { color: ink, maxTicksLimit: 5, maxRotation: 0 },
        },
      },
    },
  });
}
