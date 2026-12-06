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
  const ink = "#d1d0c5",
    grid = "#404346";
  return new Chart(canvas, {
    type: "line",
    data: {
      labels: points.map((p) => p.label),
      datasets: [
        {
          label: "Net WPM",
          data: points.map((p) => p.w),
          borderColor: "#e2b714",
          backgroundColor: "#e2b71412",
          fill: false,
        },
        {
          label: "Raw WPM",
          data: points.map((p) => p.raw ?? null),
          borderColor: "#91b9cd",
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
