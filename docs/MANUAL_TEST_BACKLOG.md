# SyncLift Manual Test Backlog

## Purpose
This is the running backlog of manual product checks to perform before we trust major flows in production-like use.

Use it as:
- a later testing checklist
- a regression list after backend changes
- a handoff document for final QA passes

## Status Legend
- `Not run`
- `Needs retest`
- `Passed`
- `Blocked`

## 1) Auth and Session

### 1.1 Magic link sign-in
- Status: `Not run`
- Steps:
  1. Open the app without dev bypass.
  2. Request a magic link from `sign-in`.
  3. Open the email link on the target device.
  4. Confirm the app restores the session and lands in the authenticated area.
- Verify:
  - no callback errors
  - session persists across app refresh/reopen
  - sign-out clears the session cleanly

### 1.2 First-user bootstrap
- Status: `Not run`
- Steps:
  1. Sign in with a fresh account in an empty environment.
  2. Confirm default group membership is created automatically.
- Verify:
  - profile row exists
  - group membership exists
  - first user gets admin role if expected for bootstrap

### 1.3 Member session vs admin session
- Status: `Not run`
- Steps:
  1. Sign in as a non-admin.
  2. Confirm admin routes are blocked.
  3. Sign in as an admin.
  4. Confirm admin routes are accessible.

### 1.4 Admin/member management guardrails
- Status: `Not run`
- Steps:
  1. Sign in as an admin.
  2. Attempt to demote or deactivate another admin.
  3. Attempt to demote or deactivate the last active admin in the group.
- Verify:
  - allowed changes succeed for normal cases
  - the last active admin cannot be removed from active admin state

## 2) OCR Import and Draft Review

### 2.0 Story screenshot upload access policy
- Status: `Not run`
- Steps:
  1. Sign in as an admin in a group.
  2. Open `Story Uploads`.
  3. Switch the policy to `admins_only`.
  4. Sign in as a non-admin member of the same group.
  5. Confirm the upload screen is readable but not submittable.
  6. Switch the policy back to `members_can_upload`.
- Verify:
  - only same-group users can access their group's upload flow
  - non-members cannot upload for another group
  - admins can change the group upload policy
  - members can only upload when the policy allows it

### 2.0a Story screenshot batch upload
- Status: `Not run`
- Steps:
  1. Open `Story Uploads`.
  2. Select exactly six screenshots, one for each weekday from Monday through Saturday.
  3. Submit the batch.
- Verify:
  - the batch is created successfully
  - all six files land in the `story-screenshots` bucket under the uploader folder and batch id
  - the batch shows up in recent uploads with status `uploaded`
  - duplicate weekday assignment is not possible
  - incomplete upload sets are blocked cleanly

### 2.0b OCR processing of uploaded screenshots
- Status: `Not run`
- Steps:
  1. Upload a valid screenshot batch through the app.
  2. Run the trusted processor against that batch.
  3. Open the OCR review queue.
- Verify:
  - the upload batch moves through `processing` to `processed`
  - a linked import run is created
  - draft workouts appear in OCR review
  - source metadata references the story screenshot batch

### 2.1 Manual screenshot ingest output
- Status: `Not run`
- Steps:
  1. Drop six screenshots into `uploads/story-screenshots/YYYY-MM-DD/`.
  2. Run the manual OCR ingest script.
- Verify:
  - `parsed-workouts.json` is created
  - six workouts are detected
  - weekday/date mapping looks correct

### 2.2 Sync parsed OCR drafts to Supabase
- Status: `Needs retest`
- Steps:
  1. Run the manual sync script against a parsed batch.
  2. Open the admin OCR queue.
- Verify:
  - one import run is created
  - six draft rows are created
  - imported metadata looks correct in the queue

### 2.3 Review OCR draft detail
- Status: `Not run`
- Steps:
  1. Open one OCR draft detail screen.
  2. Inspect raw OCR text, parsed segments, and template alignment.
- Verify:
  - details match the imported screenshot content
  - status badges and metadata are correct

### 2.4 Approve/reject draft
- Status: `Not run`
- Steps:
  1. Approve one draft.
  2. Reject another draft.
  3. Publish an approved draft, then try to review it again.
- Verify:
  - review status persists after reload
  - rejected draft cannot be published
  - published drafts can no longer be approved/rejected again

### 2.5 Publish approved draft to workout
- Status: `Not run`
- Steps:
  1. Try to publish a draft that is still `pending_review`.
  2. Approve a draft with unresolved exercise mappings and try to publish it.
  3. Resolve or ignore the unresolved mappings.
  4. Trigger publish.
  5. Open the resulting workout.
- Verify:
  - pending-review drafts are blocked from publishing
  - drafts with unresolved mappings are blocked from publishing
  - a `workouts` row is created or updated
  - the draft gets `published_workout_id`
  - OCR import run moves to `processed` once no drafts remain pending

