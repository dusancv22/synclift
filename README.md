# SyncLift

A mobile app for a CrossFit community: today's workout, log your result, see the leaderboard, with admin-reviewed imports so the coach doesn't retype workouts.

<img src="docs/images/hero.png" alt="Four SyncLift phone screens: this week's workouts, logging a 14:52 result, the weekly group leaderboard, and an exercise page with a video placeholder and technique cues" width="100%">

## What it does

Small gyms and coaching groups often post the week's workouts as images in a group chat or on social media, and results end up on a whiteboard or nowhere. SyncLift gives the group one place to see the week's workouts, log results in a few taps and follow a friendly leaderboard. The coach publishes workouts from the same app, and can import them from screenshots instead of typing them out. Every import waits in a review queue until an admin approves it.

## Features

- **See the week's training:** a feed of this week's published workouts, with today marked, and a detail page for each workout.
- **Log a result in seconds:** time, rounds + reps, or weight, with optional notes. Results can be edited later.
- **Track your training:** a history of every logged result and personal totals on your profile.
- **Compete with your group:** weekly and monthly leaderboards. Each workout ranks the group's results and the rank earns points (1st = 10, 2nd = 8, 3rd = 6, down to 1).
- **Learn the movements:** an exercise library with technique cues and an embedded YouTube tutorial.
- **Sign in without a password:** email magic links through Supabase Auth. The first user becomes the group admin.
- **Run the group as an admin:** create, edit and publish workouts, manage the exercise catalog and members, and see a dashboard and activity log.
- **Import workouts from screenshots, with review:** members or admins upload the week's six screenshots, an OCR script turns them into draft workouts, and an admin maps unknown exercises and approves or rejects each draft before it is published. The OCR parser is still a prototype (see [Status](#status-and-roadmap)).

## Screenshots

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/images/demo.gif" width="260" alt="Animated demo: opening today's workout, entering 14 minutes 52 seconds, saving, then opening the leaderboard"><br><sub>Open today's workout, log a result, check the leaderboard (web demo mode, so the result is not saved)</sub></td>
    <td align="center" width="33%"><img src="docs/images/admin-review.png" width="260" alt="Admin draft detail screen for an imported Monday workout, showing status, scoring hints, parsed segments and Approve and Reject buttons"><br><sub>Admin review of an imported workout draft</sub></td>
    <td align="center" width="33%"><img src="docs/images/admin-dashboard.png" width="260" alt="Admin dashboard with a Needs Attention list, weekly counts and workout and OCR pipeline summaries"><br><sub>Admin dashboard: what needs attention this week</sub></td>
  </tr>
</table>

All names and data in the screenshots are invented demo data, captured from the web build in demo mode. The YouTube video on the exercise screen is replaced by a placeholder.

## How it works

The Expo app talks directly to Supabase. Business rules live in the database: Postgres row-level security (RLS) decides who can read and write what, and SQL functions handle leaderboard scoring, draft publishing and admin actions. Screenshot imports are processed by Python scripts that run in a trusted environment with the service-role key and write draft workouts for admins to review.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/architecture-dark.png">
  <img src="docs/images/architecture-light.png" alt="Architecture: the Expo app's member screens sign in with Supabase Auth, read and write workouts, results and leaderboards in Postgres, and upload six screenshots to Storage. The OCR import scripts download each batch and write an import run with draft workouts to Postgres, which admins review and publish." width="100%">
</picture>

The Edge Functions in `supabase/functions/` are placeholders for planned server-side jobs and do no work yet. More detail: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and [`docs/STORY_SCREENSHOT_INGEST_PLAN.md`](docs/STORY_SCREENSHOT_INGEST_PLAN.md). The diagram's source and render command are in [`docs/diagrams/`](docs/diagrams/).

## Tech stack

| Area | Technology |
|---|---|
| Mobile app | Expo SDK 55, React Native 0.83, React 19, TypeScript, Expo Router, TanStack Query |
| Backend | Supabase: Auth (magic links), Postgres with RLS and SQL functions (29 migrations), Storage |
| Screenshot import | Python 3 with the Windows OCR engine (`Windows.Media.Ocr` via `winrt`) |
| Tests | Vitest (unit), Playwright (end-to-end on the web build) |

Built with AI-assisted development (Claude). Architecture, review and testing by Dusan.

## Getting started

Commands are for a bash shell (macOS, Linux, or Git Bash on Windows).

### Prerequisites

- Node.js 20.19.4 or newer and npm (tested with Node.js 23.8 and npm 11.1)
- For the local backend: Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) (tested with 2.101)
- For the end-to-end tests: Google Chrome
- For the OCR scripts: Windows and Python 3 (tested with 3.13)

