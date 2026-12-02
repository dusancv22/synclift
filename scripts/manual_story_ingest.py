#!/usr/bin/env python
from __future__ import annotations

import argparse
import asyncio
import json
import re
from dataclasses import dataclass
from datetime import date, timedelta
from pathlib import Path

from PIL import Image

from story_ocr_prototype import DAY_NAMES, build_payload, collect_support_issues, strip_accents


EXPECTED_DAYS = list(DAY_NAMES.keys())
DEFAULT_INPUT_ROOT = Path("uploads/story-screenshots")
DEFAULT_OUTPUT_ROOT = Path(".tmp-py/manual-story-ingest")
SUPPORTED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}


@dataclass
class WeekSelection:
    directory: Path
    week_key: str


def normalize_token(value: str) -> str:
    normalized = strip_accents(value).lower()
    normalized = re.sub(r"[^a-z0-9]+", " ", normalized)
    return re.sub(r"\s+", " ", normalized).strip()


def aliases_for_day(day_name: str) -> set[str]:
    english_name = DAY_NAMES[day_name]
    return {
        normalize_token(day_name),
        normalize_token(english_name),
    }


def find_image_files(directory: Path) -> list[Path]:
    return sorted(
        path
        for path in directory.iterdir()
        if path.is_file() and path.suffix.lower() in SUPPORTED_EXTENSIONS
    )


def resolve_week_directory(input_dir: Path) -> WeekSelection:
    if not input_dir.exists():
        raise FileNotFoundError(f"Input directory does not exist: {input_dir}")

    if input_dir.is_file():
        raise ValueError(f"Input path must be a directory, not a file: {input_dir}")

    direct_images = find_image_files(input_dir)
    if direct_images:
        return WeekSelection(directory=input_dir, week_key=input_dir.name)

    child_dirs = sorted(path for path in input_dir.iterdir() if path.is_dir())
    if not child_dirs:
        raise FileNotFoundError(
            f"No screenshots or weekly subdirectories were found in: {input_dir}"
        )

    latest_dir = child_dirs[-1]
    if not find_image_files(latest_dir):
        raise FileNotFoundError(
            f"Latest weekly directory does not contain supported image files: {latest_dir}"
        )

    return WeekSelection(directory=latest_dir, week_key=latest_dir.name)


def map_files_to_days(files: list[Path]) -> tuple[dict[str, Path], list[str]]:
    matched: dict[str, Path] = {}
    unmatched: list[str] = []

    for file_path in files:
        key = normalize_token(file_path.stem)
        day_match = None

        for day_name in EXPECTED_DAYS:
            if any(alias in key for alias in aliases_for_day(day_name)):
                day_match = day_name
                break

        if day_match is None:
            unmatched.append(file_path.name)
            continue

        if day_match in matched:
            raise ValueError(
                f'Multiple files matched "{day_match}": "{matched[day_match].name}" and "{file_path.name}"'
            )

        matched[day_match] = file_path

    return matched, unmatched


def normalize_week_images(day_to_file: dict[str, Path], target_dir: Path) -> list[dict[str, str]]:
    target_dir.mkdir(parents=True, exist_ok=True)
    normalized_files: list[dict[str, str]] = []

    for index, day_name in enumerate(EXPECTED_DAYS, start=1):
        source_path = day_to_file[day_name]
        target_name = f"{day_name}_{index:02d}.png"
        target_path = target_dir / target_name

        with Image.open(source_path) as image:
            image.convert("RGB").save(target_path, format="PNG")

        normalized_files.append(
            {
                "day": day_name,
                "source_file": source_path.name,
                "normalized_file": target_name,
            }
        )

    return normalized_files


def write_json(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=True) + "\n", encoding="utf-8")


def resolve_week_start(week_key: str) -> date | None:
    try:
        return date.fromisoformat(week_key)
    except ValueError:
        return None


