import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import type { Database, Json } from "@/types/db";
import { titleCase } from "@/utils/format";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type WorkoutStatus = Database["public"]["Enums"]["workout_status"];
type WorkoutSource = Database["public"]["Enums"]["workout_source"];
type AdminWorkoutDetailRow =
  Database["public"]["Functions"]["get_admin_workout_detail"]["Returns"][number];

export type AdminWorkoutLinkedExercise = {
  exerciseId: string;
  canonicalName: string;
  aliases: string[];
  status: Database["public"]["Enums"]["exercise_status"] | null;
  tutorialUrl: string | null;
  notes: string | null;
  sortOrder: number;
};

export type WorkoutExerciseLinkInput = {
  exerciseId: string;
  notes?: string | null;
};

export type AdminWorkoutDetail = {
  id: string;
  groupId: string;
  title: string;
  description: string;
  rawText: string | null;
  workoutDate: string;
  status: WorkoutStatus;
  statusLabel: string;
  sourceType: WorkoutSource;
  sourceTypeLabel: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  linkedExerciseCount: number;
  linkedResultCount: number;
  latestResultAt: string | null;
  sourceDraftId: string | null;
  importRunId: string | null;
  linkedExercises: AdminWorkoutLinkedExercise[];
};

export type ManualWorkoutPayload = {
  groupId: string;
  workoutDate: string;
  title: string;
  description?: string | null;
  rawText?: string | null;
  status?: WorkoutStatus;
};

export type ManualWorkoutUpdatePayload = {
  workoutId: string;
  workoutDate: string;
  title: string;
  description?: string | null;
  rawText?: string | null;
};

function normalizeRequiredText(value: string) {
  return value.trim();
}

function normalizeOptionalText(value: string | null | undefined) {
  const normalized = value?.trim() ?? "";
  return normalized.length > 0 ? normalized : null;
}

const devWorkoutDetailFixture: AdminWorkoutDetail = {
  id: "dev-manual-workout",
  groupId: "dev-group-1",
  title: "Ponedeljak",
  description: "Partner conditioning with synced burpees at the minute mark.",
  rawText:
    "Partner WOD | 7 rounds for time | 31 Wall ball shots | 31 KB Swings | 31 Box Jumps",
  workoutDate: "2026-03-09",
  status: "published",
  statusLabel: "Published",
  sourceType: "ocr",
  sourceTypeLabel: "Ocr",
  publishedAt: "2026-03-12T21:44:00.000Z",
  createdAt: "2026-03-12T21:44:00.000Z",
  updatedAt: "2026-03-12T21:50:00.000Z",
  linkedExerciseCount: 3,
  linkedResultCount: 4,
  latestResultAt: "2026-03-13T18:15:00.000Z",
  sourceDraftId: "dev-draft-1",
  importRunId: "dev-import-1",
  linkedExercises: [
    {
      exerciseId: "dev-ex-wall-ball",
      canonicalName: "Wall Ball Shots",
      aliases: ["Wall Balls"],
      status: "published",
      tutorialUrl: null,
      notes: null,
      sortOrder: 0,
    },
    {
      exerciseId: "dev-ex-kb-swings",
      canonicalName: "Kettlebell Swings",
      aliases: ["KB Swings"],
      status: "published",
      tutorialUrl: null,
      notes: null,
      sortOrder: 1,
    },
    {
      exerciseId: "dev-ex-box-jumps",
      canonicalName: "Box Jumps",
      aliases: [],
      status: "published",
      tutorialUrl: null,
      notes: "60/50 cm",
      sortOrder: 2,
    },
  ],
};

function formatLinkedExercises(value: Json | null): AdminWorkoutLinkedExercise[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return null;
      }

      const exerciseId =
        typeof item.exercise_id === "string" ? item.exercise_id : null;
      const canonicalName =
        typeof item.canonical_name === "string" ? item.canonical_name : null;

      if (!exerciseId || !canonicalName) {
        return null;
      }

      return {
        exerciseId,
        canonicalName,
        aliases: Array.isArray(item.aliases)
          ? item.aliases.filter((alias): alias is string => typeof alias === "string")
          : [],
        status:
          item.exercise_status === "draft" || item.exercise_status === "published"
            ? item.exercise_status
            : null,
        tutorialUrl: typeof item.tutorial_url === "string" ? item.tutorial_url : null,
        notes: typeof item.notes === "string" ? item.notes : null,
        sortOrder: typeof item.sort_order === "number" ? item.sort_order : 0,
      };
    })
    .filter((item): item is AdminWorkoutLinkedExercise => item !== null);
}

function formatAdminWorkoutDetail(row: AdminWorkoutDetailRow): AdminWorkoutDetail {
  return {
    id: row.workout_id,
    groupId: row.group_id,
    title: row.title,
    description: row.description ?? "Description still being added.",
    rawText: row.raw_text,
    workoutDate: row.workout_date,
    status: row.status,
    statusLabel: titleCase(row.status),
    sourceType: row.source_type,
    sourceTypeLabel: titleCase(row.source_type),
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    linkedExerciseCount: Number(row.linked_exercise_count),
    linkedResultCount: Number(row.linked_result_count),
    latestResultAt: row.latest_result_at,
    sourceDraftId: row.source_draft_id,
    importRunId: row.import_run_id,
    linkedExercises: formatLinkedExercises(row.linked_exercises),
  };
}

export async function createManualWorkout(
  payload: ManualWorkoutPayload,
) {
  if (devBypassEnabled) {
    return "dev-manual-workout";
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("create_manual_workout", {
    p_group_id: payload.groupId,
    p_workout_date: payload.workoutDate,
    p_title: normalizeRequiredText(payload.title),
    p_description: normalizeOptionalText(payload.description),
    p_raw_text: normalizeOptionalText(payload.rawText),
    p_status: payload.status ?? "draft",
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function fetchAdminWorkoutDetail(workoutId: string) {
  if (devBypassEnabled) {
    return { ...devWorkoutDetailFixture, id: workoutId };
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("get_admin_workout_detail", {
    p_workout_id: workoutId,
  });

  if (error) {
    throw error;
  }

  const row = ((data ?? []) as AdminWorkoutDetailRow[])[0];
  return row ? formatAdminWorkoutDetail(row) : null;
}

export async function updateManualWorkout(
  payload: ManualWorkoutUpdatePayload,
) {
  if (devBypassEnabled) {
    return payload.workoutId;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("update_manual_workout", {
    p_workout_id: payload.workoutId,
    p_workout_date: payload.workoutDate,
    p_title: normalizeRequiredText(payload.title),
    p_description: normalizeOptionalText(payload.description),
    p_raw_text: normalizeOptionalText(payload.rawText),
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function setWorkoutStatus(
  workoutId: string,
  status: WorkoutStatus,
) {
  if (devBypassEnabled) {
    return workoutId;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("set_workout_status", {
    p_workout_id: workoutId,
    p_status: status,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function replaceWorkoutExercises(
  workoutId: string,
  links: WorkoutExerciseLinkInput[],
) {
  if (devBypassEnabled) {
    return links.length;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("replace_workout_exercises", {
    p_workout_id: workoutId,
    p_links: links.map((link) => ({
      exercise_id: link.exerciseId,
      notes: normalizeOptionalText(link.notes),
    })),
  });

  if (error) {
    throw error;
  }

  return Number(data ?? 0);
}
