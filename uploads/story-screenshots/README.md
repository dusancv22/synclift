# Manual Story Uploads

Use this folder to import a training week from screenshots without going through the in-app upload. Its contents are git-ignored, except this README.

## Weekly Folder Contract

Create one subfolder per training week:

`uploads/story-screenshots/YYYY-MM-DD/`

Example:

`uploads/story-screenshots/2026-03-09/`

Inside that folder, upload exactly six screenshots, one for each training day:

- `Ponedeljak_01.png`
- `Utorak_01.png`
- `Sreda_01.png`
- `Cetvrtak_01.png`
- `Petak_01.png`
- `Subota_01.png`

Notes:

- `.png`, `.jpg`, `.jpeg`, and `.webp` are accepted
- filenames may include extra separators or numbering, but they must still clearly contain the weekday name
- the import script normalizes everything into canonical `.png` files before OCR
- the names are the Serbian weekdays Monday to Saturday; a synthetic example screenshot is in `docs/images/ocr-sample-screenshot.png`
- the OCR parser is still a prototype, see `scripts/README.md`

## Import Command

From the repo root, run:

```powershell
.\.venv-story-ocr\Scripts\python.exe scripts\manual_story_ingest.py --input-dir uploads\story-screenshots\2026-03-09 --check-support
```

If you omit `--input-dir`, the script will use the latest week folder under `uploads/story-screenshots/`.

The parsed JSON output goes to:

` .tmp-py/manual-story-ingest/<week>/parsed-workouts.json `

The script also keeps:

- normalized input copies
- OCR-ready image variants
- OCR support-check results
- draft-row shaped JSON data that matches the Supabase OCR draft tables

## Supabase Sync

After reviewing the parsed JSON, push it into the admin draft queue with:

```powershell
$env:SUPABASE_URL="https://<project-ref>.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="<service_role_key>"
.\.venv-story-ocr\Scripts\python.exe scripts\manual_story_sync_to_supabase.py --input-json .tmp-py\manual-story-ingest\2026-03-09\parsed-workouts.json --group-slug synclift-crew
```

Optional attribution:

```powershell
.\.venv-story-ocr\Scripts\python.exe scripts\manual_story_sync_to_supabase.py --input-json .tmp-py\manual-story-ingest\2026-03-09\parsed-workouts.json --group-slug synclift-crew --created-by-email admin@example.com
```
