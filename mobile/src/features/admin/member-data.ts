import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import type { Database, Json } from "@/types/db";
import { titleCase } from "@/utils/format";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type GroupRole = Database["public"]["Enums"]["group_role"];
type MemberStatus = Database["public"]["Enums"]["member_status"];
type ScoreType = Database["public"]["Enums"]["score_type"];

type GroupMemberRow =
  Database["public"]["Functions"]["list_group_members"]["Returns"][number];
type GroupMemberDetailRow =
  Database["public"]["Functions"]["get_group_member_detail"]["Returns"][number];

export type GroupMemberListItem = {
  profileId: string;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
  role: GroupRole;
  roleLabel: string;
  status: MemberStatus;
  statusLabel: string;
  joinedAt: string;
};

export type GroupMemberRecentResult = {
  resultId: string;
  workoutId: string;
  workoutTitle: string;
  workoutDate: string;
  scoreType: ScoreType;
  scoreTypeLabel: string;
  scoreDisplay: string;
  submittedAt: string;
};

export type GroupMemberDetail = GroupMemberListItem & {
  isActiveProfile: boolean;
  totalResults: number;
  uniqueWorkouts: number;
  notesCount: number;
  resultsThisWeek: number;
  firstResultAt: string | null;
  lastResultAt: string | null;
  topScoreType: ScoreType | null;
  topScoreTypeLabel: string | null;
  recentResults: GroupMemberRecentResult[];
};

const devMemberFixtures: GroupMemberListItem[] = [
  {
    profileId: "dev-bypass-user",
    displayName: "Dev Admin",
    email: "dev-admin@synclift.local",
    avatarUrl: null,
    role: "admin",
    roleLabel: "Admin",
    status: "active",
    statusLabel: "Active",
    joinedAt: "2026-03-12T09:00:00.000Z",
  },
  {
    profileId: "dev-member-2",
    displayName: "Iris C.",
    email: "iris@example.com",
    avatarUrl: null,
    role: "member",
    roleLabel: "Member",
    status: "active",
    statusLabel: "Active",
    joinedAt: "2026-03-12T09:05:00.000Z",
  },
];

const devMemberDetailFixture: GroupMemberDetail = {
  profileId: "dev-member-2",
  displayName: "Iris C.",
  email: "iris@example.com",
  avatarUrl: null,
  role: "member",
  roleLabel: "Member",
  status: "active",
  statusLabel: "Active",
  joinedAt: "2026-03-12T09:05:00.000Z",
  isActiveProfile: true,
  totalResults: 3,
  uniqueWorkouts: 3,
  notesCount: 1,
  resultsThisWeek: 2,
  firstResultAt: "2026-03-05T18:30:00.000Z",
  lastResultAt: "2026-03-12T19:05:00.000Z",
  topScoreType: "rounds_reps",
  topScoreTypeLabel: "Rounds Reps",
  recentResults: [
    {
      resultId: "dev-res-3",
      workoutId: "dev-wod-wed",
      workoutTitle: "Sreda",
      workoutDate: "2026-03-11",
      scoreType: "rounds_reps",
      scoreTypeLabel: "Rounds Reps",
      scoreDisplay: "5+12",
      submittedAt: "2026-03-11T18:00:00.000Z",
    },
    {
      resultId: "dev-res-2",
      workoutId: "dev-wod-mon",
      workoutTitle: "Ponedeljak",
      workoutDate: "2026-03-09",
      scoreType: "time",
      scoreTypeLabel: "Time",
      scoreDisplay: "22:45",
      submittedAt: "2026-03-09T18:30:00.000Z",
    },
  ],
};

function formatGroupMember(row: GroupMemberRow): GroupMemberListItem {
  return {
    profileId: row.profile_id,
    displayName: row.display_name ?? row.email ?? "Unnamed athlete",
    email: row.email,
    avatarUrl: row.avatar_url,
    role: row.role,
    roleLabel: titleCase(row.role),
    status: row.status,
    statusLabel: titleCase(row.status),
    joinedAt: row.joined_at,
  };
}

