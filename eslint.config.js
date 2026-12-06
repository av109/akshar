import ts from "typescript-eslint";
import solid from "eslint-plugin-solid/configs/typescript";

export default [
  ...ts.configs.recommended.map((c) => ({
    ...c,
    files: ["src/**/*.{ts,tsx}"],
  })),
  {
    ...solid,
    files: ["src/**/*.tsx"],
    rules: {
      ...solid.rules,
      "solid/reactivity": "error",
      "solid/no-destructure": "error",
    },
  },
];
