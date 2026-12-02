import { useQuery } from "@tanstack/react-query";
import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/lib/query-client";
import { useAuthSession } from "@/features/auth/AuthProvider";

const devBypassEnabled = Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

// ─── Types ───────────────────────────────────────────────────────────────────

export type LeaderboardStanding = {
  profileId: string;
  displayName: string;
  avatarUrl: string | null;
  totalPoints: number;
  workoutCount: number;
  rank: number;
};

// ─── Date utilities (Europe/Belgrade) ────────────────────────────────────────

function getBelgradeDateKey(reference = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Belgrade",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(reference);

  const lookup = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${lookup.year}-${lookup.month}-${lookup.day}`;
}

function parseIsoDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatUtcDateAsIso(value: Date) {
  return value.toISOString().slice(0, 10);
}

export function getCurrentWeekRange(reference = new Date()) {
  const today = parseIsoDate(getBelgradeDateKey(reference));
  const dayOfWeek = today.getUTCDay();
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  const weekStart = new Date(today);
  weekStart.setUTCDate(today.getUTCDate() - daysSinceMonday);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekStart.getUTCDate() + 6);
  return { start: formatUtcDateAsIso(weekStart), end: formatUtcDateAsIso(weekEnd) };
}

export function getCurrentMonthRange(reference = new Date()) {
  const todayKey = getBelgradeDateKey(reference);
  const [year, month] = todayKey.split("-").map(Number);
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const end = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { start, end };
}

// ─── Dev bypass fixture data ────────────────────────────────────────────────

const devLeaderboardFixtures: LeaderboardStanding[] = [
  {
    profileId: "dev-bypass-user",
    displayName: "Dev Admin",
    avatarUrl: null,
    totalPoints: 38,
    workoutCount: 4,
    rank: 1,
  },
  {
    profileId: "dev-user-2",
    displayName: "Sam Whitfield",
    avatarUrl: null,
    totalPoints: 34,
    workoutCount: 4,
    rank: 2,
  },
  {
    profileId: "dev-user-3",
    displayName: "Iris Calloway",
    avatarUrl: null,
    totalPoints: 28,
    workoutCount: 3,
    rank: 3,
  },
  {
    profileId: "dev-user-4",
    displayName: "Kai Moreno",
    avatarUrl: null,
    totalPoints: 22,
    workoutCount: 3,
    rank: 4,
  },
  {
    profileId: "dev-user-5",
    displayName: "Nora Ellison",
    avatarUrl: null,
    totalPoints: 16,
    workoutCount: 2,
    rank: 5,
  },
  {
    profileId: "dev-user-6",
    displayName: "Ruben Achterberg",
    avatarUrl: null,
    totalPoints: 10,
    workoutCount: 1,
    rank: 6,
  },
];

// ─── Fetch standings via RPC ─────────────────────────────────────────────────

async function fetchLeaderboardStandings(
  groupId: string,
  from: string,
  to: string,
): Promise<LeaderboardStanding[]> {
  if (devBypassEnabled) return devLeaderboardFixtures;

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("get_leaderboard_standings", {
    p_group_id: groupId,
    p_from: from,
    p_to: to,
  });

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => ({
    profileId: row.profile_id,
    displayName: row.display_name ?? "Unknown",
    avatarUrl: row.avatar_url,
    totalPoints: row.total_points,
    workoutCount: row.workout_count,
    rank: row.rank,
  }));
}

// ─── Hooks ───────────────────────────────────────────────────────────────────

/**
 * Fetches the user's active group_id from group_members.
 * Memoized per session — called once and cached.
 */
function useActiveGroupId() {
  const { user } = useAuthSession();
  const userId = user?.id ?? "__none__";

  return useQuery({
    queryKey: queryKeys.leaderboard.activeGroup(userId),
    queryFn: async () => {
      if (devBypassEnabled) return "dev-group-id";
      if (!supabase || !user) return null;
      const { data, error } = await supabase
        .from("group_members")
        .select("group_id")
        .eq("profile_id", user.id)
        .eq("status", "active")
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data?.group_id ?? null;
    },
    enabled: Boolean(user),
    staleTime: Infinity,
  });
}

export function useWeeklyLeaderboard() {
  const groupQuery = useActiveGroupId();
  const groupId = groupQuery.data;
  const range = getCurrentWeekRange();
  const queryGroupId = groupId ?? "__none__";

  return useQuery({
    queryKey: queryKeys.leaderboard.weekly(queryGroupId, range.start, range.end),
    queryFn: () => fetchLeaderboardStandings(groupId!, range.start, range.end),
    enabled: Boolean(groupId),
  });
}

export function useMonthlyLeaderboard() {
  const groupQuery = useActiveGroupId();
  const groupId = groupQuery.data;
  const range = getCurrentMonthRange();
  const queryGroupId = groupId ?? "__none__";

  return useQuery({
    queryKey: queryKeys.leaderboard.monthly(queryGroupId, range.start, range.end),
    queryFn: () => fetchLeaderboardStandings(groupId!, range.start, range.end),
    enabled: Boolean(groupId),
  });
}
