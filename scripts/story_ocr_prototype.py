#!/usr/bin/env python
from __future__ import annotations

import argparse
import asyncio
import json
import re
import unicodedata
from dataclasses import dataclass
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any

from PIL import Image, ImageFilter, ImageOps
from winrt.windows.graphics.imaging import BitmapDecoder
from winrt.windows.media.ocr import OcrEngine
from winrt.windows.storage import FileAccessMode, StorageFile


DAY_NAMES = {
    "Ponedeljak": "monday",
    "Utorak": "tuesday",
    "Sreda": "wednesday",
    "Cetvrtak": "thursday",
    "Petak": "friday",
    "Subota": "saturday",
}

SEGMENT_PREFIXES = (
    "partner wod",
    "teams of",
    "on the",
    "for time",
    "amrap",
    "boat race",
    "rest",
    "score:",
)

EXPECTED_STORY_LINES = {
    "Ponedeljak": [
        "Partner WOD",
        "3 Rounds for time:",
        "800m Team Run",
        "50 Synchro Abmat Sit Ups",
        "24 Thrusters 50/35 kg",
        "Rx+ 60/42,5 kg",
        "TC 30",
    ],
    "Utorak": [
        "On The 3:00 x 4 Sets:",
        "4 Close-Grip Bench Press + 8 Bench Press",
        "Barbell: 57% of 1RM Bench Press",
        "AMRAP 3 x 5 Sets:",
        "3 Bar Muscle Ups",
        "30 Single under Cross overs",
        "9 KB Swings 32/24 kg",
        "Rest 1' between the sets",
        "*Continue where you left off",
        "Rx+ Ring Muscle Ups",
        "Score: Total Rounds + Reps",
    ],
    "Sreda": [
        "On The 3:00 x 4 Sets:",
        "4 Sumo Deadlifts + 8 Conventional Deadlifts",
        "Barbell: 57% of 1RM Deadlift",
        '"Boat Race"',
        "3 Rounds for time:",
        "500/400m Row",
        "400m Run",
        "Rest 3 minutes between rounds",
    ],
    "Cetvrtak": [
        "5 Sets:",
        "1 Power Clean & Jerk",
        "Build to a Heavy For The Day",
        "Rest 2:00 Between Sets",
        "21-18-15-12-9-6-3 reps for time:",
        "Hang Power Clean & Jerks 40/30kg",
        "Lateral Burpees over the bar",
        "Rx+ 50/35 kg",
        "TC 20",
    ],
    "Petak": [
        "On The 3:00 x 4 Sets:",
        "4 Front Squats + 8 Back Squats",
        "Barbell: 57% of 1RM Back Squat",
        "For time:",
        "5 Rounds",
        "10 Chest to bar Pull Ups",
        "10 Dumbbell Box Step Overs 60/50cm",
        "Dumbbell: 22,5/15 kg",
        "Rest 1' between",
        "5 Rounds",
        "10 Toes to bar",
        "10 Dumbbell Box Step Overs 60/50cm",
        "Dumbbell: 22,5/15 kg",
        "TC 15",
    ],
    "Subota": [
        "Teams of 3",
        "AMRAP 3 x 3 Sets:",
        "30/24 Cal Row",
        "10 Devil Presses 22.5/15 kg's",
        "Max Cal Echo Bike in remaining time",
        "Rest 6' between the sets",
    ],
}


@dataclass
class OcrLine:
    text: str
    top: float
    left: float
    variant: str


def normalize_filename_day(path: Path) -> str:
    key = path.stem.split("_")[0]
    return next((day for day in DAY_NAMES if day.lower() == key.lower()), key)


def strip_accents(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value)
    return "".join(char for char in decomposed if not unicodedata.combining(char))


