import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/db";
import { titleCase } from "@/utils/format";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type WorkoutRow = Pick<
  Database["public"]["Tables"]["workouts"]["Row"],
  "id" | "title" | "description" | "workout_date" | "status" | "source_type"
> & {
  workout_exercises: { id: string }[] | null;
};

type WorkoutDetailRow = Pick<
  Database["public"]["Tables"]["workouts"]["Row"],
  "id" | "title" | "description" | "workout_date" | "status" | "source_type" | "published_at" | "raw_text"
> & {
  workout_exercises:
    | {
        id: string;
        sort_order: number;
        notes: string | null;
        exercise: Pick<
          Database["public"]["Tables"]["exercises"]["Row"],
          "id" | "canonical_name" | "aliases" | "description" | "tutorial_url"
        > | null;
      }[]
    | null;
};

export type WorkoutListItem = {
  id: string;
  title: string;
  description: string;
  dateLabel: string;
  statusLabel: string;
  sourceLabel: string;
  exerciseCountLabel: string;
  status: Database["public"]["Enums"]["workout_status"];
};

export type WorkoutDetailData = {
  id: string;
  title: string;
  description: string;
  dateLabel: string;
  status: Database["public"]["Enums"]["workout_status"];
  statusLabel: string;
  sourceLabel: string;
  rawText: string | null;
  exercises: {
    id: string;
    name: string;
    description: string;
    aliases: string[];
    tutorialUrl: string | null;
    notes: string | null;
  }[];
};

function parseIsoDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatUtcDateAsIso(value: Date) {
  return value.toISOString().slice(0, 10);
}

function getBelgradeDateKey(reference = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Belgrade",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(reference);

  const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${lookup.year}-${lookup.month}-${lookup.day}`;
}

function getCurrentBelgradeWeekRange(reference = new Date()) {
  const today = parseIsoDate(getBelgradeDateKey(reference));
  const dayOfWeek = today.getUTCDay();
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  const weekStart = new Date(today);
  weekStart.setUTCDate(today.getUTCDate() - daysSinceMonday);

  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekStart.getUTCDate() + 6);

  return {
    start: formatUtcDateAsIso(weekStart),
    end: formatUtcDateAsIso(weekEnd)
  };
}

function formatWorkoutDateLabel(value: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Belgrade",
    weekday: "short",
    day: "2-digit",
    month: "short"
  }).formatToParts(parseIsoDate(value));

  const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${lookup.weekday} ${lookup.day} ${lookup.month}`;
}

function formatWorkoutListItem(row: WorkoutRow): WorkoutListItem {
  const exerciseCount = row.workout_exercises?.length ?? 0;

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "Workout details are coming soon.",
    dateLabel: formatWorkoutDateLabel(row.workout_date),
    statusLabel: titleCase(row.status),
    sourceLabel: titleCase(row.source_type),
    exerciseCountLabel: `${exerciseCount} linked exercise${exerciseCount === 1 ? "" : "s"}`,
    status: row.status
  };
}

function formatWorkoutDetail(row: WorkoutDetailRow): WorkoutDetailData {
  const exercises = (row.workout_exercises ?? [])
    .slice()
    .sort((left, right) => left.sort_order - right.sort_order)
    .flatMap((entry) => {
      if (!entry.exercise) {
        return [];
      }

      return [
        {
          id: entry.exercise.id,
          name: entry.exercise.canonical_name,
          description: entry.exercise.description ?? "Technique cues are still being added.",
          aliases: entry.exercise.aliases,
          tutorialUrl: entry.exercise.tutorial_url,
          notes: entry.notes
        }
      ];
    });

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "Workout details are coming soon.",
    dateLabel: formatWorkoutDateLabel(row.workout_date),
    status: row.status,
    statusLabel: titleCase(row.status),
    sourceLabel: titleCase(row.source_type),
    rawText: row.raw_text,
    exercises
  };
}

