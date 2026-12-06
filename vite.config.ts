import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import tailwind from "tailwindcss";
export default defineConfig({
  base: "./",
  plugins: [solid()],
  css: {
    postcss: {
      plugins: [
        tailwind({
          content: ["./src/**/*.{tsx,ts,js}"],
        }),
      ],
    },
  },
  build: {
    target: "es2022",
  },
});