def build_draft_rows(payload: dict, normalized_files: list[dict[str, str]], week_key: str) -> list[dict]:
    week_start = resolve_week_start(week_key)
    normalized_by_day = {entry["day"]: entry for entry in normalized_files}
    draft_rows: list[dict] = []

    for workout in payload["workouts"]:
        day_name = workout["detected_day"]
        day_index = EXPECTED_DAYS.index(day_name)
        normalized_entry = normalized_by_day[day_name]

        draft_rows.append(
            {
                "detected_day": day_name,
                "title": day_name,
                "workout_date": (week_start + timedelta(days=day_index)).isoformat() if week_start else None,
                "source_file": workout["source_file"],
                "normalized_file": normalized_entry["normalized_file"],
                "source_image_path": str(Path(payload["input_dir"]) / workout["source_file"]),
                "recognition_mode": workout["recognition_mode"],
                "raw_text": workout["raw_text"],
                "time_cap": workout["time_cap"],
                "rx_plus": workout["rx_plus"],
                "score_hint": workout["score_hint"],
                "context": workout["context"],
                "segments": workout["segments"],
                "template_alignment": workout["template_alignment"],
                "ocr_lines": workout["ocr_lines"],
                "draft_payload": {
                    "weekday_key": workout["weekday_key"],
                    "time_cap": workout["time_cap"],
                    "rx_plus": workout["rx_plus"],
                    "score_hint": workout["score_hint"],
                },
                "review_status": "pending_review",
            }
        )

    return draft_rows


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Validate a manually uploaded screenshot folder and run the local OCR parser on it."
    )
    parser.add_argument(
        "--input-dir",
        default=str(DEFAULT_INPUT_ROOT),
        help="Folder containing screenshots directly or weekly subfolders such as uploads/story-screenshots/2026-03-09",
    )
    parser.add_argument(
        "--output",
        help="Optional JSON output path. Defaults to .tmp-py/manual-story-ingest/<week>/parsed-workouts.json",
    )
    parser.add_argument(
        "--work-dir",
        default=str(DEFAULT_OUTPUT_ROOT),
        help="Working directory for normalized uploads, OCR variants, and default output files.",
    )
    parser.add_argument(
        "--check-support",
        action="store_true",
        help="Fail if any expected story line falls below the OCR support threshold.",
    )
    parser.add_argument(
        "--min-support",
        type=float,
        default=0.75,
        help="Minimum acceptable support score when --check-support is enabled.",
    )
    args = parser.parse_args()

    selection = resolve_week_directory(Path(args.input_dir))
    input_files = find_image_files(selection.directory)
    day_to_file, unmatched = map_files_to_days(input_files)

    missing_days = [day for day in EXPECTED_DAYS if day not in day_to_file]
    if missing_days:
        raise SystemExit(
            f"Missing screenshots for: {', '.join(missing_days)} in {selection.directory}"
        )

    if unmatched:
        raise SystemExit(
            f"Unrecognized screenshot filenames in {selection.directory}: {', '.join(unmatched)}"
        )

    work_root = Path(args.work_dir) / selection.week_key
    normalized_dir = work_root / "normalized-input"
    ocr_temp_dir = work_root / "ocr-variants"
    normalized_files = normalize_week_images(day_to_file, normalized_dir)

    payload = asyncio.run(build_payload(normalized_dir, ocr_temp_dir))
    support_issues = collect_support_issues(payload, args.min_support)

    payload["manual_import"] = {
        "mode": "manual_upload_folder",
        "input_dir": str(selection.directory),
        "week_key": selection.week_key,
        "expected_day_count": len(EXPECTED_DAYS),
        "normalized_dir": str(normalized_dir),
        "normalized_files": normalized_files,
    }
    payload["draft_rows"] = build_draft_rows(payload, normalized_files, selection.week_key)
    payload["support_check"] = {
        "enabled": args.check_support,
        "min_support": args.min_support,
        "issue_count": len(support_issues),
        "issues": support_issues,
    }

    output_path = Path(args.output) if args.output else work_root / "parsed-workouts.json"
    write_json(output_path, payload)

    summary = {
        "ok": True,
        "week_key": selection.week_key,
        "input_dir": str(selection.directory),
        "output_path": str(output_path),
        "normalized_dir": str(normalized_dir),
        "image_count": payload["image_count"],
        "workout_count": len(payload["workouts"]),
        "issue_count": len(support_issues),
    }
    print(json.dumps(summary, indent=2, ensure_ascii=True))

    if args.check_support and support_issues:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
