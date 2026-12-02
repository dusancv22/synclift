#!/usr/bin/env python
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path
from typing import Any
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen


DEFAULT_WORK_ROOT = Path(".tmp-py/story-upload-batches")
DAY_ORDER = ["Ponedeljak", "Utorak", "Sreda", "Cetvrtak", "Petak", "Subota"]


class UploadBatchError(RuntimeError):
    pass


def make_headers(service_role_key: str, content_type: str | None = "application/json") -> dict[str, str]:
    headers = {
      "apikey": service_role_key,
      "Authorization": f"Bearer {service_role_key}",
    }
    if content_type:
      headers["Content-Type"] = content_type
    return headers


def supabase_json_request(
    base_url: str,
    service_role_key: str,
    method: str,
    path: str,
    params: dict[str, str] | None = None,
    payload: Any | None = None,
) -> Any:
    query = f"?{urlencode(params)}" if params else ""
    body = None if payload is None else json.dumps(payload, ensure_ascii=True).encode("utf-8")
    request = Request(
        url=f"{base_url.rstrip('/')}{path}{query}",
        data=body,
        headers=make_headers(service_role_key),
        method=method,
    )

    try:
        with urlopen(request) as response:
            raw = response.read().decode("utf-8")
    except Exception as error:
        raise UploadBatchError(f"Supabase request failed for {method} {path}: {error}") from error

    if not raw:
        return None

    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return raw


def download_storage_object(base_url: str, service_role_key: str, storage_path: str, target_path: Path) -> None:
    encoded_path = quote(storage_path, safe="/")
    request = Request(
        url=f"{base_url.rstrip('/')}/storage/v1/object/authenticated/story-screenshots/{encoded_path}",
        headers=make_headers(service_role_key, content_type=None),
        method="GET",
    )

    try:
        with urlopen(request) as response:
            data = response.read()
    except Exception as error:
        raise UploadBatchError(f"Unable to download screenshot {storage_path}: {error}") from error

    target_path.parent.mkdir(parents=True, exist_ok=True)
    target_path.write_bytes(data)


def fetch_group_slug(base_url: str, service_role_key: str, group_id: str) -> str:
    rows = supabase_json_request(
        base_url,
        service_role_key,
        "GET",
        "/rest/v1/groups",
        params={"select": "slug", "id": f"eq.{group_id}", "limit": "1"},
    )
    if not rows:
        raise UploadBatchError(f'No group found for id "{group_id}"')
    return rows[0]["slug"]


def fetch_batch(base_url: str, service_role_key: str, batch_id: str | None) -> dict[str, Any]:
    if batch_id:
        rows = supabase_json_request(
            base_url,
            service_role_key,
            "GET",
            "/rest/v1/story_upload_batches",
            params={"select": "*", "id": f"eq.{batch_id}", "limit": "1"},
        )
        if not rows:
            raise UploadBatchError(f'No story upload batch found for "{batch_id}"')
        return rows[0]

    rows = supabase_json_request(
        base_url,
        service_role_key,
        "GET",
        "/rest/v1/story_upload_batches",
        params={
            "select": "*",
            "status": "eq.uploaded",
            "order": "created_at.desc",
            "limit": "1",
        },
    )
    if not rows:
        raise UploadBatchError("No uploaded story screenshot batches are waiting for OCR processing.")
    return rows[0]


def fetch_batch_files(base_url: str, service_role_key: str, batch_id: str) -> list[dict[str, Any]]:
    rows = supabase_json_request(
        base_url,
        service_role_key,
        "GET",
        "/rest/v1/story_upload_files",
        params={
            "select": "storage_path,original_name,day_hint,sort_order",
            "batch_id": f"eq.{batch_id}",
            "order": "sort_order.asc",
        },
    )
    if not rows:
        raise UploadBatchError("The selected story upload batch does not contain any screenshots.")
    return rows


def patch_batch(
    base_url: str,
    service_role_key: str,
    batch_id: str,
    payload: dict[str, Any],
) -> None:
    supabase_json_request(
        base_url,
        service_role_key,
        "PATCH",
        "/rest/v1/story_upload_batches",
        params={"id": f"eq.{batch_id}"},
        payload=payload,
    )


