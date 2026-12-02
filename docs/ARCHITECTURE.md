# SyncLift Architecture Blueprint (MVP)

## 1) Purpose
This document translates the locked MVP scope into an implementation-ready technical blueprint.

It should answer:
- what we are building
- where each responsibility lives
- how data moves through the system
- which rules are non-negotiable before production

Related workflow detail:
- [Story Screenshot Ingest Plan](./STORY_SCREENSHOT_INGEST_PLAN.md)

Current baseline:
- mobile app built with Expo / React Native / TypeScript
- backend hosted on self-managed Supabase on Hetzner
- auth uses magic links only
- authenticated app bootstrap calls `ensure_default_group_membership()` so the first signed-in user becomes the default-group admin and later users join as members
- workout ingestion includes an OCR-assisted admin review flow
- weekly workout OCR source is uploaded Instagram story screenshots, not scraping automation
- leaderboard supports per-workout ranking, weekly points, and monthly rollup

## 2) System Overview

```text
Members
  -> Expo mobile app
  -> Supabase API gateway
  -> Postgres + Auth + Storage + Realtime

Admins
  -> Expo mobile app (admin screens)
  -> Supabase API gateway
  -> publish/edit workouts, review OCR drafts, manage exercises

Story screenshot OCR flow
  -> Group member uploads in app, OR admin drops screenshots into uploads/ and runs the OCR scripts
  -> Group-scoped upload policy check
  -> Supabase Storage batch upload
  -> Trusted OCR processor
  -> Postgres draft workout data
  -> Admin review
  -> Published workout visible in app

Ops
  -> Caddy / gateway / TLS
  -> Hetzner backups + Postgres dumps
  -> Uptime / container / host monitoring
```

System intent:
- the mobile app is a thin client for authentication, reading workouts, and writing results
- business rules live primarily in Postgres, RLS policies, SQL views, and Edge Functions
- anything that can affect many users at once, such as workout publishing or OCR imports, must remain admin-controlled
- screenshots are always provided by a person; trusted backend code remains the only place allowed to write privileged batch data

## 3) Architecture Principles
- Keep route files thin; feature modules own business logic.
- Database schema changes happen only through ordered SQL migrations.
- Every user-facing table must have RLS enabled before release.
- Service role credentials must never ship inside the mobile app.
- OCR import is assistive only; manual admin override must always exist.
- Start lean and explicit over clever and abstracted.

## 4) Repository Layout

```text
SyncLift/
  mobile/                      # Expo app (Android + iOS)
  supabase/                    # Database, policies, seeds, edge functions
    migrations/
    seeds/
    functions/
  infra/                       # Deployment and ops assets
    docker/
    caddy/
    backup/
    monitoring/
    cron/
  scripts/                     # Dev and CI helper scripts
  docs/                        # Product and technical documentation
  uploads/                     # Local drop folder for manual screenshot imports (contents git-ignored)
```

Ownership rules:
- `mobile/` owns presentation, navigation, validation, and client-side state
- `supabase/` owns schema, security rules, backend workflows, and derived SQL views
- `infra/` owns deployment topology, TLS, backups, cron, and monitoring
- `docs/` records decisions that should survive implementation changes

## 5) Mobile App Architecture

### 5.1 Folder Shape
```text
mobile/
  app/                         # Expo Router route files only
    _layout.tsx
    (auth)/
      sign-in.tsx
      verify.tsx
    (tabs)/
      this-week.tsx
      leaderboard.tsx
      profile.tsx
    workout/
      [id].tsx
    exercise/
      [id].tsx
    admin/
      workouts.tsx
      review-ocr.tsx
  src/
    features/
      auth/
      workouts/
      exercises/
      results/
      leaderboard/
      admin/
    components/
      ui/
      forms/
    hooks/
    lib/
      supabase.ts
      query-client.ts
      env.ts
    types/
      db.ts
      domain.ts
    utils/
    constants/
  assets/
  app.config.ts
  package.json
  tsconfig.json
  .env.example
```

### 5.2 Layering Rules
- `app/` files compose screens and navigation only.
- `src/features/*` owns queries, mutations, selectors, forms, and domain UI.
- `src/lib/supabase.ts` is the only place that creates the client.
- Shared UI belongs in `src/components`, not inside feature folders, only when reused.
- DB-generated types stay separate from app-level domain types.

### 5.3 Mobile Responsibilities
- sign-in and session restore
- fetch the current week of published workouts
- display workout details, exercises, and history
- submit or update the current user's result entry
- display leaderboard views from backend-derived data
- expose admin-only screens when the signed-in user has admin rights

### 5.4 Mobile Non-Responsibilities
- no service-role operations
- no leaderboard calculation logic that can diverge from backend results
- no direct OCR parsing
- no permission checks implemented only in UI

## 6) Backend Architecture