function formatRecentResults(value: Json | null): GroupMemberRecentResult[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return null;
      }

      const resultId = typeof item.result_id === "string" ? item.result_id : null;
      const workoutId = typeof item.workout_id === "string" ? item.workout_id : null;
      const workoutTitle =
        typeof item.workout_title === "string" ? item.workout_title : null;
      const workoutDate =
        typeof item.workout_date === "string" ? item.workout_date : null;
      const scoreDisplay =
        typeof item.score_display === "string" ? item.score_display : null;
      const submittedAt =
        typeof item.submitted_at === "string" ? item.submitted_at : null;
      const scoreType =
        item.score_type === "time" ||
        item.score_type === "rounds_reps" ||
        item.score_type === "weight" ||
        item.score_type === "reps" ||
        item.score_type === "distance" ||
        item.score_type === "points" ||
        item.score_type === "other"
          ? item.score_type
          : null;

      if (!resultId || !workoutId || !workoutTitle || !workoutDate || !scoreDisplay || !submittedAt || !scoreType) {
        return null;
      }

      return {
        resultId,
        workoutId,
        workoutTitle,
        workoutDate,
        scoreType,
        scoreTypeLabel: titleCase(scoreType),
        scoreDisplay,
        submittedAt,
      };
    })
    .filter((item): item is GroupMemberRecentResult => item !== null);
}

function formatGroupMemberDetail(row: GroupMemberDetailRow): GroupMemberDetail {
  return {
    profileId: row.profile_id,
    displayName: row.display_name ?? row.email ?? "Unnamed athlete",
    email: row.email,
    avatarUrl: row.avatar_url,
    role: row.role,
    roleLabel: titleCase(row.role),
    status: row.status,
    statusLabel: titleCase(row.status),
    joinedAt: row.joined_at,
    isActiveProfile: row.is_active,
    totalResults: Number(row.total_result_count),
    uniqueWorkouts: Number(row.unique_workout_count),
    notesCount: Number(row.notes_count),
    resultsThisWeek: Number(row.results_this_week_count),
    firstResultAt: row.first_result_at,
    lastResultAt: row.last_result_at,
    topScoreType: row.top_score_type,
    topScoreTypeLabel: row.top_score_type ? titleCase(row.top_score_type) : null,
    recentResults: formatRecentResults(row.recent_results),
  };
}

export async function fetchGroupMembers(groupId: string) {
  if (devBypassEnabled) {
    return devMemberFixtures;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("list_group_members", {
    p_group_id: groupId,
  });

  if (error) {
    throw error;
  }

  return ((data ?? []) as GroupMemberRow[]).map(formatGroupMember);
}

export async function fetchGroupMemberDetail(groupId: string, profileId: string) {
  if (devBypassEnabled) {
    return devMemberDetailFixture.profileId === profileId
      ? { ...devMemberDetailFixture, profileId }
      : null;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("get_group_member_detail", {
    p_group_id: groupId,
    p_profile_id: profileId,
  });

  if (error) {
    throw error;
  }

  const row = ((data ?? []) as GroupMemberDetailRow[])[0];
  return row ? formatGroupMemberDetail(row) : null;
}

export async function updateGroupMemberRole(
  groupId: string,
  profileId: string,
  role: GroupRole,
) {
  if (devBypassEnabled) {
    return profileId;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("update_group_member_role", {
    p_group_id: groupId,
    p_profile_id: profileId,
    p_role: role,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function updateGroupMemberStatus(
  groupId: string,
  profileId: string,
  status: MemberStatus,
) {
  if (devBypassEnabled) {
    return profileId;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("update_group_member_status", {
    p_group_id: groupId,
    p_profile_id: profileId,
    p_status: status,
  });

  if (error) {
    throw error;
  }

  return data;
}