### 2.6 Import runs audit trail
- Status: `Not run`
- Steps:
  1. Open the import runs admin flow once UI exists.
  2. Open one import run detail.
- Verify:
  - run-level counts match the linked draft states
  - mapping counts match the linked draft exercise mapping states
  - unresolved mapping and unresolved draft counts are accurate
  - parser version and source metadata look correct
  - processed vs pending state is accurate

### 2.7 Draft exercise mapping review
- Status: `Not run`
- Steps:
  1. Open an OCR draft that contains both known and unknown movement lines once mapping UI exists.
  2. Review the extracted exercise mappings for that draft.
  3. Trigger a manual mapping refresh.
  4. Resolve one unresolved line to a canonical exercise.
  5. Ignore one line that should not create a workout-exercise link.
- Verify:
  - resolved mappings point to the expected canonical exercises
  - unresolved mappings stay visible for review
  - ignored mappings do not get linked into the published workout
  - manual refresh does not duplicate mapping rows
  - source line text and segment order are preserved

## 3) Exercise Catalog and Workout Linking

### 3.1 Starter exercise catalog
- Status: `Needs retest`
- Verify:
  - seeded exercise catalog exists in Supabase
  - canonical names, aliases, descriptions, and tutorial URLs look sensible

### 3.2 Auto-link exercises on draft publish
- Status: `Not run`
- Steps:
  1. Publish an OCR draft with known movements.
  2. Inspect the resulting workout detail.
- Verify:
  - `workout_exercises` rows are created
  - exercise order matches workout text order
  - linked exercise detail screens open correctly

### 3.3 No false-positive movement matches
- Status: `Not run`
- Steps:
  1. Publish multiple workouts with overlapping phrases.
  2. Review linked exercises.
- Verify:
  - workout links do not include unrelated exercises
  - ambiguous aliases are acceptable or clearly noted

### 3.4 Admin exercise catalog management
- Status: `Not run`
- Steps:
  1. Create a new exercise as an admin.
  2. Edit its aliases, description, and tutorial URL.
  3. Change its status from `draft` to `published` and back if the UI allows it.
  4. Try saving a tutorial URL without `http://` or `https://`.
- Verify:
  - create/update/status changes persist after reload
  - canonical name trimming and alias cleanup behave sensibly
  - published exercises remain visible to member-facing flows
  - invalid tutorial URLs are rejected cleanly

## 4) Workout Publishing and Admin Queue

### 4.1 Admin workout list after publish
- Status: `Not run`
- Steps:
  1. Publish at least one workout.
  2. Open `/admin/workouts`.
- Verify:
  - published count updates
  - the published workout appears in the list
  - badge/status is correct

### 4.2 Member weekly feed after publish
- Status: `Not run`
- Steps:
  1. Publish a workout dated in the current Belgrade week.
  2. Open `This Week` as a member.
- Verify:
  - workout appears in feed
  - date grouping is correct for Europe/Belgrade

### 4.3 Workout detail after publish
- Status: `Not run`
- Steps:
  1. Open the published workout detail.
- Verify:
  - title/date/description render correctly
  - linked exercises render correctly
  - raw text fallback is not obviously broken

### 4.4 Manual admin workout create/edit/status
- Status: `Not run`
- Steps:
  1. Create a workout manually as an admin.
  2. Edit the workout title/date/raw text.
  3. Publish or archive it.
  4. Try saving a workout with a blank/whitespace-only title.
  5. Re-apply the same status twice in a row.
- Verify:
  - manual workout rows are created and updated correctly
  - status transitions persist after reload
  - linked exercises refresh when raw text changes
  - blank titles are rejected cleanly
  - no-op status changes do not create confusing duplicate activity/noise

### 4.4a Manual workout curated exercise links
- Status: `Not run`
- Steps:
  1. Open a manual workout edit flow once UI exposes curated exercise management.
  2. Add multiple linked exercises explicitly and save.
  3. Reorder them and add notes to one link.
  4. Remove one linked exercise and save again.
  5. Try saving malformed exercise link data through the UI if possible, or verify the UI prevents it.
- Verify:
  - the workout detail linked exercises match the curated selection exactly
  - sort order persists after reload
  - per-link notes persist after reload
  - removed links are actually deleted, not left behind from prior raw-text matching
  - invalid or unknown exercise ids are rejected cleanly

### 4.5 Group members admin management
- Status: `Not run`
- Steps:
  1. Open the members admin flow once UI exists.
  2. List members for the active group.
  3. Promote one member to admin.
  4. Deactivate one member.
  5. Repeat the same role/status action again without changing anything.
- Verify:
  - member list ordering and metadata look correct
  - role updates persist after reload
  - status updates persist after reload
  - admin guardrails still prevent leaving the group without an active admin
  - no-op role/status actions do not create confusing duplicate changes

