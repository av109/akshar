import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import tailwind from "tailwindcss";
import { visualizer } from "rollup-plugin-visualizer";

export default defineConfig({
  base: "./",
  plugins: [
    solid(),
    ...(process.env.ANALYZE === "1"
      ? [
          visualizer({
            filename: "dist/stats.json",
            template: "raw-data",
            gzipSize: true,
          }),
        ]
      : []),
  ],
  css: {
    postcss: {
      plugins: [tailwind()],
    },
  },
  build: {
    target: "es2022",
  },
});
