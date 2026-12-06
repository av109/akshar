import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import tailwind from "tailwindcss";
export default defineConfig({
  base: "./",
  plugins: [solid()],
  css: {
    postcss: {
      plugins: [tailwind()],
    },
  },
  build: {
    target: "es2022",
  },
});
