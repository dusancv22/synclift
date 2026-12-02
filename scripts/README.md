# Scripts

Helper scripts for the screenshot import pipeline and local demo data. See `docs/STORY_SCREENSHOT_INGEST_PLAN.md` for how they fit together.

## Demo data

- `seed_demo_data.sql` seeds invented demo users, a training week of workouts, results, an OCR import run and admin activity into a local Supabase database. It is idempotent: all rows use fixed UUIDs and `ON CONFLICT` upserts.

## OCR import (Windows only)

The OCR scripts use the Windows OCR engine (`Windows.Media.Ocr`) through the `winrt` packages in `requirements-story-ocr.txt`.

```powershell
python -m venv .venv-story-ocr
.\.venv-story-ocr\Scripts\pip install -r scripts\requirements-story-ocr.txt
```

- `manual_story_ingest.py` validates a folder of six weekly screenshots (`Ponedeljak` to `Subota`), normalizes the filenames, runs OCR and writes parsed workout JSON.
- `manual_story_sync_to_supabase.py` writes that JSON into Supabase as one `ocr_import_runs` row plus `workout_drafts` rows, for admin review in the app. Needs `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the environment.
- `process_story_upload_batch.py` processes a screenshot batch uploaded through the app: it downloads the files from Supabase Storage, runs the two scripts above and updates the batch status. Needs the same environment variables.
- `story_ocr_prototype.py` holds the OCR and parsing code used by `manual_story_ingest.py`. Run it directly with `--input-dir <folder>`.

Each screenshot's weekday comes from its filename (`Ponedeljak` to `Subota`). For in-app uploads, `process_story_upload_batch.py` names the files after the day the uploader picked.

**Prototype limitation:** the parser currently aligns each weekday's OCR output to a fixed template taken from the original sample week (`EXPECTED_STORY_LINES` in `story_ocr_prototype.py`). New workouts are therefore not parsed correctly yet. General parsing is planned.

The scripts read configuration from the shell environment only. Never use the service-role key in the mobile app.
