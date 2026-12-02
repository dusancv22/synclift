# Supabase Backend

This directory owns the backend source of truth for SyncLift.

Contents:
- `migrations/` for ordered SQL schema changes
- `seeds/` for local or bootstrap seed data
- `functions/` for Edge Functions such as OCR sync and admin workflows
- `config.toml` for per-function runtime settings like `verify_jwt`

Current backend baseline:
- `0001_init.sql` creates the core schema, helper functions, triggers, and initial RLS policies
- `0002_rls_and_index_hardening.sql` hardens the initial RLS setup and adds missing FK indexes
- `0003_default_group_bootstrap.sql` adds `ensure_default_group_membership()` for first-admin and default-group bootstrap

Bootstrap flow:
- the first authenticated user who calls `ensure_default_group_membership()` becomes the admin of the default `synclift-crew` group
- later authenticated users join the same default group as members
- the mobile auth bootstrap now calls this RPC before reading profile and membership state

Seed notes:
- `seeds/0001_admin_seed.sql` is still useful for assigning an explicit admin by email in a trusted SQL context
- `seeds/0002_exercise_seed.sql` provides a small starter exercise catalog for local and dev environments

Rules:
- apply schema changes through migrations only
- keep service-role usage inside trusted backend contexts only
- add RLS policies before exposing new tables to the app

Edge Function notes:
- `functions/ocr-sync`, `functions/review-notify` and `functions/weekly-maintenance` are placeholders. Each returns a JSON stub describing its planned job and does no work yet.

Local development:
- `config.toml` holds the Supabase CLI settings for `supabase start`
- `supabase start` applies every migration in `migrations/` to a fresh local database
- load demo data with `scripts/seed_demo_data.sql` (see the root `README.md`)
