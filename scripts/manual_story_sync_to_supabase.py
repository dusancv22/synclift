#!/usr/bin/env python
from __future__ import annotations

import argparse
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlencode
from urllib.request import Request, urlopen


DEFAULT_GROUP_SLUG = "synclift-crew"
DEFAULT_INPUT_ROOT = Path(".tmp-py/manual-story-ingest")


class SupabaseSyncError(RuntimeError):
    pass


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def now_utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def resolve_input_json(input_json: str | None) -> Path:
    if input_json:
        path = Path(input_json)
        if not path.exists():
            raise FileNotFoundError(f"Input JSON not found: {path}")
        return path

    candidates = sorted(DEFAULT_INPUT_ROOT.glob("*/parsed-workouts.json"))
    if not candidates:
        raise FileNotFoundError(
            "No parsed-workouts.json files found under .tmp-py/manual-story-ingest/"
        )

    return candidates[-1]


def make_headers(service_role_key: str, prefer: str | None = None) -> dict[str, str]:
    headers = {
        "apikey": service_role_key,
        "Authorization": f"Bearer {service_role_key}",
        "Content-Type": "application/json",
    }
    if prefer:
        headers["Prefer"] = prefer
    return headers


def supabase_request(
    base_url: str,
    service_role_key: str,
    method: str,
    path: str,
    params: dict[str, str] | None = None,
    payload: Any | None = None,
    prefer: str | None = None,
) -> Any:
    query = f"?{urlencode(params)}" if params else ""
    body = None if payload is None else json.dumps(payload, ensure_ascii=True).encode("utf-8")
    request = Request(
        url=f"{base_url.rstrip('/')}{path}{query}",
        data=body,
        headers=make_headers(service_role_key, prefer=prefer),
        method=method,
    )

    try:
        with urlopen(request) as response:
            raw = response.read().decode("utf-8")
    except Exception as error:  # pragma: no cover - network/runtime branch
        raise SupabaseSyncError(f"Supabase request failed for {method} {path}: {error}") from error

    if not raw:
        return None

    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return raw


def fetch_group_id(base_url: str, service_role_key: str, group_slug: str) -> str:
    rows = supabase_request(
        base_url,
        service_role_key,
        "GET",
        "/rest/v1/groups",
        params={
            "select": "id,slug",
            "slug": f"eq.{group_slug}",
            "limit": "1",
        },
    )
    if not rows:
        raise SupabaseSyncError(f'No group found for slug "{group_slug}"')
    return rows[0]["id"]


def fetch_profile_id_by_email(base_url: str, service_role_key: str, email: str) -> str:
    rows = supabase_request(
        base_url,
        service_role_key,
        "GET",
        "/rest/v1/profiles",
        params={
            "select": "id,email",
            "email": f"eq.{email}",
            "limit": "1",
        },
    )
    if not rows:
        raise SupabaseSyncError(f'No profile found for email "{email}"')
    return rows[0]["id"]


def build_import_run_row(
    payload: dict[str, Any],
    group_id: str,
    created_by_id: str | None,
) -> dict[str, Any]:
    manual_import = payload.get("manual_import", {})
    support_check = payload.get("support_check", {})

    return {
        "group_id": group_id,
        "import_mode": manual_import.get("mode", "manual_upload_folder"),
        "source_ref": manual_import.get("input_dir") or manual_import.get("week_key"),
        "parser_version": payload.get("prototype", "windows-ocr-story-parser"),
        "status": "pending_review",
        "source_payload": {
            "manual_import": manual_import,
            "support_check": support_check,
            "image_count": payload.get("image_count"),
        },
        "completed_at": now_utc_iso(),
        "created_by": created_by_id,
        "updated_by": created_by_id,
    }


