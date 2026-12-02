import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import type { Database, Json } from "@/types/db";
import { titleCase } from "@/utils/format";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type ExerciseStatus = Database["public"]["Enums"]["exercise_status"];
type WorkoutStatus = Database["public"]["Enums"]["workout_status"];
type WorkoutSource = Database["public"]["Enums"]["workout_source"];

type ExerciseAdminRow = Pick<
  Database["public"]["Tables"]["exercises"]["Row"],
  "id" | "canonical_name" | "aliases" | "description" | "tutorial_url" | "status"
>;
type AdminExerciseDetailRow =
  Database["public"]["Functions"]["get_admin_exercise_detail"]["Returns"][number];

export type AdminExerciseListItem = {
  id: string;
  name: string;
  aliases: string[];
  description: string;
  tutorialUrl: string | null;
  status: ExerciseStatus;
  statusLabel: string;
};

export type ExercisePayload = {
  canonicalName: string;
  aliases?: string[];
  description?: string | null;
  tutorialUrl?: string | null;
  status?: ExerciseStatus;
};

export type ExerciseUpdatePayload = ExercisePayload & {
  exerciseId: string;
};

function normalizeRequiredText(value: string) {
  return value.trim();
}

function normalizeOptionalText(value: string | null | undefined) {
  const normalized = value?.trim() ?? "";
  return normalized.length > 0 ? normalized : null;
}

function normalizeAliases(
  canonicalName: string,
  aliases: string[] | undefined,
) {
  const canonicalLower = canonicalName.toLocaleLowerCase();
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const alias of aliases ?? []) {
    const normalized = alias.trim();
    if (!normalized) continue;

    const key = normalized.toLocaleLowerCase();
    if (key === canonicalLower || seen.has(key)) continue;

    seen.add(key);
    cleaned.push(normalized);
  }

  return cleaned;
}

export type AdminExerciseRecentWorkout = {
  workoutId: string;
  title: string;
  workoutDate: string;
  status: WorkoutStatus;
  sourceType: WorkoutSource | null;
};

export type AdminExerciseDetail = {
  id: string;
  name: string;
  aliases: string[];
  description: string;
  tutorialUrl: string | null;
  status: ExerciseStatus;
  statusLabel: string;
  createdAt: string;
  updatedAt: string;
  linkedWorkoutCount: number;
  publishedWorkoutCount: number;
  draftMappingCount: number;
  unresolvedMappingCount: number;
  recentWorkouts: AdminExerciseRecentWorkout[];
};

const devExerciseListFixture: AdminExerciseListItem[] = [
  {
    id: "dev-ex-thrusters",
    name: "Thrusters",
    aliases: ["Barbell Thrusters", "DB Thrusters"],
    description: "Front squat into a push press in one fluid motion.",
    tutorialUrl: "https://www.youtube.com/watch?v=L219ltL15zk",
    status: "published",
    statusLabel: "Published",
  },
  {
    id: "dev-ex-box-step-over",
    name: "Dumbbell Box Step Overs",
    aliases: ["DB Box Step Overs"],
    description: "Step fully on top of the box before changing direction.",
    tutorialUrl: null,
    status: "published",
    statusLabel: "Published",
  },
  {
    id: "dev-ex-muscle-up",
    name: "Bar Muscle Ups",
    aliases: ["BMU"],
    description: "Aggressive hip extension into a fast turnover above the bar.",
    tutorialUrl: null,
    status: "draft",
    statusLabel: "Draft",
  },
];

const devExerciseDetailFixture: AdminExerciseDetail = {
  id: "dev-ex-thrusters",
  name: "Thrusters",
  aliases: ["Barbell Thrusters", "DB Thrusters"],
  description: "Front squat into a push press in one fluid motion.",
  tutorialUrl: "https://www.youtube.com/watch?v=L219ltL15zk",
  status: "published",
  statusLabel: "Published",
  createdAt: "2026-03-01T10:00:00.000Z",
  updatedAt: "2026-03-12T10:00:00.000Z",
  linkedWorkoutCount: 4,
  publishedWorkoutCount: 3,
  draftMappingCount: 5,
  unresolvedMappingCount: 1,
  recentWorkouts: [
    {
      workoutId: "dev-workout-1",
      title: "Ponedeljak",
      workoutDate: "2026-03-09",
      status: "published",
      sourceType: "ocr",
    },
    {
      workoutId: "dev-workout-2",
      title: "Petak Strength",
      workoutDate: "2026-03-06",
      status: "draft",
      sourceType: "manual",
    },
  ],
};

