import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/lib/query-client";
import { useAuthSession } from "@/features/auth/AuthProvider";
import type { Database } from "@/types/db";

const devBypassEnabled = Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type ScoreType = Database["public"]["Enums"]["score_type"];

// ─── Types ───────────────────────────────────────────────────────────────────

export type SubmitResultPayload = {
  workoutId: string;
  scoreType: ScoreType;
  scoreDisplay: string;
  primaryValue: number | null;
  secondaryValue: number | null;
  notes: string | null;
};

export type ResultEntry = {
  id: string;
  workoutId: string;
  scoreType: ScoreType;
  scoreDisplay: string;
  primaryValue: number | null;
  secondaryValue: number | null;
  notes: string | null;
  submittedAt: string;
};

export type ResultHistoryItem = {
  id: string;
  workoutId: string;
  workoutTitle: string;
  workoutDate: string;
  scoreType: ScoreType;
  scoreDisplay: string;
  notes: string | null;
  submittedAt: string;
};

export type ResultDetailItem = ResultHistoryItem & {
  primaryValue: number | null;
  secondaryValue: number | null;
};

// ─── Formatters ──────────────────────────────────────────────────────────────

function formatResultEntry(
  row: Database["public"]["Tables"]["result_entries"]["Row"],
): ResultEntry {
  return {
    id: row.id,
    workoutId: row.workout_id,
    scoreType: row.score_type,
    scoreDisplay: row.score_display,
    primaryValue: row.primary_value,
    secondaryValue: row.secondary_value,
    notes: row.notes,
    submittedAt: row.submitted_at,
  };
}

