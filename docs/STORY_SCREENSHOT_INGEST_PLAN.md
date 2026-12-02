# Story Screenshot Ingest

## Purpose

The coach posts each training week as six images, one per training day (Monday to Saturday). This document describes how those screenshots get into SyncLift as reviewable workout drafts.

Screenshots are always provided by a person. SyncLift does not collect them automatically from any social network.

There are two supported paths. Both end in the same admin review queue, and nothing is published without an admin approving it.

```text
Path A: in-app upload                       Path B: manual folder
  group member or admin uploads six            admin copies six screenshots into
  screenshots in the app                       uploads/story-screenshots/<week>/
  -> Supabase Storage (story-screenshots)      -> scripts/manual_story_ingest.py (OCR)
  -> story_upload_batches row (uploaded)       -> scripts/manual_story_sync_to_supabase.py
  -> scripts/process_story_upload_batch.py
     (download, OCR, sync)
                 \                                  /
                  -> ocr_import_runs + workout_drafts
                  -> admin review in the app (approve / reject, map exercises)
                  -> published workouts
```

## Path A: in-app upload

### Upload permissions

- Uploads are always group-scoped. Only members of a group can upload screenshots for that group.
- Each group has an admin-controlled policy, `story_upload_policy`:
  - `admins_only`
  - `members_can_upload` (default)
- The database enforces this, not the UI: `create_story_upload_batch()` calls `current_user_can_upload_story_screenshots()`, and Storage RLS policies only let a user write to their own folder in the bucket.

Relevant migrations: `0027_story_upload_batches.sql`, `0028_story_upload_policy.sql`.

### Storage

- Screenshots are stored in the private Supabase Storage bucket `story-screenshots`, under the uploader's folder and the batch id.
- Keeping the images in Supabase Storage avoids a second file server and a second permissions model.

### Batch model

`create_story_upload_batch()` creates a batch for a target training week, the app uploads the six files, and `finalize_story_upload_batch()` marks the batch `uploaded`.

Batch states:

- `draft`: created, files still uploading
- `uploaded`: all six files present, waiting for OCR
- `processing`: picked up by the OCR processor
- `processed`: drafts created
- `failed`: OCR or sync failed, error stored on the batch

### Processing

`scripts/process_story_upload_batch.py` runs in a trusted environment with the service-role key. It:

1. picks the latest `uploaded` batch (or the one passed with `--batch-id`)
2. downloads its screenshots from Storage
3. runs `manual_story_ingest.py` (OCR) on them
4. runs `manual_story_sync_to_supabase.py` to write the import run and drafts
5. marks the batch `processed` or `failed`

Today this script is run by hand. Running it on a schedule is planned.

## Path B: manual folder

See `uploads/story-screenshots/README.md` for the folder contract and commands.

## OCR notes

Example input: one screenshot per training day, with the weekday as the title. This example is synthetic: an invented workout rendered on a plain background.

<img src="images/ocr-sample-screenshot.png" alt="Synthetic workout screenshot titled Ponedeljak with an AMRAP 12 minute workout and a deadlift strength part" width="270">

- OCR uses the Windows OCR engine (`Windows.Media.Ocr`) through the `winrt` Python packages, so the import scripts run on Windows only.
- Each screenshot's weekday (`Ponedeljak` to `Subota`, Serbian for Monday to Saturday) comes from its filename, or for in-app uploads from the day the uploader picks for each file. OCR is used to read the workout text, not to detect the day.
- The parser that turns OCR text into a workout is a prototype: it aligns each weekday to a fixed template from the original sample week (see `scripts/README.md`).
- Unknown exercise names become draft exercises that an admin maps to the catalog during review.
- OCR quality depends on screenshot clarity, so admins can always enter or correct a workout by hand.

## Security rules

- Outsiders must never be able to upload for another group. The backend enforces group membership and upload policy.
- The service-role key is used only by trusted scripts, never in the mobile app.

## Planned

- scheduled OCR processing of `uploaded` batches
- cleanup of raw screenshots older than 14 days after processing, while keeping batch, import and audit records
- "missing weekday" warnings and batch retry controls in the app