const devWorkoutFixtures: WorkoutListItem[] = [
  {
    id: "dev-wod-mon",
    title: "Ponedeljak",
    description:
      "Partner WOD — 3 Rounds for time: 800m Team Run, 50 Synchro Abmat Sit Ups, 24 Thrusters 50/35 kg. Rx+ 60/42.5 kg. TC 30",
    dateLabel: "Mon 09 Mar",
    statusLabel: "Published",
    sourceLabel: "Ocr Import",
    exerciseCountLabel: "3 linked exercises",
    status: "published" as const,
  },
  {
    id: "dev-wod-tue",
    title: "Utorak",
    description:
      "On The 3:00 x 4 Sets: 4 Close-Grip Bench Press + 8 Bench Press. AMRAP 3 x 5 Sets: 3 Bar Muscle Ups, 30 Single Under Crossovers, 9 KB Swings 32/24 kg",
    dateLabel: "Tue 10 Mar",
    statusLabel: "Published",
    sourceLabel: "Ocr Import",
    exerciseCountLabel: "5 linked exercises",
    status: "published" as const,
  },
  {
    id: "dev-wod-wed",
    title: "Sreda",
    description:
      'On The 3:00 x 4 Sets: 4 Sumo Deadlifts + 8 Conventional Deadlifts. "Boat Race" — 3 Rounds for time: 500/400m Row, 400m Run',
    dateLabel: "Wed 11 Mar",
    statusLabel: "Published",
    sourceLabel: "Ocr Import",
    exerciseCountLabel: "4 linked exercises",
    status: "published" as const,
  },
  {
    id: "dev-wod-thu",
    title: "Cetvrtak",
    description:
      "5 Sets: 1 Power Clean & Jerk — Build to a Heavy. 21-18-15-12-9-6-3 reps for time: Hang Power Clean & Jerks 40/30 kg. TC 20",
    dateLabel: "Thu 12 Mar",
    statusLabel: "Published",
    sourceLabel: "Ocr Import",
    exerciseCountLabel: "2 linked exercises",
    status: "published" as const,
  },
  {
    id: "dev-wod-fri",
    title: "Petak",
    description:
      "On The 3:00 x 4 Sets: 4 Front Squats + 8 Back Squats. For time: 5 Rounds — 10 Chest to Bar Pull Ups, 10 Dumbbell Box Step Overs 60/50cm. TC 15",
    dateLabel: "Fri 13 Mar",
    statusLabel: "Published",
    sourceLabel: "Ocr Import",
    exerciseCountLabel: "4 linked exercises",
    status: "published" as const,
  },
  {
    id: "dev-wod-sat",
    title: "Subota",
    description:
      "Teams of 3 — AMRAP 3 x 3 Sets: 30/24 Cal Row, 10 Devil Presses 22.5/15 kg, Max Cal Echo Bike in remaining time",
    dateLabel: "Sat 14 Mar",
    statusLabel: "Published",
    sourceLabel: "Ocr Import",
    exerciseCountLabel: "3 linked exercises",
    status: "published" as const,
  },
];

const devWorkoutDetailFixture: WorkoutDetailData = {
  id: "dev-wod-mon",
  title: "Ponedeljak",
  description:
    "Partner WOD — 3 Rounds for time: 800m Team Run, 50 Synchro Abmat Sit Ups, 24 Thrusters 50/35 kg. Rx+ 60/42.5 kg. TC 30",
  dateLabel: "Mon 09 Mar",
  status: "published",
  statusLabel: "Published",
  sourceLabel: "Ocr Import",
  rawText:
    "Partner WOD | 3 Rounds for time: | 800m Team Run | 50 Synchro Abmat Sit Ups | 24 Thrusters 50/35 kg | Rx+ 60/42,5 kg | TC 30",
  exercises: [
    {
      id: "dev-ex-run",
      name: "Running",
      description:
        "Maintain a consistent pace. Focus on breathing rhythm and foot strike.",
      aliases: ["Run", "800m Run", "Team Run"],
      tutorialUrl: null,
      notes: "800m as a team",
    },
    {
      id: "dev-ex-situps",
      name: "Abmat Sit Ups",
      description:
        "Full range of motion with Abmat behind lower back. Touch the ground behind your head at the bottom, touch toes at the top.",
      aliases: ["Sit Ups", "Synchro Abmat Sit Ups"],
      tutorialUrl: null,
      notes: "50 reps synchro",
    },
    {
      id: "dev-ex-thrusters",
      name: "Thrusters",
      description:
        "Front squat into a push press in one fluid motion. Full hip and knee extension at the top with arms locked out overhead.",
      aliases: ["Barbell Thrusters"],
      tutorialUrl: null,
      notes: "50/35 kg, Rx+ 60/42.5 kg",
    },
  ],
};