### Option 1: web demo, no backend

Demo mode skips sign-in and serves built-in invented data, so you can click through every member and admin screen in a browser.

```bash
cd mobile
npm ci
EXPO_PUBLIC_DEV_BYPASS_AUTH=true npx expo start --web
```

Open the URL Expo prints (by default `http://localhost:8081`). Add `?devUser=member` to the URL to switch from the admin to the member persona. Demo mode only works on the web build.

### Option 2: local Supabase backend

From the repo root, start Supabase. This applies every migration in `supabase/migrations/`:

```bash
supabase start
```

Load the demo data (invented athletes, a week of workouts, results and an import run):

```bash
docker exec -i supabase_db_synclift psql -U postgres -d postgres < scripts/seed_demo_data.sql
```

Point the app at the local backend. Copy the example file, then set `EXPO_PUBLIC_SUPABASE_ANON_KEY` to the `ANON_KEY` value printed by `supabase status -o env`:

```bash
cp mobile/.env.example mobile/.env
supabase status -o env
```

Start the app:

```bash
cd mobile
npm ci
npx expo start --web
```

Without `--web`, `npx expo start` starts the Metro dev server for iOS and Android (Expo Go, a development build or a simulator). Native runs were not tested for this release. To sign in, enter the seeded admin account `admin@synclift.local` on the sign-in screen, then open the magic link from Mailpit (`http://127.0.0.1:54324`, the local backend's inbox) in the same browser. You land signed in on the weekly feed, which is empty until a workout falls in the current week (the demo workouts are dated March 2026).

All environment variables are listed with comments in [`mobile/.env.example`](mobile/.env.example), [`.env.example`](.env.example) (OCR scripts), [`supabase/.env.example`](supabase/.env.example) and [`infra/.env.example`](infra/.env.example) (planned deployment).

### OCR import scripts

The import scripts run on Windows only. Setup and usage are in [`scripts/README.md`](scripts/README.md) and [`uploads/story-screenshots/README.md`](uploads/story-screenshots/README.md).

## Tests

```bash
cd mobile
npm run typecheck
npm test
EXPO_PUBLIC_DEV_BYPASS_AUTH=true npm run test:e2e
```

- `npm test` runs 67 Vitest unit tests in 18 files. They cover the data layer: Supabase queries and RPC calls, mapping database rows to screen data, and the query and mutation hooks for workouts, results, profiles, groups, uploads, OCR drafts and import runs, exercise mapping, members, notifications and the admin dashboard. They also cover how the magic-link callback screen reads the sign-in link.
- `npm run test:e2e` builds the web demo and runs 2 Playwright tests in Chrome. They open the main member and admin screens and check that a member is redirected away from admin pages.
- There are no automated tests yet for the SQL migrations or the Python OCR scripts.

## Project structure

```text
mobile/      Expo app: routes in app/, features in src/features/, tests next to the code
supabase/    Postgres migrations, seeds, placeholder Edge Functions, CLI config
scripts/     Demo seed and the Python OCR import scripts
uploads/     Local drop folder for manual screenshot imports (contents git-ignored)
infra/       Placeholder folders for the planned self-hosted deployment
docs/        Architecture, design system, screen map and planning documents
```

## Status and roadmap

**Works today**

- The member and admin screens listed under Features, on the web build in demo mode and against a Supabase backend.
- Magic-link sign-in on the web build, tested end to end against a local Supabase: request a link, open it from Mailpit, land signed in on the weekly feed. An expired or already used link shows an error with a way back to sign-in.
- The database: 29 migrations with RLS, leaderboard scoring, draft publishing and admin functions. They apply cleanly to a fresh local Supabase, and the demo seed loads on top.
- Screenshot upload in the app, import batches, the draft review queue, exercise mapping and publishing.

**Known issues**

- **OCR parser is a prototype:** OCR reads the text, but the parser currently aligns each weekday to a fixed template from the original sample week, so new workouts are not parsed correctly yet. Admins can still create and edit workouts by hand.
- **Not verified on phones yet:** this release was tested on the web build only. Sign-in and the app on iOS and Android have not been checked.

**Planned**

- Verify sign-in and the app on iOS and Android.
- General OCR parsing of any week's screenshots, and scheduled processing of uploaded batches.
- App builds for TestFlight and Android internal testing.
- Self-hosted Supabase deployment with backups and monitoring (`infra/`).

## License

[MIT](LICENSE) © 2026 Dusan Cvetković

---

Built by Dusan Cvetković. I build websites and small apps for businesses. [Upwork profile](https://www.upwork.com/freelancers/~0179899f9004c4dd00)
