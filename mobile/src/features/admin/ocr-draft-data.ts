import { useEffect, useState } from "react";
import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import type { Database, Json } from "@/types/db";
import { titleCase } from "@/utils/format";

const devBypassEnabled = Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type ImportRunPreview = Pick<
  Database["public"]["Tables"]["ocr_import_runs"]["Row"],
  "id" | "import_mode" | "source_ref" | "started_at" | "status"
>;

type WorkoutDraftRow = Pick<
  Database["public"]["Tables"]["workout_drafts"]["Row"],
  | "id"
  | "detected_day"
  | "ocr_lines"
  | "published_workout_id"
  | "raw_text"
  | "review_notes"
  | "review_status"
  | "rx_plus"
  | "score_hint"
  | "segments"
  | "source_file"
  | "template_alignment"
  | "time_cap"
  | "title"
  | "workout_date"
> & {
  import_run: ImportRunPreview | null;
};

export type OcrDraftListItem = {
  id: string;
  title: string;
  dayLabel: string;
  reviewStatus: string;
  reviewTone: "accent" | "soft" | "pine";
  importStatusLabel: string;
  importModeLabel: string;
  importedAtLabel: string;
  sourceLabel: string;
  primarySummary: string;
  secondarySummary: string;
  rawTextPreview: string | null;
  reviewNotes: string | null;
  reviewStatusValue: string;
};

export type OcrDraftDetail = OcrDraftListItem & {
  publishedWorkoutId: string | null;
  rawText: string | null;
  segments: Json[];
  ocrLines: Json[];
  templateAlignment: Json[];
  timeCap: string | null;
  rxPlus: string | null;
  scoreHint: string | null;
  sourceFile: string;
  workoutDate: string | null;
};