async function fetchPublishedWeekWorkouts() {
  if (devBypassEnabled) return devWorkoutFixtures;

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const week = getCurrentBelgradeWeekRange();
  const { data, error } = await supabase
    .from("workouts")
    .select("id, title, description, workout_date, status, source_type, workout_exercises(id)")
    .eq("status", "published")
    .gte("workout_date", week.start)
    .lte("workout_date", week.end)
    .order("workout_date", { ascending: true });

  if (error) {
    throw error;
  }

  return ((data ?? []) as WorkoutRow[]).map(formatWorkoutListItem);
}

async function fetchAdminWorkouts() {
  if (devBypassEnabled) return devWorkoutFixtures;

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase
    .from("workouts")
    .select("id, title, description, workout_date, status, source_type, workout_exercises(id)")
    .order("workout_date", { ascending: true });

  if (error) {
    throw error;
  }

  return ((data ?? []) as WorkoutRow[]).map(formatWorkoutListItem);
}

async function fetchWorkoutDetail(workoutId: string) {
  if (devBypassEnabled) {
    if (!workoutId) return null;
    const match = devWorkoutFixtures.find((w) => w.id === workoutId);
    if (!match) return devWorkoutDetailFixture;
    return {
      ...devWorkoutDetailFixture,
      id: match.id,
      title: match.title,
      description: match.description,
      dateLabel: match.dateLabel,
    };
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase
    .from("workouts")
    .select(
      `
        id,
        title,
        description,
        workout_date,
        status,
        source_type,
        published_at,
        raw_text,
        workout_exercises (
          id,
          sort_order,
          notes,
          exercise:exercises (
            id,
            canonical_name,
            aliases,
            description,
            tutorial_url
          )
        )
      `
    )
    .eq("id", workoutId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? formatWorkoutDetail(data as WorkoutDetailRow) : null;
}

export function usePublishedWeekWorkouts() {
  const [workouts, setWorkouts] = useState<WorkoutListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setWorkouts(await fetchPublishedWeekWorkouts());
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Unable to load this week's workouts.");
      setWorkouts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { workouts, loading, error, reload };
}

export function useAdminWorkouts() {
  const [workouts, setWorkouts] = useState<WorkoutListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setWorkouts(await fetchAdminWorkouts());
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Unable to load admin workouts.");
      setWorkouts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { workouts, loading, error, reload };
}

export function useWorkoutDetail(workoutId: string | undefined) {
  const [workout, setWorkout] = useState<WorkoutDetailData | null>(null);
  const [loading, setLoading] = useState(Boolean(workoutId));
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!workoutId) {
      setWorkout(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      setWorkout(await fetchWorkoutDetail(workoutId));
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Unable to load the workout.");
      setWorkout(null);
    } finally {
      setLoading(false);
    }
  }, [workoutId]);

  useEffect(() => {
    void reload();
  }, [workoutId]);

  useFocusEffect(
    useCallback(() => {
      if (!workoutId) {
        return undefined;
      }

      void reload();
      return undefined;
    }, [reload, workoutId]),
  );

  return { workout, loading, error, reload };
}
