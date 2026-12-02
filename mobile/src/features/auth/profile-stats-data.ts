import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/db";
import { titleCase } from "@/utils/format";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type CurrentProfileStatsRow =
  Database["public"]["Functions"]["get_current_profile_stats"]["Returns"][number];

type GroupMemberStatsRow =
  Database["public"]["Functions"]["get_group_member_stats"]["Returns"][number];

export type ProfileStats = {
  profileId: string;
  groupId: string | null;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
  isActive: boolean;
  role: Database["public"]["Enums"]["group_role"] | null;
  roleLabel: string | null;
  status: Database["public"]["Enums"]["member_status"] | null;
  statusLabel: string | null;
  joinedAt: string | null;
  totalResults: number;
  uniqueWorkouts: number;
  notesCount: number;
  resultsThisWeek: number;
  firstResultAt: string | null;
  lastResultAt: string | null;
  topScoreType: Database["public"]["Enums"]["score_type"] | null;
  topScoreTypeLabel: string | null;
};

const devCurrentProfileStatsFixture: ProfileStats = {
  profileId: "dev-bypass-user",
  groupId: "dev-group-1",
  displayName: "Dev Admin",
  email: "dev-admin@synclift.local",
  avatarUrl: null,
  isActive: true,
  role: "admin",
  roleLabel: "Admin",
  status: "active",
  statusLabel: "Active",
  joinedAt: "2026-03-12T09:00:00.000Z",
  totalResults: 6,
  uniqueWorkouts: 6,
  notesCount: 4,
  resultsThisWeek: 4,
  firstResultAt: "2026-03-02T18:30:00.000Z",
  lastResultAt: "2026-03-12T18:45:00.000Z",
  topScoreType: "time",
  topScoreTypeLabel: "Time",
};

const devGroupMemberStatsFixture: ProfileStats = {
  profileId: "dev-member-2",
  groupId: "dev-group-1",
  displayName: "Iris C.",
  email: "iris@example.com",
  avatarUrl: null,
  isActive: true,
  role: "member",
  roleLabel: "Member",
  status: "active",
  statusLabel: "Active",
  joinedAt: "2026-03-12T09:05:00.000Z",
  totalResults: 3,
  uniqueWorkouts: 3,
  notesCount: 1,
  resultsThisWeek: 2,
  firstResultAt: "2026-03-05T18:30:00.000Z",
  lastResultAt: "2026-03-12T19:05:00.000Z",
  topScoreType: "rounds_reps",
  topScoreTypeLabel: "Rounds Reps",
};

function formatProfileStats(row: CurrentProfileStatsRow | GroupMemberStatsRow): ProfileStats {
  return {
    profileId: row.profile_id,
    groupId: row.group_id,
    displayName: row.display_name ?? row.email ?? "Unnamed athlete",
    email: row.email,
    avatarUrl: row.avatar_url,
    isActive: row.is_active,
    role: row.role,
    roleLabel: row.role ? titleCase(row.role) : null,
    status: row.status,
    statusLabel: row.status ? titleCase(row.status) : null,
    joinedAt: row.joined_at,
    totalResults: Number(row.total_result_count),
    uniqueWorkouts: Number(row.unique_workout_count),
    notesCount: Number(row.notes_count),
    resultsThisWeek: Number(row.results_this_week_count),
    firstResultAt: row.first_result_at,
    lastResultAt: row.last_result_at,
    topScoreType: row.top_score_type,
    topScoreTypeLabel: row.top_score_type ? titleCase(row.top_score_type) : null,
  };
}

export async function fetchCurrentProfileStats(groupId?: string | null) {
  if (devBypassEnabled) {
    return {
      ...devCurrentProfileStatsFixture,
      groupId: groupId ?? devCurrentProfileStatsFixture.groupId,
    };
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("get_current_profile_stats", {
    p_group_id: groupId ?? null,
  });

  if (error) {
    throw error;
  }

  const row = ((data ?? []) as CurrentProfileStatsRow[])[0];
  return row ? formatProfileStats(row) : null;
}

export async function fetchGroupMemberStats(groupId: string, profileId: string) {
  if (devBypassEnabled) {
    return {
      ...devGroupMemberStatsFixture,
      groupId,
      profileId,
    };
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("get_group_member_stats", {
    p_group_id: groupId,
    p_profile_id: profileId,
  });

  if (error) {
    throw error;
  }

  const row = ((data ?? []) as GroupMemberStatsRow[])[0];
  return row ? formatProfileStats(row) : null;
}