### 4.5a Admin workout detail
- Status: `Not run`
- Steps:
  1. Open a future admin workout detail screen once it consumes the new read model.
  2. Compare the detail view with the underlying workout row, linked exercises, and published OCR metadata.
- Verify:
  - linked exercise count matches `workout_exercises`
  - linked result count and latest result timestamp are correct
  - OCR-linked workouts show source draft/import run metadata
  - linked exercises preserve sort order and notes

### 4.5b Admin exercise detail
- Status: `Not run`
- Steps:
  1. Open a future admin exercise detail screen once it consumes the new read model.
  2. Compare the detail view with known workout links and draft mappings.
- Verify:
  - linked workout counts are correct
  - published workout count is correct
  - draft mapping and unresolved mapping counts are correct
  - recent workouts are ordered newest first

### 4.5c Admin member detail
- Status: `Not run`
- Steps:
  1. Open a future member detail screen once it consumes the new read model.
  2. Compare the aggregate stats with the member's real result history in the same group.
- Verify:
  - summary counts match the member stats RPC
  - recent results are ordered newest first
  - recent result previews link to the correct workouts/results
  - role/status/joined date match membership data

### 4.6 Admin dashboard summary
- Status: `Not run`
- Steps:
  1. Open the future admin dashboard/home screen once UI exists.
  2. Compare the displayed summary counts with the current real state.
- Verify:
  - active member and active admin counts are correct
  - pending drafts and unresolved mappings match OCR review data
  - pending import run count matches import run data
  - published-this-week count follows the group timezone

### 4.7 Admin activity trail
- Status: `Not run`
- Steps:
  1. As an admin, review or publish an OCR draft.
  2. Change a member role or status.
  3. Create or edit an exercise or workout.
  4. Open the future admin activity/audit screen once UI exists.
- Verify:
  - newest events appear first
  - actor identity is shown correctly
  - event type, entity type, and timestamps are correct
  - payload details reflect the action that actually happened
  - entity-filtered activity views only show the matching record history

### 4.8 Admin attention feed
- Status: `Not run`
- Steps:
  1. Open the future admin attention/dashboard UI once it consumes the new feed.
  2. Compare the feed items with the current real group state.
- Verify:
  - pending draft, unresolved mapping, and pending import run items appear when expected
  - no-workout/no-this-week items appear only when the group state actually warrants them
  - links point to the correct admin detail screens

## 5) Result Submission and History

### 5.1 Submit first result
- Status: `Not run`
- Steps:
  1. Open a published workout as a real member.
  2. Submit a result.
- Verify:
  - result saves successfully
  - no RLS/auth error
  - returning to the workout reflects the saved result state

### 5.2 Edit existing result
- Status: `Not run`
- Steps:
  1. Reopen the same workout result form.
  2. Edit the score and notes.
  3. Archive or unpublish the workout and try editing again as the same member.
- Verify:
  - form prefills existing values
  - update succeeds
  - edited value appears in history/detail
  - `submitted_at` ordering stays stable after edit
  - edits are blocked once the workout is no longer published

### 5.3 Result Detail screen
- Status: `Not run`
- Steps:
  1. Open history.
  2. Open one result detail screen.
- Verify:
  - dedicated fetch works directly by result id
  - metadata, notes, and workout links are correct

### 5.4 History list
- Status: `Not run`
- Steps:
  1. Submit multiple results across days/weeks.
  2. Open `History`.
- Verify:
  - chronological ordering is correct
  - week grouping is correct
  - notes and score type pills are correct

## 6) Leaderboard

### 6.1 Weekly leaderboard
- Status: `Not run`
- Steps:
  1. Have multiple members submit results for the same week.
  2. Open weekly leaderboard.
- Verify:
  - standings load from live RPC
  - current user position is correct
  - points match the ranking rules

### 6.2 Monthly leaderboard
- Status: `Not run`
- Steps:
  1. Ensure there are results spanning the current month.
  2. Open monthly leaderboard.
- Verify:
  - date window is correct
  - monthly totals look plausible

### 6.3 Time vs non-time ranking direction
- Status: `Not run`
- Steps:
  1. Submit `time` results where lower is better.
  2. Submit `weight` results where higher is better.
  3. Submit `rounds_reps` results where rounds tie but reps differ.
- Verify:
  - leaderboard ordering is correct for both cases
  - `rounds_reps` ties are broken by reps, not just rounds

## 7) Profile and Account

### 7.1 Profile summary
- Status: `Not run`
- Verify:
  - role, email, display name, and avatar appear correctly
  - admin shortcuts appear only for admins
  - summary stats match the real logged-result counts for the active group