function formatDateLabel(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Belgrade",
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).formatToParts(date);

  const lookup = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${lookup.weekday} ${lookup.day} ${lookup.month}`;
}

// ─── Dev bypass fixtures ─────────────────────────────────────────────────────

const devResultFixtures: ResultHistoryItem[] = [
  {
    id: "dev-res-1",
    workoutId: "dev-wod-mon",
    workoutTitle: "Ponedeljak",
    workoutDate: "Mon 09 Mar",
    scoreType: "time",
    scoreDisplay: "22:45",
    notes: "Went unbroken on thrusters round 1",
    submittedAt: "2026-03-09T18:30:00.000Z",
  },
  {
    id: "dev-res-2",
    workoutId: "dev-wod-tue",
    workoutTitle: "Utorak",
    workoutDate: "Tue 10 Mar",
    scoreType: "rounds_reps",
    scoreDisplay: "5+12",
    notes: null,
    submittedAt: "2026-03-10T18:15:00.000Z",
  },
  {
    id: "dev-res-3",
    workoutId: "dev-wod-wed",
    workoutTitle: "Sreda",
    workoutDate: "Wed 11 Mar",
    scoreType: "time",
    scoreDisplay: "18:32",
    notes: "Row felt strong today",
    submittedAt: "2026-03-11T18:00:00.000Z",
  },
  {
    id: "dev-res-4",
    workoutId: "dev-wod-thu",
    workoutTitle: "Cetvrtak",
    workoutDate: "Thu 12 Mar",
    scoreType: "weight",
    scoreDisplay: "85 kg",
    notes: "PR on clean & jerk",
    submittedAt: "2026-03-12T18:45:00.000Z",
  },
  {
    id: "dev-res-5",
    workoutId: "dev-wod-prev-mon",
    workoutTitle: "Ponedeljak",
    workoutDate: "Mon 02 Mar",
    scoreType: "time",
    scoreDisplay: "24:10",
    notes: "First week back after rest",
    submittedAt: "2026-03-02T18:30:00.000Z",
  },
  {
    id: "dev-res-6",
    workoutId: "dev-wod-prev-wed",
    workoutTitle: "Sreda",
    workoutDate: "Wed 04 Mar",
    scoreType: "rounds_reps",
    scoreDisplay: "4+8",
    notes: null,
    submittedAt: "2026-03-04T18:00:00.000Z",
  },
];

const devMyResultFixture: ResultEntry = {
  id: "dev-res-1",
  workoutId: "dev-wod-mon",
  scoreType: "time",
  scoreDisplay: "22:45",
  primaryValue: 1365,
  secondaryValue: null,
  notes: "Went unbroken on thrusters round 1",
  submittedAt: "2026-03-09T18:30:00.000Z",
};

const devResultDetailFixtures: ResultDetailItem[] = [
  {
    id: "dev-res-1",
    workoutId: "dev-wod-mon",
    workoutTitle: "Ponedeljak",
    workoutDate: "Mon 09 Mar",
    scoreType: "time",
    scoreDisplay: "22:45",
    primaryValue: 1365,
    secondaryValue: null,
    notes: "Went unbroken on thrusters round 1",
    submittedAt: "2026-03-09T18:30:00.000Z",
  },
  {
    id: "dev-res-2",
    workoutId: "dev-wod-tue",
    workoutTitle: "Utorak",
    workoutDate: "Tue 10 Mar",
    scoreType: "rounds_reps",
    scoreDisplay: "5+12",
    primaryValue: 5,
    secondaryValue: 12,
    notes: null,
    submittedAt: "2026-03-10T18:15:00.000Z",
  },
  {
    id: "dev-res-3",
    workoutId: "dev-wod-wed",
    workoutTitle: "Sreda",
    workoutDate: "Wed 11 Mar",
    scoreType: "time",
    scoreDisplay: "18:32",
    primaryValue: 1112,
    secondaryValue: null,
    notes: "Row felt strong today",
    submittedAt: "2026-03-11T18:00:00.000Z",
  },
  {
    id: "dev-res-4",
    workoutId: "dev-wod-thu",
    workoutTitle: "Cetvrtak",
    workoutDate: "Thu 12 Mar",
    scoreType: "weight",
    scoreDisplay: "85 kg",
    primaryValue: 85,
    secondaryValue: null,
    notes: "PR on clean & jerk",
    submittedAt: "2026-03-12T18:45:00.000Z",
  },
  {
    id: "dev-res-5",
    workoutId: "dev-wod-prev-mon",
    workoutTitle: "Ponedeljak",
    workoutDate: "Mon 02 Mar",
    scoreType: "time",
    scoreDisplay: "24:10",
    primaryValue: 1450,
    secondaryValue: null,
    notes: "First week back after rest",
    submittedAt: "2026-03-02T18:30:00.000Z",
  },
  {
    id: "dev-res-6",
    workoutId: "dev-wod-prev-wed",
    workoutTitle: "Sreda",
    workoutDate: "Wed 04 Mar",
    scoreType: "rounds_reps",
    scoreDisplay: "4+8",
    primaryValue: 4,
    secondaryValue: 8,
    notes: null,
    submittedAt: "2026-03-04T18:00:00.000Z",
  },
];

// ─── Submit result (upsert) ──────────────────────────────────────────────────

async function submitResult(profileId: string, payload: SubmitResultPayload) {
  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  if (!profileId) {
    throw new Error("You must be signed in to log a result.");
  }

  const { data, error } = await supabase.rpc("upsert_current_user_result", {
    p_workout_id: payload.workoutId,
    p_score_type: payload.scoreType,
    p_score_display: payload.scoreDisplay,
    p_primary_value: payload.primaryValue,
    p_secondary_value: payload.secondaryValue,
    p_notes: payload.notes,
  });

  if (error) {
    throw error;
  }

  return formatResultEntry(data);
}

export function useSubmitResult() {
  const { user } = useAuthSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitResultPayload) => {
      if (devBypassEnabled) return Promise.resolve(devMyResultFixture);
      if (!user) {
        throw new Error("You must be signed in to log a result.");
      }
      return submitResult(user.id, payload);
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.results.all });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.results.byWorkout(variables.workoutId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.workouts.detail(variables.workoutId),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard.all });
    },
  });
}

// ─── Fetch current user's result for a workout ──────────────────────────────

async function fetchMyResultForWorkout(
  profileId: string,
  workoutId: string,
): Promise<ResultEntry | null> {
  if (devBypassEnabled) {
    return workoutId === "dev-wod-mon" ? devMyResultFixture : null;
  }
  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase
    .from("result_entries")
    .select("*")
    .eq("workout_id", workoutId)
    .eq("profile_id", profileId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? formatResultEntry(data) : null;
}

export function useMyResultForWorkout(workoutId: string | undefined) {
  const { user } = useAuthSession();

  return useQuery({
    queryKey: queryKeys.results.byWorkout(workoutId ?? "__none__"),
    queryFn: () => fetchMyResultForWorkout(user!.id, workoutId!),
    enabled: Boolean(user && workoutId),
  });
}

// ─── Fetch user's result history ─────────────────────────────────────────────

type ResultWithWorkout = Database["public"]["Tables"]["result_entries"]["Row"] & {
  workout: Pick<
    Database["public"]["Tables"]["workouts"]["Row"],
    "title" | "workout_date"
  > | null;
};

function formatResultHistoryItem(row: ResultWithWorkout): ResultHistoryItem {
  return {
    id: row.id,
    workoutId: row.workout_id,
    workoutTitle: row.workout?.title ?? "Unknown workout",
    workoutDate: row.workout?.workout_date
      ? formatDateLabel(row.workout.workout_date)
      : "Unknown date",
    scoreType: row.score_type,
    scoreDisplay: row.score_display,
    notes: row.notes,
    submittedAt: row.submitted_at,
  };
}

function formatResultDetailItem(row: ResultWithWorkout): ResultDetailItem {
  return {
    ...formatResultHistoryItem(row),
    primaryValue: row.primary_value,
    secondaryValue: row.secondary_value,
  };
}

async function fetchResultHistory(profileId: string): Promise<ResultHistoryItem[]> {
  if (devBypassEnabled) return devResultFixtures;
  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase
    .from("result_entries")
    .select(
      `
        *,
        workout:workouts!result_entries_workout_id_fkey (
          title,
          workout_date
        )
      `,
    )
    .eq("profile_id", profileId)
    .order("submitted_at", { ascending: false });

  if (error) {
    throw error;
  }

  return ((data ?? []) as ResultWithWorkout[]).map(formatResultHistoryItem);
}

export function useResultHistory() {
  const { user } = useAuthSession();

  return useQuery({
    queryKey: queryKeys.results.history(),
    queryFn: () => fetchResultHistory(user!.id),
    enabled: Boolean(user),
  });
}

async function fetchResultDetail(
  profileId: string,
  resultId: string,
): Promise<ResultDetailItem | null> {
  if (devBypassEnabled) {
    return devResultDetailFixtures.find((item) => item.id === resultId) ?? null;
  }
  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase
    .from("result_entries")
    .select(
      `
        *,
        workout:workouts!result_entries_workout_id_fkey (
          title,
          workout_date
        )
      `,
    )
    .eq("id", resultId)
    .eq("profile_id", profileId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? formatResultDetailItem(data as ResultWithWorkout) : null;
}

export function useResultDetail(resultId: string | undefined) {
  const { user } = useAuthSession();

  return useQuery({
    queryKey: queryKeys.results.detail(resultId ?? "__none__"),
    queryFn: () => fetchResultDetail(user!.id, resultId!),
    enabled: Boolean(user && resultId),
  });
}

export const __testables = {
  submitResult,
  fetchResultDetail,
  formatDateLabel,
  formatResultDetailItem,
  formatResultHistoryItem,
};
