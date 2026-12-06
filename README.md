# Akshar
Use Node 24 and npm. Run `npm ci`, then `npm run build` to lint, type-check, test and build. Serve dist over HTTPS or localhost. Run `npm run dev` for the SolidJS and Vite development server. Solid components own the interface and reactive metrics. The JavaScript input engine handles composition and caret geometry, with TypeScript scoring, persistence and charts. History stays in IndexedDB on the same browser origin. Legacy localStorage records are retained. Download JSON from Progress for a personal copy.

## Optional Firebase sync

Use a dedicated Firebase project with Firestore, Email/Password authentication and a user created in Authentication. Deploy the included firestore.rules to that dedicated database. Check for broader existing grants if integrating rules elsewhere. Register a web app and enter its public projectId, apiKey and appId as JSON in Progress. Never enter a service account key. Sync copies missing sessions in both directions, including error text. Sign-in is held in memory only and ends after each sync. Use the same project and account on each device. No background upload occurs.

## Code layout

- `src/features/typing-engine` contains the DOM-independent session, Unicode input and scoring functions. Run `npm run coverage` for their test report.
- `src/features/practice` connects physical input and the clock to the engine. Only the affected words are repainted. The clock uses monotonic timestamps, with a 250 ms display refresh and a final sample at completion.
- `src/features/results`, `lessons` and `settings` contain the corresponding views. Chart.js and Firebase load on demand.
- `src/components` contains shared controls, keyboard and passage rendering. Tailwind handles styling, with plain CSS for fonts, caret animation and interaction states.
- `src/lib/storage` validates and migrates sessions and preferences. Unversioned sessions upgrade to version 1. Invalid and unknown future records remain untouched.
- `src/lib/firebase` handles optional sync. Solid history signals live in `src/stores`. Page composition lives in `src/pages`.

The coverage report is for the pure engine, not browser integration. The build also runs the Solid ESLint rules, Oxlint and TypeScript checks.
