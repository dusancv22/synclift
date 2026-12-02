# SyncLift MVP Plan

## 1) Problem and Goal
We want an Android + iOS app where members of a small CrossFit group can:
- view weekly workouts
- log their workout results
- track progress over time
- compare performance through an internal leaderboard

Primary MVP goal: everyone can quickly log results after training and see personal progress.

## 2) Recommended Tech Stack (MVP)
Frontend (mobile):
- Expo (React Native + TypeScript)
- Expo Router (file-based navigation)
- TanStack Query (server state + cache)
- React Hook Form + Zod (forms and validation)
- Supabase JS client

Backend:
- Supabase Auth (email + magic link to start)
- Supabase Postgres (core data)
- Supabase Storage (workout images, optional)
- Supabase Edge Functions (OCR/parser later, if we add import from story screenshots)
- Deployment target: self-hosted Supabase on Hetzner VPS (existing server)

Why this stack:
- fast MVP development and simple deployment flow
- one backend covers auth, database, storage, and security (RLS)
- strong fit for small teams and iterative development

## 2.1) Infrastructure Decision (Confirmed)
Hosting model:
- self-hosted Supabase on Hetzner VPS (CPX22: 2 vCPU, 4 GB RAM, 80 GB disk)
- no Supabase Cloud plan dependency for this MVP

MVP infra policy:
- run a lean service set first (core DB/Auth/API/Realtime/Storage)
- avoid heavy optional components during early MVP unless needed

Security baseline (must-have before production):
- enforce API rate limiting at reverse proxy/API gateway layer (Caddy/Kong)
- restrict CORS to approved client origins only
- define JWT/session policy for magic-link auth:
  - explicit access token TTL
  - refresh token rotation
  - session expiration and revocation behavior

Email/auth delivery:
- use SMTP relay over port 587 for MVP (better deliverability and simpler ops)
- keep option to migrate to self-hosted SMTP later

Backups:
- keep Hetzner server backups enabled
- add nightly Postgres dumps to external storage (Hetzner Storage Box)
- run periodic restore test to verify backup integrity

Monitoring:
- uptime monitoring (Uptime Kuma)
- basic host/container health alerts (CPU, RAM, disk, restarts)

Scale trigger:
- upgrade to 8 GB RAM if sustained memory pressure appears (for example >80% RAM during peak windows or repeated container restarts/OOM events)

## 3) Scope for MVP v1
In scope:
- onboarding/login
- workout list by day (weekly feed)
- workout detail screen with description
- user result logging (score + notes)
- personal results history
- group-scoped weekly story screenshot upload
- admin-controlled screenshot upload policy (`admins_only` vs `members_can_upload`)
- exercise library linked from workouts:
  - each recognized exercise has a detail page
  - short exercise description (technique cues)
  - tutorial YouTube link with in-app embedded player
- leaderboard within the group:
  - per-workout ranking
  - weekly points table
  - monthly points rollup (from weekly points)
- admin-only workout publishing/editing
- OCR import pilot for weekly workouts (story screenshot upload + parser + admin review)

Out of scope (v2+):
- advanced analytics and AI coaching
- wearable integrations
- fully autonomous publishing with no admin review

## 4) Data Model (First Version)
Proposed tables:
- `profiles` (user profile)
- `groups` (our training group)
- `group_members` (user <-> group relation)
- `workouts` (date, title, description, source)
- `exercises` (canonical exercise catalog, aliases, description, tutorial URL)
- `workout_exercises` (workout <-> exercise relation)
- `result_entries` (one user result for one workout)
- `exercise_logs` (optional per-exercise details)

Notes:
- `workouts` also stores `raw_text` from stories for easier imports.
- MVP leaderboard can be implemented as a SQL view over `result_entries`.
- OCR parsing should map extracted exercise names to `exercises` using aliases (for example: `sumo deadlift`, `sumo DL`).

## 5) UX Flows (MVP)
Core flows:
1. User logs in.
2. User opens "This Week" and selects a day/workout.
3. User opens an exercise from the workout and sees tutorial text + YouTube link/video.
4. User logs a result (for example: time, rounds+reps, weight).
5. User sees previous results for similar workouts.
6. User opens the group leaderboard.

## 6) Delivery Phases
Phase 0: Product setup (1-2 days)
- stack confirmation
- MVP user story definition
- DB schema draft and leaderboard scoring rules
- infrastructure baseline (domain, TLS, env secrets, SMTP relay, backup and monitoring bootstrap)
- configure cron endpoint targeting with `SUPABASE_URL` (separate from `APP_BASE_URL` when needed)

