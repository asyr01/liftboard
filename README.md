# Liftboard

[![CI](https://github.com/asyr01/liftboard/actions/workflows/ci.yml/badge.svg)](https://github.com/asyr01/liftboard/actions/workflows/ci.yml)

Training analytics for your [Hevy](https://www.hevyapp.com) workout export. Drop in the CSV and see strength progress, personal records and weekly volume. Everything runs in the browser, the file is never uploaded anywhere.

**Live:** https://asyr01.github.io/liftboard/ (there is a "Try with sample data" button if you don't use Hevy)

![Liftboard dashboard](docs/screenshot.png)

## Why

Hevy is great for logging workouts, but it's hard to answer longer-term questions in the app, like whether a lift is still going up or how much training dropped off during a holiday. Hevy can export every set you've logged as a CSV, so Liftboard reads that file and turns it into charts.

## Features

- **Strength progress**: estimated 1RM per session for any exercise (Epley formula, sets up to 12 reps), next to the heaviest set
- **Personal records**: best estimated 1RM per exercise and the set it came from
- **Weekly volume**: weight × reps per week with warm-ups excluded. Weeks without training show up as gaps instead of being skipped
- **Habits**: workouts per week, longest streak, average session length and which days you train
- Handles kg and lbs exports, and also reads [Strong](https://www.strong.app) exports since the columns are matched by name

## Exporting your data from Hevy

Profile → Settings → Export & Import Data → Export Workouts. You get a `.csv` file you can drop straight into Liftboard.

## How it works

- `src/lib/parseCsv.ts` turns the export into typed `Workout` objects. Header names are normalized and matched against a list of known aliases, so Hevy (`exercise_title`, `weight_kg` / `weight_lbs`) and Strong (`Exercise Name`, `Weight`) end up in the same shape. Rows that can't be read are counted and reported instead of breaking the import.
- `src/lib/stats.ts` contains all calculations as pure functions (volume, streaks, 1RM history, records), which keeps them easy to test.
- Recharts is by far the largest dependency, so the dashboard is lazy-loaded. The upload screen doesn't pay for the charts.
- `scripts/generate-sample.mjs` creates the sample data: about six months of a push/pull/legs program with deload weeks and a summer break. It's seeded, so the output is the same every time.

## Tech stack

React 19, TypeScript, Vite, Recharts, Papa Parse. Tests use Vitest and Testing Library. GitHub Actions runs lint, type checks, tests and the build on every push and deploys `main` to GitHub Pages.

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm test
npm run lint
npm run typecheck
npm run build
npm run sample     # regenerate public/sample-workouts.csv
```

## License

MIT