### 6.1 Supabase Scope
Supabase provides:
- Auth for magic-link sign-in
- Postgres for domain data and SQL-derived leaderboard logic
- Realtime for optional live refresh of workout/result updates
- Storage for optional workout images or OCR artifacts
- Storage for uploaded story screenshots and avatar images
- trusted screenshot ingest Edge Functions plus OCR processing scripts or server-side jobs
- Edge Functions only if we later decide they add value for orchestration

### 6.2 Proposed Backend Structure
```text
supabase/
  migrations/
    0001_init.sql
    0002_rls_and_index_hardening.sql
    0003_default_group_bootstrap.sql
  seeds/
    0001_admin_seed.sql
    0002_exercise_seed.sql
  functions/
    ocr-sync/
      index.ts
    review-notify/
      index.ts
    weekly-maintenance/
      index.ts
```

### 6.3 Core Domains
- Identity: `profiles`
- Membership: `groups`, `group_members`
- Training content: `workouts`, `workout_exercises`, `exercises`
- Athlete input: `result_entries`, optional `exercise_logs`
- OCR/admin queue: uploaded screenshot batches, draft workouts, draft exercise mappings, import audit data
- Reporting: SQL views or materialized views for leaderboard projections

## 7) Data Model Blueprint

### 7.1 Core Tables
- `profiles`
  - one row per authenticated user
  - stores display name, avatar metadata, timezone preference if needed later, and role flags
- `groups`
  - logical container for the training community
  - MVP can start with one group, but schema should not hardcode that assumption
- `group_members`
  - joins users to groups
  - supports member state such as active/inactive if needed
- `workouts`
  - one scheduled workout entry
  - stores workout date, title, description, source type, publish state, and optional raw OCR text
- `exercises`
  - canonical exercise catalog
  - stores name, aliases, description, YouTube/tutorial URL, and draft/published state if needed
- `workout_exercises`
  - ordered relation between workouts and exercises
- `result_entries`
  - the user's main score submission for a workout
  - stores normalized score data plus freeform notes
- `exercise_logs`
  - optional finer-grained data for per-exercise loads or split details

### 7.2 Admin/OCR Tables
Recommended additions for clean workflow separation:
- `ocr_import_runs`
  - one record per scheduled OCR attempt
  - stores source metadata, started/completed timestamps, status, and raw payload pointer
- `workout_drafts`
  - stores parsed but unpublished workout data
  - prevents partially trusted OCR output from polluting published workout rows
- `exercise_drafts` or `exercise_alias_queue`
  - captures unknown OCR exercise names awaiting admin mapping
- `admin_audit_log`
  - optional but useful for publish/edit traceability

### 7.3 Relationship Rules
- a user can belong to many groups, though MVP likely uses one
- a workout belongs to one group
- a workout can reference many exercises
- a user can have one active result entry per workout unless versioning is added explicitly
- draft OCR entities must not be mixed into published user-facing queries

## 8) Key User and System Flows

### 8.1 Magic Link Auth Flow
1. User enters email in mobile app.
2. Supabase Auth sends magic link through configured SMTP relay.
3. User opens the link and completes session creation.
4. App restores session and calls `ensure_default_group_membership()`.
5. The first authenticated user in a fresh environment creates or claims the default group as admin; later users join as members.
6. App fetches `profiles` and group membership context.
7. UI gates admin screens based on backend-approved role data.

### 8.2 Workout Read Flow
1. App requests published workouts for the current week in `Europe/Belgrade`.
2. Backend returns only published workouts visible to the user's group.
3. App fetches linked exercises and the current user's existing result entry.
4. User opens workout detail and sees description, exercise links, and prior result context.

### 8.3 Result Submission Flow
1. User opens workout detail and fills score form.
2. Client validates shape and submits mutation.
3. Database policy ensures the user can write only their own result entry.
4. Backend updates leaderboard views implicitly through query logic.
5. App refreshes result history and ranking views.

### 8.4 Story Screenshot OCR and Publish Flow
1. A user who belongs to the group opens the story screenshot upload screen.
2. The backend checks the group policy:
   - `admins_only`
   - `members_can_upload`
3. The uploader submits exactly six screenshots, one for each weekday from Monday through Saturday.
4. Screenshots are stored in Supabase Storage under the uploader's own folder plus a batch id.
5. A trusted OCR processor downloads the batch, normalizes filenames by weekday, and runs the existing OCR/parser flow.
6. The processor creates an import run plus workout drafts.
7. Known exercise aliases map directly to canonical `exercises`.
8. Unknown names land in draft mapping tables for admin review.
9. Admin reviews draft workout and exercise mappings.
10. Only after admin publish does a workout become visible to members.

### 8.5 Failure Handling
- if OCR fails completely, admin enters workout manually
- if OCR partially succeeds, drafts remain editable instead of auto-publishing
- import runs should be auditable so failures are diagnosable later
- if app upload or OCR processing fails, admin can still run the local manual import flow from a trusted machine

## 9) Leaderboard Architecture

### 9.1 Required Outputs
- per-workout ranking
- weekly points table
- monthly points rollup

