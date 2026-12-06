# Akshar
Use Node 24 and npm. Run `npm ci`, then `npm run build` to lint, type-check, test and build. Serve dist over HTTPS or localhost. Run `npm run dev` for the SolidJS and Vite development server. Solid components own the interface and reactive metrics. The TypeScript input engine handles composition and caret geometry, with TypeScript scoring, persistence and charts. History stays in IndexedDB on the same browser origin. Legacy localStorage records are retained. Download JSON from Progress for a personal copy.

## Optional Firebase sync

Use a dedicated Firebase project with Firestore, Email/Password authentication and a user created in Authentication. Deploy the included firestore.rules to that dedicated database. Check for broader existing grants if integrating rules elsewhere. Register a web app and enter its public projectId, apiKey and appId as JSON in Progress. Never enter a service account key. Sync copies missing sessions in both directions, including error text. Sign-in is held in memory only and ends after each sync. Use the same project and account on each device. No background upload occurs.

## Code layout

- `src/features/typing-engine` contains the DOM-independent session, Unicode input and scoring functions. Run `npm run coverage` for their test report.
- `src/features/practice` connects physical input and the clock to the engine (`trainer.ts` coordinates `clock.ts`, `guided.ts`, `input.ts`, `passageText.ts`, `renderer.ts`, `constants.ts` and `types.ts`). Only the affected words are repainted. The clock uses monotonic timestamps, with a 250 ms display refresh and a final sample at completion.
- `src/features/results`, `lessons` and `settings` contain the corresponding views. Chart.js and Firebase load on demand.
- `src/components` contains shared controls, keyboard, caret and passage rendering. Styling uses the SCSS + Tailwind hybrid described under [Styling](#styling).
- `src/lib/storage` validates and migrates sessions and preferences. Unversioned and version 1 sessions upgrade to version 2. Invalid and unknown future records remain untouched.
- `src/lib/firebase` handles optional sync. Solid history and practice settings stores live in `src/stores` (`history.ts`, `practiceSettings.ts`). Page composition lives in `src/pages`.
- `tests/` holds Node unit tests (`npm test`), `e2e/` holds Playwright browser tests (`npm run test:e2e`), and `.github/workflows/ci.yml` runs both in CI.

The coverage report is for the pure engine, not browser integration. The build also runs Prettier, Stylelint, Solid ESLint rules, Oxlint and TypeScript checks.

## Styling

- **SCSS (`src/styles/`)**: used for reusable components, stateful/animated elements, pseudo-elements, JS-rendered DOM (passage, caret, keyboard), and theme tokens.
  - `abstracts/`: `_tokens.scss` (CSS custom properties), `_mixins.scss` (`respond()`, `reduced-motion`), `_index.scss`
  - `base/`: `_fonts.scss`, `_reset.scss`
  - `layout/`: `_page.scss`
  - `components/`: `_button.scss`, `_toolbar.scss`, `_metrics.scss`, `_passage.scss`, `_caret.scss`, `_keyboard.scss`, `_dialog.scss`, `_field.scss`, `_history.scss`
- **Tailwind (`src/styles/tailwind.css`, `tailwind.config.ts`)**: used only for one-off layout utilities (`flex`, `grid`, `gap`, `margin`, responsive spacing) and token colors (`bg-accent`, `text-bg`, `text-muted`, `text-accent`).
- **Tokens**: `--color-bg`, `--color-surface`, `--color-text`, `--color-muted`, `--color-border`, `--color-accent`, `--color-error`, `--color-error-dim`, `--color-notice`, `--color-key-border`, `--color-history-border`, `--color-history-text`, `--color-hint`, `--color-hint-error`, `--color-chart-grid`, `--color-chart-raw`, `--color-backdrop`, `--line-height-passage`, `--speed`, `--motion`.