function formatAdminExercise(row: ExerciseAdminRow): AdminExerciseListItem {
  return {
    id: row.id,
    name: row.canonical_name,
    aliases: row.aliases,
    description: row.description ?? "Technique cues are still being added.",
    tutorialUrl: row.tutorial_url,
    status: row.status,
    statusLabel: titleCase(row.status),
  };
}

function formatRecentWorkouts(value: Json | null): AdminExerciseRecentWorkout[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return null;
      }

      const workoutId = typeof item.workout_id === "string" ? item.workout_id : null;
      const title = typeof item.title === "string" ? item.title : null;
      const workoutDate =
        typeof item.workout_date === "string" ? item.workout_date : null;
      const status =
        item.status === "draft" || item.status === "published" || item.status === "archived"
          ? item.status
          : null;

      if (!workoutId || !title || !workoutDate || !status) {
        return null;
      }

      return {
        workoutId,
        title,
        workoutDate,
        status,
        sourceType:
          item.source_type === "manual" ||
          item.source_type === "ocr" ||
          item.source_type === "imported"
            ? item.source_type
            : null,
      };
    })
    .filter((item): item is AdminExerciseRecentWorkout => item !== null);
}

function formatAdminExerciseDetail(row: AdminExerciseDetailRow): AdminExerciseDetail {
  return {
    id: row.exercise_id,
    name: row.canonical_name,
    aliases: row.aliases,
    description: row.description ?? "Technique cues are still being added.",
    tutorialUrl: row.tutorial_url,
    status: row.status,
    statusLabel: titleCase(row.status),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    linkedWorkoutCount: Number(row.linked_workout_count),
    publishedWorkoutCount: Number(row.published_workout_count),
    draftMappingCount: Number(row.draft_mapping_count),
    unresolvedMappingCount: Number(row.unresolved_mapping_count),
    recentWorkouts: formatRecentWorkouts(row.recent_workouts),
  };
}

export async function fetchAdminExercises() {
  if (devBypassEnabled) {
    return devExerciseListFixture;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase
    .from("exercises")
    .select("id, canonical_name, aliases, description, tutorial_url, status")
    .order("canonical_name", { ascending: true });

  if (error) {
    throw error;
  }

  return ((data ?? []) as ExerciseAdminRow[]).map(formatAdminExercise);
}

export async function fetchAdminExerciseDetail(exerciseId: string) {
  if (devBypassEnabled) {
    return { ...devExerciseDetailFixture, id: exerciseId };
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("get_admin_exercise_detail", {
    p_exercise_id: exerciseId,
  });

  if (error) {
    throw error;
  }

  const row = ((data ?? []) as AdminExerciseDetailRow[])[0];
  return row ? formatAdminExerciseDetail(row) : null;
}

export async function createExercise(payload: ExercisePayload) {
  if (devBypassEnabled) {
    return "dev-created-exercise";
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const canonicalName = normalizeRequiredText(payload.canonicalName);

  const { data, error } = await supabase.rpc("create_exercise", {
    p_canonical_name: canonicalName,
    p_aliases: normalizeAliases(canonicalName, payload.aliases),
    p_description: normalizeOptionalText(payload.description),
    p_tutorial_url: normalizeOptionalText(payload.tutorialUrl),
    p_status: payload.status ?? "draft",
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function updateExercise(payload: ExerciseUpdatePayload) {
  if (devBypassEnabled) {
    return payload.exerciseId;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const canonicalName = normalizeRequiredText(payload.canonicalName);

  const { data, error } = await supabase.rpc("update_exercise", {
    p_exercise_id: payload.exerciseId,
    p_canonical_name: canonicalName,
    p_aliases: normalizeAliases(canonicalName, payload.aliases),
    p_description: normalizeOptionalText(payload.description),
    p_tutorial_url: normalizeOptionalText(payload.tutorialUrl),
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function setExerciseStatus(
  exerciseId: string,
  status: ExerciseStatus,
) {
  if (devBypassEnabled) {
    return exerciseId;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("set_exercise_status", {
    p_exercise_id: exerciseId,
    p_status: status,
  });

  if (error) {
    throw error;
  }

  return data;
}