### 9.2 Rules Locked by MVP Plan
- points mapping: `1st=10`, `2nd=8`, `3rd=6`, `4th=5`, `5th=4`, `6th=3`, `7th=2`, `8th+=1`
- ties receive the same points
- weekly top spot can have co-winners
- monthly leaderboard uses calendar month boundaries
- all cutoffs are evaluated in `Europe/Belgrade`

### 9.3 Implementation Guidance
- store raw result data in `result_entries`
- use SQL views for per-workout rank and weekly/monthly aggregation
- start with normal views unless performance proves materialized views are needed
- centralize score interpretation rules in SQL or a trusted backend layer, not in the app

## 10) Security and Access Model

### 10.1 Role Boundaries
- regular members can read published workouts, exercises, their membership context, and allowed leaderboard views
- regular members can create/update only their own result entries
- admins can create, edit, publish, archive, and review workout-related content
- service-role contexts can process OCR imports and trusted maintenance tasks

### 10.2 Required RLS Posture
- RLS enabled on every user-facing table
- deny by default, then add explicit policies
- admin access should be backed by DB-readable role state, not UI assumptions
- draft OCR tables should be admin-only
- default-group bootstrap must stay server-enforced and idempotent; the app can trigger it, but cannot mint arbitrary admin access

### 10.3 Secret Boundaries
- mobile app uses only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- service role key exists only in trusted runtime environments
- SMTP credentials, cron secrets, and OCR provider tokens live only in deployment secrets

### 10.4 Network and Platform Safeguards
- enforce reverse-proxy or gateway rate limiting for auth and public endpoints
- restrict CORS to approved origins
- define access token TTL, refresh rotation, and revocation behavior before production
- terminate TLS at the edge and keep internal service exposure minimal

## 11) Deployment Topology

### 11.1 Runtime Shape
- Hetzner VPS hosts the self-managed Supabase stack
- Caddy handles TLS and public routing
- Supabase services run in containers
- cron jobs trigger OCR sync on schedule
- backups and monitoring run as first-class operational components

### 11.2 Ops Baseline
- Hetzner server backups enabled
- nightly Postgres dumps copied to external storage
- restore checks executed periodically
- uptime monitoring tracks public endpoints
- container/host alerts watch CPU, RAM, disk, and restart loops

### 11.3 Scaling Trigger
- move from 4 GB to 8 GB RAM when sustained memory pressure or restart churn appears

## 12) Environment Files

```text
mobile/.env.example
  EXPO_PUBLIC_SUPABASE_URL=
  EXPO_PUBLIC_SUPABASE_ANON_KEY=

supabase/.env.example
  POSTGRES_PASSWORD=
  JWT_SECRET=
  ANON_KEY=
  SERVICE_ROLE_KEY=
  ADMIN_SEED_EMAIL=
  SMTP_HOST=
  SMTP_PORT=587
  SMTP_USER=
  SMTP_PASS=
  SMTP_SENDER_NAME=
  SMTP_ADMIN_EMAIL=
  RESEND_FROM_EMAIL=

infra/.env.example
  OCR_CRON_SECRET=
  SUPABASE_URL=
  APP_BASE_URL=
```

Rules:
- example env files contain placeholders only
- committed code must never contain real secret material
- `SUPABASE_URL` is the canonical target for cron-triggered function calls
- `APP_BASE_URL` is the public user-facing host and may differ from the API endpoint

## 13) Delivery and Release Rules

### 13.1 Development Workflow
1. Build mobile features against generated DB types and stable migrations.
2. Add schema changes through SQL migrations only.
3. Keep Edge Function code versioned in repo.
4. Test internally through Expo Go and later internal distribution tracks.
5. Deploy from `main` using a migration and function checklist.

### 13.2 Required Quality Gates for New Domains
Any new domain should include:
- migration
- RLS policies
- generated TypeScript type refresh
- at least one verification path, either SQL checks or integration tests

## 14) Non-Negotiable Engineering Rules
- Route layer stays thin; feature modules own business logic.
- No direct production writes to user-facing tables without RLS.
- OCR import must always preserve manual admin override.
- Published user experiences must read from trusted published data only, never directly from OCR drafts.
- Leaderboard calculations must come from a single backend source of truth.

## 15) First Build Order
Recommended implementation order:
1. Bootstrap Expo app shell and auth flow.
2. Create base schema for profiles, groups, workouts, exercises, and results.
3. Add RLS and admin role enforcement.
4. Build weekly workout feed and workout detail screens.
5. Build result entry flow and personal history.
6. Add leaderboard SQL views and screens.
7. Add admin CRUD for workouts and exercises.
8. Add OCR draft ingestion and admin review queue.

## 16) Open Implementation Items
- finalize exact admin role representation in `profiles` or membership tables
- decide whether exercise aliases live in a JSON column or dedicated alias table
- decide whether leaderboard views need materialization after real usage data appears
- finalize Resend sender identity and verified domain
- define access token TTL, refresh token rotation policy, and revocation behavior for production
- decide whether multi-group support should replace the current default-group auto-join bootstrap before production