def run_json_script(script_path: Path, args: list[str]) -> dict[str, Any]:
    result = subprocess.run(
        [sys.executable, str(script_path), *args],
        check=False,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        stderr = result.stderr.strip() or result.stdout.strip() or "unknown error"
        raise UploadBatchError(f"{script_path.name} failed: {stderr}")

    try:
        return json.loads(result.stdout.strip())
    except json.JSONDecodeError as error:
        raise UploadBatchError(f"{script_path.name} did not return JSON output.") from error


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Download a story screenshot upload batch from Supabase Storage, run OCR, and sync drafts."
    )
    parser.add_argument("--batch-id", help="Specific story upload batch UUID. Defaults to the latest uploaded batch.")
    parser.add_argument(
        "--work-dir",
        default=str(DEFAULT_WORK_ROOT),
        help="Working directory for downloaded screenshots and OCR artifacts.",
    )
    args = parser.parse_args()

    supabase_url = os.environ.get("SUPABASE_URL")
    service_role_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not supabase_url or not service_role_key:
      raise SystemExit("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.")

    root_dir = Path(__file__).resolve().parent
    ingest_script = root_dir / "manual_story_ingest.py"
    sync_script = root_dir / "manual_story_sync_to_supabase.py"

    batch = fetch_batch(supabase_url, service_role_key, args.batch_id)
    files = fetch_batch_files(supabase_url, service_role_key, batch["id"])

    if len(files) != 6:
        raise SystemExit("Story upload batches must contain exactly six screenshots before OCR processing.")

    work_root = Path(args.work_dir) / batch["id"]
    download_dir = work_root / "downloaded"
    output_json = work_root / "parsed-workouts.json"

    patch_batch(
        supabase_url,
        service_role_key,
        batch["id"],
        {"status": "processing", "error_message": None},
    )

    try:
        for index, file_row in enumerate(files, start=1):
            day_hint = file_row["day_hint"]
            suffix = Path(file_row["original_name"]).suffix or ".jpg"
            normalized_name = f"{day_hint}_{index:02d}{suffix}"
            download_storage_object(
                supabase_url,
                service_role_key,
                file_row["storage_path"],
                download_dir / normalized_name,
            )

        ingest_summary = run_json_script(
            ingest_script,
            [
                "--input-dir",
                str(download_dir),
                "--output",
                str(output_json),
            ],
        )

        parsed_payload = json.loads(output_json.read_text(encoding="utf-8"))
        parsed_payload.setdefault("manual_import", {})
        parsed_payload["manual_import"]["mode"] = "story_screenshot_upload"
        parsed_payload["manual_import"]["input_dir"] = f"story-screenshots:{batch['id']}"
        parsed_payload["manual_import"]["source_batch_id"] = batch["id"]
        parsed_payload["manual_import"]["source_type"] = batch["source_type"]
        output_json.write_text(json.dumps(parsed_payload, indent=2, ensure_ascii=True) + "\n", encoding="utf-8")

        group_slug = fetch_group_slug(supabase_url, service_role_key, batch["group_id"])
        sync_args = [
            "--input-json",
            str(output_json),
            "--group-slug",
            group_slug,
        ]
        if batch.get("uploaded_by"):
            sync_args.extend(["--created-by-profile-id", batch["uploaded_by"]])

        sync_summary = run_json_script(sync_script, sync_args)

        patch_batch(
            supabase_url,
            service_role_key,
            batch["id"],
            {
                "status": "processed",
                "linked_import_run_id": sync_summary["import_run_id"],
                "error_message": None,
                "upload_count": len(files),
            },
        )

        print(
            json.dumps(
                {
                    "ok": True,
                    "batch_id": batch["id"],
                    "ingest_summary": ingest_summary,
                    "sync_summary": sync_summary,
                },
                indent=2,
                ensure_ascii=True,
            )
        )
    except Exception as error:
        patch_batch(
            supabase_url,
            service_role_key,
            batch["id"],
            {
                "status": "failed",
                "error_message": str(error),
            },
        )
        raise


if __name__ == "__main__":
    main()