Phase 1: Foundation (2-3 days)
- Expo app bootstrap
- auth flow
- base navigation and UI shell

Phase 2: Workouts + logging (4-6 days)
- workout CRUD (admin/manual import)
- exercise library CRUD (admin-managed descriptions + tutorial links)
- workout-to-exercise linking
- auto-create draft exercise records for unknown OCR matches + admin review queue
- result form and saving
- "my results" listing

Phase 3: Leaderboard + progress (3-4 days)
- leaderboard query/view
- trend/progress screen (basic chart or PR list)

Phase 4: Beta and polish (2-3 days)
- testing with a small user group
- bug fixes + UX refinements
- preparation for TestFlight / Android internal testing

## 7) Instagram Story Screenshot OCR in MVP
MVP decision:
- use in-app screenshot uploads as the ingestion source for OCR
- allow uploads only from users who belong to the same group
- let admins choose whether uploads are `admins_only` or `members_can_upload`
- require exactly six screenshots, one for each day from Monday through Saturday
- store screenshots in Supabase Storage under the uploader's folder and a batch id
- transform uploaded screenshots into structured workout draft data
- extract and map exercise names to exercise catalog entries
- require admin confirmation before a workout is published
- trusted OCR processing can run on demand or via a scheduled server-side processor after upload

Fallback behavior:
- if screenshot upload or OCR parsing fails, admin enters workout manually (copy/paste)
- unknown OCR exercises are auto-created as draft exercises and flagged for admin mapping/review

Risk note:
- OCR quality still depends on screenshot clarity and layout stability, so manual fallback is required for reliability.

## 8) Decisions
Confirmed:
- self-hosted Supabase on existing Hetzner VPS (CPX22)
- keep MVP backend lean and scale later
- use SMTP relay for auth emails in MVP
- backups and monitoring are part of MVP operations baseline
- auth model: magic link only
- leaderboard model: per-workout ranking + weekly points + monthly points rollup
- points formula: rank-based points per workout
- rank points mapping: 1st=10, 2nd=8, 3rd=6, 4th=5, 5th=4, 6th=3, 7th=2, 8th+=1
- tie handling: tied users receive the same points; next rank uses the next point tier without skipping
- weekly tie at top: allow co-winners (multiple winners)
- monthly points window: calendar month
- leaderboard timezone/cutoff: Europe/Belgrade
- workout import: OCR pilot in v1 uses uploaded Instagram story screenshots with admin confirmation
- screenshot upload access is group-scoped and controlled per group by admins
- exercise tutorial support: admin-managed exercise description + YouTube tutorial link
- video behavior: embed YouTube player in-app
- realtime chat: out of scope for MVP v1
- permissions: only admin can create/edit/publish workouts
- SMTP provider for MVP: Resend free tier
- initial admin seed email: configured via `ADMIN_SEED_EMAIL` deployment secret

Open item:
- final sender identity/domain for Resend auth emails (to be decided later)

## 9) Definition of Done for MVP
MVP is complete when:
- at least 5 users can sign in and use the app for 7 days
- each user logs at least 3 workout results
- per-workout, weekly, and monthly leaderboard views work for at least 1 active group
- no critical bugs in auth/login and result save flow

## 10) Technical Architecture and Folder Organization
Detailed blueprint:
- [Architecture Blueprint](./ARCHITECTURE.md)
- [App Screen Map](./APP_SCREEN_MAP.md)
- [Story Screenshot Ingest Plan](./STORY_SCREENSHOT_INGEST_PLAN.md)
- [Manual Test Backlog](./MANUAL_TEST_BACKLOG.md)

Repository structure (target):
```text
SyncLift/
  mobile/            # Expo app
  supabase/          # DB migrations, seeds, edge functions
  infra/             # deployment, reverse proxy, backups, monitoring, cron
  scripts/           # local/dev/ops helper scripts
  docs/              # planning + architecture docs
```

Expo app structure (target):
```text
mobile/
  app/               # Expo Router route files
  src/
    features/        # domain modules (auth, workouts, exercises, results, leaderboard, admin)
    components/      # reusable UI and form components
    lib/             # supabase client, query client, env
    types/           # DB and domain types
    hooks/
    utils/
    constants/
  assets/
```

Backend structure (target):
```text
supabase/
  migrations/
  seeds/
  functions/
```

Architecture constraints:
- keep route files thin; business logic belongs in `src/features/*`
- all user-facing tables require RLS before release
- OCR ingestion always supports manual admin override
