import fs from "node:fs";
import { build } from "vite";
import { zipSync } from "fflate";
const read = (p) => fs.readFileSync(p, "utf8"),
  write = (p, s) => fs.writeFileSync("dist/" + p, s);
const result = await build();
for (const f of ["NOTICE.txt", "LICENSE.txt", "README.md"])
  write(f, read(f));
// CSS loads .woff2 files from public/; @fontsource/* packages are kept in
// dependencies so build.mjs can bundle their license texts into third-party.txt.
const deps = new Set([
  "@fontsource/hind",
  "@fontsource/mukta",
  "@fontsource/tiro-devanagari-hindi",
  "@fontsource/kalam",
  "@fontsource/baloo-2",
  "@fontsource/rozha-one",
  "@fontsource/roboto-mono",
  "@fontsource/noto-sans-devanagari",
]);
for (const output of result.output)
  if (output.type === "chunk")
    for (const file of Object.keys(output.modules)) {
      const m = file.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/);
      if (m) deps.add(m[1]);
    }
write(
  "third-party.txt",
  [...deps]
    .map((d) => {
      let root = "node_modules/" + d + "/",
        f = fs.readdirSync(root).find((x) => /^licen[sc]e(\.|$)/i.test(x));
      return d + "\n" + (f ? read(root + f) : read(root + "package.json"));
    })
    .join("\n\n"),
);
const files = [
  ".gitattributes",
  ".prettierrc",
  ".stylelintrc.json",
  "index.html",
  "vite.config.ts",
  "tailwind.config.ts",
  "playwright.config.ts",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "eslint.config.js",
  "build.mjs",
  "README.md",
  "NOTICE.txt",
  "LICENSE.txt",
  ...["src", "tests", "public", "e2e", ".github"].flatMap((dir) =>
    fs
      .readdirSync(dir, { recursive: true })
      .map((f) => dir + "/" + String(f).replaceAll("\\", "/"))
      .filter((f) => fs.statSync(f).isFile()),
  ),
];
write(
  "akshar-source.zip",
  zipSync(Object.fromEntries(files.map((f) => [f, fs.readFileSync(f)]))),
);