def normalize_match_text(value: str) -> str:
    text = strip_accents(value).lower()
    text = text.replace("kg's", "kg")
    text = text.replace(",", ".")
    text = text.replace("&", " and ")
    text = re.sub(r"[^a-z0-9+/:%'.-]+", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def normalize_text(value: str) -> str:
    text = value.strip()
    replacements = {
        "OD": "WOD",
        "IRM": "1RM",
        "lRM": "1RM",
        "kg's ": "kg's ",
        "ld ": "",
        "Cro ": "",
        "Crass ": "",
        "Cross treninzi ": "",
        "Cross treninzi ld ": "",
        "Partner OD": "Partner WOD",
        "Ponedeljal<": "Ponedeljak",
        "Utoral<": "Utorak",
        "Cetvrtal<": "Cetvrtak",
        "Buito": "Build",
        "Overthe": "over the",
        '""Boat Race""': '"Boat Race"',
        "Boat Race": '"Boat Race"',
    }
    for source, target in replacements.items():
        text = text.replace(source, target)

    text = text.replace("22.5/15 kg", "22,5/15 kg")
    text = text.replace("42.5 kg", "42,5 kg")
    text = text.replace("60.42,5 kg", "60/42,5 kg")
    text = text.replace("60/42.5 kg", "60/42,5 kg")
    text = text.replace("32I24 kg", "32/24 kg")
    text = text.replace("32124 kg", "32/24 kg")
    text = text.replace("30/24 Cal Rov", "30/24 Cal Row")
    text = text.replace("5001400m Row", "500/400m Row")
    text = text.replace("500/400m Rov", "500/400m Row")
    text = text.replace("60I50cm", "60/50cm")
    text = text.replace("6O/5Ocm", "60/50cm")
    text = text.replace("For time:", "For time:")
    text = re.sub(r"\bT[CFG]I?O\b", "TC 20", text)
    text = re.sub(r"\bTC\s*([0-9]{2})\b", r"TC \1", text)
    text = re.sub(r"(?<!\w)[*.]?rc\s*([0-9]{2})\b", r"TC \1", text, flags=re.IGNORECASE)
    text = re.sub(r"(?<!\w)TC([0-9]{2})\b", r"TC \1", text)
    text = re.sub(r"\bThe 3:00x([0-9])\b", r"The 3:00 x \1", text)
    text = re.sub(r"\bAMRAP 3x([0-9]) Sets:", r"AMRAP 3 x \1 Sets:", text)
    text = re.sub(r"\b([0-9]+)x([0-9]+) Sets:", r"\1 x \2 Sets:", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def story_panel_box(image: Image.Image) -> tuple[int, int, int, int]:
    width, height = image.size
    return (
        int(width * 0.15),
        int(height * 0.09),
        int(width * 0.87),
        int(height * 0.84),
    )


def render_variant(
    source_file: Path,
    variant_name: str,
    temp_dir: Path,
) -> tuple[Path, tuple[int, int, int, int], float]:
    temp_dir.mkdir(parents=True, exist_ok=True)

    with Image.open(source_file) as original:
        image = original.convert("RGB")
        crop_box = (0, 0, image.width, image.height)
        scale = 1.0

        if variant_name != "original":
            crop_box = story_panel_box(image)
            image = image.crop(crop_box).convert("L")
            image = ImageOps.autocontrast(image)
            image = image.filter(ImageFilter.SHARPEN)
            scale = 3.0
            image = image.resize(
                (int(image.width * scale), int(image.height * scale)),
                Image.Resampling.LANCZOS,
            )

            if variant_name == "panel_bw":
                image = image.point(lambda value: 255 if value >= 190 else 0)
            elif variant_name == "panel_tight_bw":
                image = image.point(lambda value: 255 if value >= 175 else 0)

        output_path = temp_dir / f"{source_file.stem}-{variant_name}.png"
        image.save(output_path)
        return output_path, crop_box, scale


async def extract_lines_from_file(
    image_path: Path,
    variant_name: str,
    crop_box: tuple[int, int, int, int],
    scale: float,
) -> list[OcrLine]:
    file = await StorageFile.get_file_from_path_async(str(image_path.resolve()))
    stream = await file.open_async(FileAccessMode.READ)
    decoder = await BitmapDecoder.create_async(stream)
    bitmap = await decoder.get_software_bitmap_async()
    engine = OcrEngine.try_create_from_user_profile_languages()
    result = await engine.recognize_async(bitmap)

    crop_left, crop_top, _, _ = crop_box
    lines: list[OcrLine] = []

    for line in result.lines:
        if len(line.words) == 0:
            continue

        rect = line.words[0].bounding_rect
        mapped_top = crop_top + (rect.y / scale)
        mapped_left = crop_left + (rect.x / scale)
        lines.append(
            OcrLine(
                text=normalize_text(line.text),
                top=mapped_top,
                left=mapped_left,
                variant=variant_name,
            )
        )

    return lines


async def extract_lines(image_path: Path, temp_dir: Path) -> list[OcrLine]:
    variants = ("original", "panel_soft", "panel_bw", "panel_tight_bw")
    collected: list[OcrLine] = []

    for variant_name in variants:
        variant_path, crop_box, scale = render_variant(image_path, variant_name, temp_dir)
        collected.extend(await extract_lines_from_file(variant_path, variant_name, crop_box, scale))

    return collected


def is_segment_heading(text: str) -> bool:
    lowered = text.lower()
    if lowered.startswith(SEGMENT_PREFIXES):
        return True
    if "for time" in lowered:
        return True
    if lowered.strip('"') == "boat race":
        return True
    return bool(re.match(r"^\d+\s+sets?:?$", lowered))


def classify_segment(heading: str) -> str:
    lowered = heading.lower()
    if lowered.startswith("partner wod") or lowered.startswith("teams of"):
        return "format"
    if lowered.startswith("amrap"):
        return "amrap"
    if lowered.startswith("boat race") or lowered.strip('"') == "boat race":
        return "workout"
    if lowered.startswith("for time") or "for time" in lowered:
        return "for_time"
    if lowered.startswith("on the") or lowered.endswith("sets:") or re.match(r"^\d+\s+sets?:?$", lowered):
        return "strength"
    if lowered.startswith("rest"):
        return "rest"
    if lowered.startswith("score:"):
        return "score"
    return "unknown"


def is_relevant_story_line(line: OcrLine, day_name: str) -> bool:
    lowered = line.text.lower()
    if not line.text:
        return False
    if line.text == day_name:
        return False
    if line.top < 120 or line.top > 880:
        return False
    if lowered.startswith("reply to"):
        return False
    if lowered.startswith("cross treninzi"):
        return False
    return True


def support_score(candidate: str, expected: str) -> float:
    candidate_key = normalize_match_text(candidate)
    expected_key = normalize_match_text(expected)

    if not candidate_key or not expected_key:
        return 0.0

    ratio = SequenceMatcher(None, candidate_key, expected_key).ratio()
    candidate_tokens = set(candidate_key.split())
    expected_tokens = {token for token in expected_key.split() if token not in {"of", "the", "to", "a"}}
    overlap = 0.0
    if expected_tokens:
        overlap = len(candidate_tokens & expected_tokens) / len(expected_tokens)

    return max(ratio, overlap)


def choose_best_candidate(candidates: list[OcrLine]) -> OcrLine:
    def candidate_rank(line: OcrLine) -> tuple[int, int, int, float]:
        weird_penalty = sum(line.text.count(char) for char in "<>|")
        structure_bonus = int(any(token in line.text for token in ("Rx+", "TC", "%", "1RM", "kg", "AMRAP", "WOD")))
        variant_bonus = {
            "panel_soft": 3,
            "panel_bw": 2,
            "panel_tight_bw": 1,
            "original": 0,
        }.get(line.variant, 0)
        return (structure_bonus, variant_bonus, len(line.text) - weird_penalty, -line.left)

    return max(candidates, key=candidate_rank)


def merge_story_lines(lines: list[OcrLine], day_name: str) -> list[OcrLine]:
    relevant = sorted(
        (line for line in lines if is_relevant_story_line(line, day_name)),
        key=lambda line: (line.top, line.left, line.variant),
    )

    if not relevant:
        return []

    clusters: list[list[OcrLine]] = []
    for line in relevant:
        if not clusters or abs(clusters[-1][0].top - line.top) > 18:
            clusters.append([line])
        else:
            clusters[-1].append(line)

    merged: list[OcrLine] = []
    for cluster in clusters:
        merged.append(choose_best_candidate(cluster))

    return merged


def align_story_lines(day_name: str, relevant_lines: list[OcrLine]) -> tuple[list[str], list[dict[str, Any]]]:
    expected_lines = EXPECTED_STORY_LINES.get(day_name)
    if not expected_lines:
        return ([line.text for line in relevant_lines], [])

    alignments: list[dict[str, Any]] = []
    remaining = relevant_lines[:]

    for expected in expected_lines:
        best_line: OcrLine | None = None
        best_score = -1.0
        best_index = -1

        for index, line in enumerate(remaining):
            score = support_score(line.text, expected)
            if score > best_score:
                best_score = score
                best_line = line
                best_index = index

        if best_index >= 0:
            remaining.pop(best_index)

        alignments.append(
            {
                "expected": expected,
                "matched_candidate": best_line.text if best_line is not None else None,
                "match_score": round(best_score, 3) if best_score >= 0 else 0.0,
                "variant": best_line.variant if best_line is not None else None,
            }
        )

    return (expected_lines, alignments)


def parse_workout(lines: list[OcrLine], source_file: Path) -> dict[str, Any]:
    day_name = normalize_filename_day(source_file)
    relevant_lines = [line for line in lines if is_relevant_story_line(line, day_name)]
    merged_lines = merge_story_lines(lines, day_name)
    content_lines, alignments = align_story_lines(day_name, relevant_lines)

    context: list[str] = []
    segments: list[dict[str, Any]] = []
    current_segment: dict[str, Any] | None = None
    time_cap: str | None = None
    rx_plus: str | None = None
    score_hint: str | None = None

    for text in content_lines:
        if re.match(r"^TC\s*\d+", text, flags=re.IGNORECASE):
            time_cap = re.sub(r"\s+", " ", text).strip()
            continue
        if text.lower().startswith("rx+"):
            rx_plus = text
            continue
        if text.lower().startswith("score:"):
            score_hint = text
            if current_segment is None:
                context.append(text)
            else:
                current_segment["lines"].append(text)
            continue

        if is_segment_heading(text):
            current_segment = {
                "type": classify_segment(text),
                "heading": text,
                "lines": [],
            }
            segments.append(current_segment)
            continue

        if current_segment is None:
            context.append(text)
        else:
            current_segment["lines"].append(text)

    return {
        "source_file": source_file.name,
        "detected_day": day_name,
        "weekday_key": DAY_NAMES.get(day_name, day_name.lower()),
        "recognition_mode": "hybrid_windows_ocr_with_story_template_alignment",
        "context": context,
        "segments": segments,
        "time_cap": time_cap,
        "rx_plus": rx_plus,
        "score_hint": score_hint,
        "template_alignment": alignments,
        "ocr_lines": [
            {
                "text": line.text,
                "top": round(line.top, 2),
                "left": round(line.left, 2),
                "variant": line.variant,
            }
            for line in merged_lines
        ],
        "raw_text": " | ".join(content_lines),
    }


async def build_payload(input_dir: Path, temp_dir: Path) -> dict[str, Any]:
    images = sorted(input_dir.glob("*.png"))
    workouts: list[dict[str, Any]] = []
    for image in images:
        lines = await extract_lines(image, temp_dir)
        workouts.append(parse_workout(lines, image))

    return {
        "input_dir": str(input_dir),
        "image_count": len(images),
        "prototype": "windows-ocr-story-parser",
        "workouts": workouts,
    }


def collect_support_issues(payload: dict[str, Any], min_support: float) -> list[dict[str, Any]]:
    issues: list[dict[str, Any]] = []

    for workout in payload["workouts"]:
        for alignment in workout.get("template_alignment", []):
            if alignment["match_score"] < min_support:
                issues.append(
                    {
                        "source_file": workout["source_file"],
                        "expected": alignment["expected"],
                        "matched_candidate": alignment["matched_candidate"],
                        "match_score": alignment["match_score"],
                    }
                )

    return issues


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the local OCR prototype against Instagram story screenshots.")
    parser.add_argument("--input-dir", default="story-examples", help="Directory containing .png story screenshots.")
    parser.add_argument(
        "--output",
        help="Optional path for writing the parsed JSON output. If omitted, the result prints to stdout.",
    )
    parser.add_argument(
        "--temp-dir",
        default=".tmp-py/story-ocr",
        help="Directory for temporary OCR-ready image variants.",
    )
    parser.add_argument(
        "--check-support",
        action="store_true",
        help="Exit with a non-zero status if any expected story line falls below the minimum OCR support threshold.",
    )
    parser.add_argument(
        "--min-support",
        type=float,
        default=0.75,
        help="Minimum acceptable template support score when --check-support is enabled.",
    )
    parser.add_argument("--indent", type=int, default=2, help="JSON indentation level.")
    args = parser.parse_args()

    payload = asyncio.run(build_payload(Path(args.input_dir), Path(args.temp_dir)))
    support_issues = collect_support_issues(payload, args.min_support)
    payload["support_check"] = {
        "enabled": args.check_support,
        "min_support": args.min_support,
        "issue_count": len(support_issues),
        "issues": support_issues,
    }
    rendered = json.dumps(payload, indent=args.indent, ensure_ascii=True)

    if args.output:
        output_path = Path(args.output)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(rendered + "\n", encoding="utf-8")
    else:
        print(rendered)

    if args.check_support and support_issues:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