def build_draft_rows(
    payload: dict[str, Any],
    import_run_id: str,
    group_id: str,
    created_by_id: str | None,
) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []

    for draft in payload.get("draft_rows", []):
        rows.append(
            {
                "import_run_id": import_run_id,
                "group_id": group_id,
                "workout_date": draft.get("workout_date"),
                "detected_day": draft["detected_day"],
                "title": draft["title"],
                "source_file": draft["source_file"],
                "normalized_file": draft.get("normalized_file"),
                "source_image_path": draft.get("source_image_path"),
                "recognition_mode": draft["recognition_mode"],
                "raw_text": draft.get("raw_text"),
                "time_cap": draft.get("time_cap"),
                "rx_plus": draft.get("rx_plus"),
                "score_hint": draft.get("score_hint"),
                "context": draft.get("context", []),
                "segments": draft.get("segments", []),
                "template_alignment": draft.get("template_alignment", []),
                "ocr_lines": draft.get("ocr_lines", []),
                "draft_payload": draft.get("draft_payload", {}),
                "review_status": draft.get("review_status", "pending_review"),
                "created_by": created_by_id,
                "updated_by": created_by_id,
            }
        )

    return rows


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Insert parsed manual story OCR output into Supabase OCR draft tables."
    )
    parser.add_argument(
        "--input-json",
        help="Path to parsed-workouts.json from manual_story_ingest.py. Defaults to the latest file under .tmp-py/manual-story-ingest/",
    )
    parser.add_argument(
        "--group-slug",
        default=DEFAULT_GROUP_SLUG,
        help="Group slug that should own the import run and workout drafts.",
    )
    parser.add_argument(
        "--created-by-email",
        help="Optional admin profile email for created_by / updated_by attribution.",
    )
    parser.add_argument(
        "--created-by-profile-id",
        help="Optional admin profile UUID for created_by / updated_by attribution.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Prepare the insert payload and print a summary without writing to Supabase.",
    )
    args = parser.parse_args()

    input_path = resolve_input_json(args.input_json)
    payload = load_json(input_path)

    created_by_id = args.created_by_profile_id

    if not args.dry_run:
        supabase_url = os.environ.get("SUPABASE_URL")
        service_role_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
        if not supabase_url or not service_role_key:
            raise SystemExit("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required unless --dry-run is used.")

        group_id = fetch_group_id(supabase_url, service_role_key, args.group_slug)

        if not created_by_id and args.created_by_email:
            created_by_id = fetch_profile_id_by_email(supabase_url, service_role_key, args.created_by_email)

        import_run_row = build_import_run_row(payload, group_id, created_by_id)
        created_import_runs = supabase_request(
            supabase_url,
            service_role_key,
            "POST",
            "/rest/v1/ocr_import_runs",
            payload=import_run_row,
            prefer="return=representation",
        )
        import_run_id = created_import_runs[0]["id"]

        draft_rows = build_draft_rows(payload, import_run_id, group_id, created_by_id)
        try:
            created_drafts = supabase_request(
                supabase_url,
                service_role_key,
                "POST",
                "/rest/v1/workout_drafts",
                payload=draft_rows,
                prefer="return=representation",
            )
        except Exception as error:
            supabase_request(
                supabase_url,
                service_role_key,
                "PATCH",
                "/rest/v1/ocr_import_runs",
                params={"id": f"eq.{import_run_id}"},
                payload={
                    "status": "failed",
                    "updated_by": created_by_id,
                    "source_payload": {
                        **import_run_row["source_payload"],
                        "sync_error": str(error),
                    },
                    "completed_at": now_utc_iso(),
                },
            )
            raise

        summary = {
            "ok": True,
            "mode": "write",
            "input_json": str(input_path),
            "group_slug": args.group_slug,
            "group_id": group_id,
            "import_run_id": import_run_id,
            "draft_count": len(created_drafts),
        }
        print(json.dumps(summary, indent=2, ensure_ascii=True))
        return

    summary = {
        "ok": True,
        "mode": "dry_run",
        "input_json": str(input_path),
        "group_slug": args.group_slug,
        "week_key": payload.get("manual_import", {}).get("week_key"),
        "draft_count": len(payload.get("draft_rows", [])),
        "created_by_email": args.created_by_email,
        "created_by_profile_id": created_by_id,
    }
    print(json.dumps(summary, indent=2, ensure_ascii=True))


if __name__ == "__main__":
    main()
