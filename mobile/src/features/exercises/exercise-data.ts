import { useEffect, useState } from "react";
import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/db";
import { titleCase } from "@/utils/format";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type ExerciseRow = Pick<
  Database["public"]["Tables"]["exercises"]["Row"],
  "id" | "canonical_name" | "aliases" | "description" | "tutorial_url" | "status"
>;

export type ExerciseDetailData = {
  id: string;
  name: string;
  aliases: string[];
  description: string;
  tutorialUrl: string | null;
  statusLabel: string;
};

// ─── Dev bypass fixtures ─────────────────────────────────────────────────────

const devExerciseFixtures: Record<string, ExerciseDetailData> = {
  "dev-ex-run": {
    id: "dev-ex-run",
    name: "Running",
    aliases: ["Run", "800m Run", "Team Run", "400m Run"],
    description:
      "Maintain a consistent pace. Focus on breathing rhythm and mid-foot strike. Keep your torso upright, arms at 90 degrees, and avoid over-striding.",
    tutorialUrl: "https://www.youtube.com/watch?v=jWYSvlhjm40",
    statusLabel: "Active",
  },
  "dev-ex-situps": {
    id: "dev-ex-situps",
    name: "Abmat Sit Ups",
    aliases: ["Sit Ups", "Synchro Abmat Sit Ups", "GHD Sit Ups"],
    description:
      "Place the Abmat behind your lower back with the thicker side down. Butterfly your legs open, touch the ground behind your head at the bottom, and touch your toes at the top. Full range of motion on every rep.",
    tutorialUrl: "https://www.youtube.com/watch?v=VIZX2Ru9qU8",
    statusLabel: "Active",
  },
  "dev-ex-thrusters": {
    id: "dev-ex-thrusters",
    name: "Thrusters",
    aliases: ["Barbell Thrusters", "DB Thrusters"],
    description:
      "Front squat into a push press in one fluid motion. Receive the bar in the front rack, squat to full depth, then drive up explosively. Full hip and knee extension at the top with arms locked out overhead.",
    tutorialUrl: "https://www.youtube.com/watch?v=L219ltL15zk",
    statusLabel: "Active",
  },
};

async function fetchExerciseDetail(exerciseId: string) {
  if (devBypassEnabled) {
    return devExerciseFixtures[exerciseId] ?? devExerciseFixtures["dev-ex-thrusters"];
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase
    .from("exercises")
    .select("id, canonical_name, aliases, description, tutorial_url, status")
    .eq("id", exerciseId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  const exercise = data as ExerciseRow;

  return {
    id: exercise.id,
    name: exercise.canonical_name,
    aliases: exercise.aliases,
    description: exercise.description ?? "Technique cues are still being added.",
    tutorialUrl: exercise.tutorial_url,
    statusLabel: titleCase(exercise.status)
  };
}

export function useExerciseDetail(exerciseId: string | undefined) {
  const [exercise, setExercise] = useState<ExerciseDetailData | null>(null);
  const [loading, setLoading] = useState(Boolean(exerciseId));
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    if (!exerciseId) {
      setExercise(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      setExercise(await fetchExerciseDetail(exerciseId));
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Unable to load the exercise.");
      setExercise(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, [exerciseId]);

  return { exercise, loading, error, reload };
}