const devDraftFixtures: OcrDraftListItem[] = [
  {
    id: "dev-ocr-mon",
    title: "Ponedeljak",
    dayLabel: "Monday 09 Mar",
    reviewStatus: "Pending Review",
    reviewTone: "soft",
    importStatusLabel: "Pending Review",
    importModeLabel: "Manual Upload Folder",
    importedAtLabel: "Thu, Mar 12, 10:44 PM",
    sourceLabel: "uploads/story-screenshots/2026-03-09",
    primarySummary: "2 parsed segments ready for review",
    secondarySummary: "TC 30 / Rx+ 60/42,5 kg",
    rawTextPreview:
      "Partner WOD | 3 Rounds for time: | 800m Team Run | 50 Synchro Abmat Sit Ups | 24 Thrusters 50/35 kg | Rx+ 60/42,5 kg | TC 30",
    reviewNotes: null,
    reviewStatusValue: "pending_review"
  },
  {
    id: "dev-ocr-tue",
    title: "Utorak",
    dayLabel: "Tuesday 10 Mar",
    reviewStatus: "Pending Review",
    reviewTone: "soft",
    importStatusLabel: "Pending Review",
    importModeLabel: "Manual Upload Folder",
    importedAtLabel: "Thu, Mar 12, 10:44 PM",
    sourceLabel: "uploads/story-screenshots/2026-03-09",
    primarySummary: "3 parsed segments ready for review",
    secondarySummary: "Rx+ Ring Muscle Ups / Score: Total Rounds + Reps",
    rawTextPreview:
      "On The 3:00 x 4 Sets: | 4 Close-Grip Bench Press + 8 Bench Press | AMRAP 3 x 5 Sets: | 3 Bar Muscle Ups | 30 Single under Cross overs | 9 KB Swings 32/24 kg",
    reviewNotes: null,
    reviewStatusValue: "pending_review"
  },
  {
    id: "dev-ocr-wed",
    title: "Sreda",
    dayLabel: "Wednesday 11 Mar",
    reviewStatus: "Pending Review",
    reviewTone: "soft",
    importStatusLabel: "Pending Review",
    importModeLabel: "Manual Upload Folder",
    importedAtLabel: "Thu, Mar 12, 10:44 PM",
    sourceLabel: "uploads/story-screenshots/2026-03-09",
    primarySummary: "4 parsed segments ready for review",
    secondarySummary: "8 OCR lines captured from Sreda_03.png",
    rawTextPreview:
      'On The 3:00 x 4 Sets: | 4 Sumo Deadlifts + 8 Conventional Deadlifts | "Boat Race" | 3 Rounds for time: | 500/400m Row | 400m Run',
    reviewNotes: null,
    reviewStatusValue: "pending_review"
  },
  {
    id: "dev-ocr-thu",
    title: "Cetvrtak",
    dayLabel: "Thursday 12 Mar",
    reviewStatus: "Pending Review",
    reviewTone: "soft",
    importStatusLabel: "Pending Review",
    importModeLabel: "Manual Upload Folder",
    importedAtLabel: "Thu, Mar 12, 10:44 PM",
    sourceLabel: "uploads/story-screenshots/2026-03-09",
    primarySummary: "3 parsed segments ready for review",
    secondarySummary: "TC 20 / Rx+ 50/35 kg",
    rawTextPreview:
      "5 Sets: | 1 Power Clean & Jerk | Build to a Heavy For The Day | 21-18-15-12-9-6-3 reps for time: | Hang Power Clean & Jerks 40/30kg",
    reviewNotes: null,
    reviewStatusValue: "pending_review"
  },
  {
    id: "dev-ocr-fri",
    title: "Petak",
    dayLabel: "Friday 13 Mar",
    reviewStatus: "Pending Review",
    reviewTone: "soft",
    importStatusLabel: "Pending Review",
    importModeLabel: "Manual Upload Folder",
    importedAtLabel: "Thu, Mar 12, 10:44 PM",
    sourceLabel: "uploads/story-screenshots/2026-03-09",
    primarySummary: "3 parsed segments ready for review",
    secondarySummary: "TC 15",
    rawTextPreview:
      "On The 3:00 x 4 Sets: | 4 Front Squats + 8 Back Squats | For time: | 5 Rounds | 10 Chest to bar Pull Ups | 10 Dumbbell Box Step Overs 60/50cm",
    reviewNotes: null,
    reviewStatusValue: "pending_review"
  },
  {
    id: "dev-ocr-sat",
    title: "Subota",
    dayLabel: "Saturday 14 Mar",
    reviewStatus: "Pending Review",
    reviewTone: "soft",
    importStatusLabel: "Pending Review",
    importModeLabel: "Manual Upload Folder",
    importedAtLabel: "Thu, Mar 12, 10:44 PM",
    sourceLabel: "uploads/story-screenshots/2026-03-09",
    primarySummary: "3 parsed segments ready for review",
    secondarySummary: "6 OCR lines captured from Subota_06.png",
    rawTextPreview:
      "Teams of 3 | AMRAP 3 x 3 Sets: | 30/24 Cal Row | 10 Devil Presses 22.5/15 kg's | Max Cal Echo Bike in remaining time",
    reviewNotes: null,
    reviewStatusValue: "pending_review"
  }
];

function parseIsoDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatWorkoutDateLabel(value: string | null, detectedDay: string) {
  if (!value) {
    return titleCase(detectedDay);
  }

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Belgrade",
    weekday: "long",
    day: "2-digit",
    month: "short"
  }).formatToParts(parseIsoDate(value));

  const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${lookup.weekday} ${lookup.day} ${lookup.month}`;
}

function formatImportedAtLabel(value: string | null) {
  if (!value) {
    return "Import time unavailable";
  }

  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Belgrade",
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function asObject(value: Json) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, Json | undefined>;
}

function asArray(value: Json) {
  return Array.isArray(value) ? value : [];
}

function countAlignmentFlags(value: Json) {
  return asArray(value).filter((entry) => {
    const candidate = asObject(entry);

    if (!candidate) {
      return false;
    }

    if (candidate.matched === false) {
      return true;
    }

    if (typeof candidate.status === "string" && !["matched", "ok", "supported", "resolved"].includes(candidate.status)) {
      return true;
    }

    if (typeof candidate.exercise_status === "string" && candidate.exercise_status !== "matched") {
      return true;
    }

    if ("canonical_name" in candidate && (candidate.canonical_name === null || candidate.canonical_name === "")) {
      return true;
    }

    return false;
  }).length;
}

function summarizeDraft(row: WorkoutDraftRow) {
  const segmentCount = asArray(row.segments).length;
  const lineCount = asArray(row.ocr_lines).length;
  const alignmentFlags = countAlignmentFlags(row.template_alignment);

  if (alignmentFlags > 0) {
    return {
      primary: `${alignmentFlags} alignment flag${alignmentFlags === 1 ? "" : "s"} need admin review`,
      secondary: `${segmentCount} parsed segment${segmentCount === 1 ? "" : "s"} across ${lineCount} OCR line${
        lineCount === 1 ? "" : "s"
      }`
    };
  }

  return {
    primary: `${segmentCount} parsed segment${segmentCount === 1 ? "" : "s"} ready for review`,
    secondary: `${lineCount} OCR line${lineCount === 1 ? "" : "s"} captured from ${row.source_file}`
  };
}

function formatRawTextPreview(value: string | null) {
  if (!value) {
    return null;
  }

  const normalized = value.replace(/\s+/g, " ").trim();
  return normalized.length > 180 ? `${normalized.slice(0, 177)}...` : normalized;
}

function getReviewTone(
  value: Database["public"]["Tables"]["workout_drafts"]["Row"]["review_status"]
): "accent" | "soft" | "pine" {
  if (value === "approved") {
    return "pine";
  }

  if (value === "rejected") {
    return "accent";
  }

  return "soft";
}

function formatDraftListItem(row: WorkoutDraftRow): OcrDraftListItem {
  const summary = summarizeDraft(row);
  const metadata = [row.time_cap ? `TC ${row.time_cap}` : null, row.rx_plus ? `Rx+ ${row.rx_plus}` : null, row.score_hint]
    .filter(Boolean)
    .join(" / ");

  return {
    id: row.id,
    title: row.title,
    dayLabel: formatWorkoutDateLabel(row.workout_date, row.detected_day),
    reviewStatus: titleCase(row.review_status),
    reviewTone: getReviewTone(row.review_status),
    importStatusLabel: titleCase(row.import_run?.status ?? "pending_review"),
    importModeLabel: titleCase(row.import_run?.import_mode ?? "manual_upload_folder"),
    importedAtLabel: formatImportedAtLabel(row.import_run?.started_at ?? null),
    sourceLabel: row.import_run?.source_ref ?? row.source_file,
    primarySummary: summary.primary,
    secondarySummary: metadata || summary.secondary,
    rawTextPreview: formatRawTextPreview(row.raw_text),
    reviewNotes: row.review_notes,
    reviewStatusValue: row.review_status
  };
}

async function fetchAdminOcrDrafts() {
  if (devBypassEnabled) {
    return devDraftFixtures;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase
    .from("workout_drafts")
    .select(
      `
        id,
        detected_day,
        ocr_lines,
        published_workout_id,
        raw_text,
        review_notes,
        review_status,
        rx_plus,
        score_hint,
        segments,
        source_file,
        template_alignment,
        time_cap,
        title,
        workout_date,
        import_run:ocr_import_runs!workout_drafts_import_run_id_fkey (
          id,
          import_mode,
          source_ref,
          started_at,
          status
        )
      `
    )
    .order("workout_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return ((data ?? []) as WorkoutDraftRow[]).map(formatDraftListItem);
}

export function useAdminOcrDrafts() {
  const [drafts, setDrafts] = useState<OcrDraftListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    setLoading(true);
    setError(null);

    try {
      setDrafts(await fetchAdminOcrDrafts());
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Unable to load OCR drafts.");
      setDrafts([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  return { drafts, loading, error, reload };
}

function formatDraftDetail(row: WorkoutDraftRow): OcrDraftDetail {
  const listItem = formatDraftListItem(row);

  return {
    ...listItem,
    publishedWorkoutId: row.published_workout_id,
    rawText: row.raw_text,
    segments: asArray(row.segments),
    ocrLines: asArray(row.ocr_lines),
    templateAlignment: asArray(row.template_alignment),
    timeCap: row.time_cap,
    rxPlus: row.rx_plus,
    scoreHint: row.score_hint,
    sourceFile: row.source_file,
    workoutDate: row.workout_date,
  };
}

async function fetchOcrDraftDetail(draftId: string): Promise<OcrDraftDetail | null> {
  if (devBypassEnabled) {
    const match = devDraftFixtures.find((d) => d.id === draftId);
    if (!match) return null;
    return {
      ...match,
      rawText: match.rawTextPreview ?? "PONEDELJAK\n3 Rounds for Time:\n400m Run\n21 Abmat Sit Ups\n15 Thrusters 42.5/30kg\nTime Cap: 25 min",
      segments: [
        { type: "warmup", text: "400m Run", order: 1 },
        { type: "strength", text: "21 Abmat Sit Ups", order: 2 },
        { type: "metcon", text: "15 Thrusters 42.5/30kg", order: 3 },
      ],
      ocrLines: [
        "PONEDELJAK",
        "3 Rounds for Time:",
        "400m Run",
        "21 Abmat Sit Ups",
        "15 Thrusters 42.5/30kg",
        "Time Cap: 25 min",
      ],
      templateAlignment: [
        { exercise: "Run", canonical: "Running", confidence: 0.95 },
        { exercise: "Abmat Sit Ups", canonical: "Abmat Sit Ups", confidence: 1.0 },
        { exercise: "Thrusters", canonical: "Thrusters", confidence: 0.98 },
      ],
      timeCap: "25 min",
      rxPlus: "50/35kg Thrusters",
      scoreHint: "time",
      sourceFile: "story-2026-03-09.png",
      workoutDate: match.dayLabel?.includes("Mon") ? "2026-03-09" : null,
      publishedWorkoutId: null,
    };
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase
    .from("workout_drafts")
    .select(
      `
        id,
        detected_day,
        ocr_lines,
        published_workout_id,
        raw_text,
        review_notes,
        review_status,
        rx_plus,
        score_hint,
        segments,
        source_file,
        template_alignment,
        time_cap,
        title,
        workout_date,
        import_run:ocr_import_runs!workout_drafts_import_run_id_fkey (
          id,
          import_mode,
          source_ref,
          started_at,
          status
        )
      `
    )
    .eq("id", draftId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? formatDraftDetail(data as WorkoutDraftRow) : null;
}

export async function updateDraftReviewStatus(
  draftId: string,
  status: "approved" | "rejected",
  reviewNotes?: string | null,
) {
  if (devBypassEnabled) {
    // In dev mode, just simulate success
    return draftId;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("review_workout_draft", {
    p_draft_id: draftId,
    p_review_status: status,
    p_review_notes: reviewNotes ?? null,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function publishDraftToWorkout(draftId: string) {
  if (devBypassEnabled) {
    return "dev-wod-mon";
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("publish_workout_draft", {
    p_draft_id: draftId,
  });

  if (error) {
    throw error;
  }

  return data;
}

export function useOcrDraftDetail(draftId: string | undefined) {
  const [draft, setDraft] = useState<OcrDraftDetail | null>(null);
  const [loading, setLoading] = useState(Boolean(draftId));
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    if (!draftId) {
      setDraft(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      setDraft(await fetchOcrDraftDetail(draftId));
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Unable to load draft.");
      setDraft(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, [draftId]);

  return { draft, loading, error, reload };
}
