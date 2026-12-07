# Akshar: Hindi Typing Practice

Practice Hindi typing in your browser. Take timed tests, drill the words you miss, and watch your WPM and accuracy improve.

Made for students and exam aspirants who want to type Devanagari faster, with or without a Hindi keyboard installed.

**Live site:** https://av109.github.io/akshar/

## What you can do

- **Type your way.** Use a Windows Hindi keyboard or plain English keys in **Remington GAIL** or **InScript** layout, with an on-screen keyboard that highlights the next key.
- **Try CPCT-style mock tests**, or practice the 200 most common Hindi words.
- **Pick a test.** Timed, word count, or paste your own text.
- **Follow daily lessons** from easy to expert.
- **Track progress.** WPM, accuracy and consistency charts, plus a drill built from the words you missed.
- **Keep your data.** History stays in your browser (IndexedDB, with legacy `localStorage` retained) and can be exported as JSON from Progress.

## Run it locally

```bash
npm ci
npm run dev
```

`npm run build` runs Prettier, Stylelint, ESLint, Oxlint, TypeScript checks, unit tests and the Vite production build. Use Node 24.

## Under the hood

SolidJS, TypeScript, Vite, SCSS with Tailwind, Chart.js and IndexedDB.

### Code layout

- `src/features/typing-engine` contains the DOM-independent session, Unicode input (`gail.ts`, `inscript.ts`, `layout.ts`) and scoring functions. Run `npm run coverage` for their test report.
- `src/features/practice` connects physical input and the clock to the engine (`trainer.ts` coordinates `clock.ts`, `editSync.ts`, `guided.ts`, `input.ts`, `lifecycle.ts`, `passageText.ts`, `renderer.ts`, `result.ts`, `stats.ts`, `constants.ts` and `types.ts`). Only the affected words are repainted. The clock uses monotonic timestamps, with a 250 ms display refresh and a final sample at completion.
- `src/features/results`, `lessons` and `settings` contain the corresponding views. Chart.js and storage validation load on demand.
- `src/components` contains shared controls, keyboard, caret and passage rendering. Styling uses the SCSS + Tailwind hybrid described under [Styling](#styling).
- `src/lib/storage` validates and migrates sessions and preferences. Unversioned and version 1 sessions upgrade to version 2. Invalid and unknown future records remain untouched.
- `src/stores` holds Solid history and practice settings stores (`history.ts`, `practiceSettings.ts`). Page composition lives in `src/pages`.
- `tests/` holds Node unit tests (`npm test`), `e2e/` holds local Playwright browser tests (`npm run test:e2e`), and `.github/workflows/ci.yml` runs `npm run build` and deploys `dist/` to GitHub Pages.

### Styling

- **SCSS (`src/styles/`)**: used for reusable components, stateful/animated elements, pseudo-elements, JS-rendered DOM (passage, caret, keyboard), and theme tokens.
  - `abstracts/`: `_tokens.scss` (CSS custom properties), `_mixins.scss` (`respond()`, `reduced-motion`), `_index.scss`
  - `base/`: `_fonts.scss`, `_reset.scss`
  - `layout/`: `_page.scss`
  - `components/`: `_button.scss`, `_toolbar.scss`, `_metrics.scss`, `_passage.scss`, `_caret.scss`, `_keyboard.scss`, `_dialog.scss`, `_field.scss`, `_history.scss`
- **Tailwind (`src/styles/tailwind.css`, `tailwind.config.ts`)**: used only for one-off layout utilities (`flex`, `grid`, `gap`, `margin`, responsive spacing) and token colors (`bg-accent`, `text-bg`, `text-muted`, `text-accent`).
- **Tokens**: `--color-bg`, `--color-surface`, `--color-text`, `--color-muted`, `--color-border`, `--color-accent`, `--color-error`, `--color-error-dim`, `--color-notice`, `--color-key-border`, `--color-history-border`, `--color-history-text`, `--color-hint`, `--color-hint-error`, `--color-chart-grid`, `--color-chart-raw`, `--color-backdrop`, `--line-height-passage`, `--speed`, `--motion`.

## License

GPL-3.0. Some parts are adapted from [Monkeytype](https://github.com/monkeytypegame/monkeytype). This is not an official Monkeytype release. See [NOTICE.txt](./NOTICE.txt).