### 7.1a Member detail stats
- Status: `Not run`
- Steps:
  1. Open a future member detail screen as an admin once it exists.
  2. Compare the displayed counts with the member's real results in the active group.
- Verify:
  - total results, workouts completed, notes count, and this-week count are correct
  - top score type matches the member's most common logged result type
  - role/status/joined date match group membership data

### 7.2 Complete profile and avatar upload
- Status: `Not run`
- Steps:
  1. Use a new user flow.
  2. Complete profile and upload avatar.
- Verify:
  - values persist after reload
  - avatar displays in profile and leaderboard where applicable

### 7.3 Member attention feed
- Status: `Not run`
- Steps:
  1. Open the future member notifications/attention UI once it consumes the feed.
  2. Check it before and after completing profile fields, publishing workouts, and logging results.
- Verify:
  - profile completion/avatar prompts appear only when those fields are missing
  - weekly workout/result prompts react correctly to live published workouts and result submissions
  - progress items reflect current-week result counts
  - links point to real workout/profile/result routes

## 8) Profile Sub-Screens and Settings

### 8.0a Edit Profile
- Status: `Not run`
- Steps:
  1. Open Profile > Edit Profile.
  2. Change the display name and save.
  3. Go back to Profile and verify updated name.
- Verify:
  - name persists after reload
  - dirty tracking only shows Save when name has changed
  - empty name is handled gracefully

### 8.0b Preferences
- Status: `Not run`
- Steps:
  1. Open Profile > Preferences.
  2. Toggle placeholder notification options.
  3. Tap "Score format" and "Export my results".
- Verify:
  - coming-soon placeholders are polished and obvious
  - screen does not crash

### 8.0c Account Settings
- Status: `Not run`
- Steps:
  1. Open Profile > Account Settings.
  2. Verify email and role are displayed correctly.
  3. Tap sign out and confirm the dialog.
  4. Tap "Delete Account" and verify it shows the placeholder message.
- Verify:
  - identity info matches the authenticated session
  - sign out confirmation dialog appears
  - delete account shows support message

### 8.0d Admin Exercise Library
- Status: `Not run`
- Steps:
  1. Open Admin > Exercise Library.
  2. Search for an exercise by canonical name and by alias.
  3. Filter by Published and Draft segments.
  4. Tap an exercise card to navigate to detail.
- Verify:
  - search filters correctly by name and aliases
  - segment filter works (All / Published / Draft)
  - Create Exercise button navigates to form
  - cards show correct status, aliases, tutorial indicator

### 8.0e Admin Activity Log
- Status: `Not run`
- Steps:
  1. Perform several admin actions (create workout, change member role, etc.).
  2. Open Admin > Activity Log.
- Verify:
  - events appear in chronological order (newest first)
  - actor names are displayed correctly
  - event descriptions are human-friendly, not raw event codes
  - destructive events (deactivation, archival) are visually distinct
  - payload summaries are compact and informative

## 9) Regression Checks After Backend Changes

### 8.1 Type and data regression smoke test
- Status: `Passed`
- Note:
  - covered by Playwright web dev-bypass smoke test on `2026-03-15`
  - screenshots saved in `mobile/e2e-artifacts/`
- Verify after major backend changes:
  - This Week still loads
  - Workout Detail still loads
  - Exercise Detail still loads
  - Admin Workouts still loads
  - OCR queue still loads
  - Admin Workout Detail still loads
  - Manage Workout Exercises still loads

### 8.2 Dev bypass sanity
- Status: `Passed`
- Note:
  - covered by Playwright web dev-bypass smoke test on `2026-03-15`
  - exercised route flow:
    - `/profile`
    - `/story-uploads`
    - `/admin`
    - `/admin/activity`
    - `/admin/imports`
    - `/admin/exercises`
    - `/admin/workouts`
    - `/admin/workouts/[id]`
    - `/admin/workouts/[id]/exercises`
    - `/exercise/[id]`
    - `/admin/review-ocr`
    - `/this-week`
    - `/profile/edit`
    - `/profile/preferences`
    - `/profile/account`
- Verify:
  - web dev bypass still works for UI inspection
  - fixture-backed screens do not crash
  - admin-only routes redirect non-admin dev personas away correctly

## 9) Suggested Manual Test Order

When you’re ready for a real QA pass, do them in this order:
1. Auth and session
2. OCR import and draft review
3. Draft exercise mapping review
4. Publish approved draft to workout
5. Exercise linking verification
6. Exercise/admin CRUD verification
7. Admin exercise library browse/search
8. Admin activity log
9. Member weekly feed and workout detail
10. Submit result and edit result
11. History and Result Detail
12. Weekly and monthly leaderboard
13. Profile and onboarding polish checks
14. Profile sub-screens (edit, preferences, account)
15. Member attention feed
16. Members/admin management checks
17. Import run audit checks
