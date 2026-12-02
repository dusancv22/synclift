import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/db";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type AdminDashboardStatsRow =
  Database["public"]["Functions"]["get_admin_dashboard_stats"]["Returns"][number];

export type AdminDashboardStats = {
  groupId: string;
  timezone: string;
  activeMembers: number;
  activeAdmins: number;
  totalWorkouts: number;
  publishedWorkouts: number;
  draftWorkouts: number;
  archivedWorkouts: number;
  publishedThisWeek: number;
  resultsLogged: number;
  importRuns: number;
  pendingImportRuns: number;
  failedImportRuns: number;
  pendingDrafts: number;
  approvedDrafts: number;
  rejectedDrafts: number;
  publishedDrafts: number;
  mappings: number;
  unresolvedMappings: number;
  unresolvedDrafts: number;
};

const devDashboardFixture: AdminDashboardStats = {
  groupId: "dev-group-1",
  timezone: "Europe/Belgrade",
  activeMembers: 12,
  activeAdmins: 2,
  totalWorkouts: 18,
  publishedWorkouts: 14,
  draftWorkouts: 3,
  archivedWorkouts: 1,
  publishedThisWeek: 5,
  resultsLogged: 41,
  importRuns: 3,
  pendingImportRuns: 1,
  failedImportRuns: 0,
  pendingDrafts: 6,
  approvedDrafts: 8,
  rejectedDrafts: 1,
  publishedDrafts: 8,
  mappings: 21,
  unresolvedMappings: 1,
  unresolvedDrafts: 1,
};

function formatAdminDashboardStats(
  row: AdminDashboardStatsRow,
): AdminDashboardStats {
  return {
    groupId: row.group_id,
    timezone: row.timezone,
    activeMembers: Number(row.active_member_count),
    activeAdmins: Number(row.active_admin_count),
    totalWorkouts: Number(row.total_workout_count),
    publishedWorkouts: Number(row.published_workout_count),
    draftWorkouts: Number(row.draft_workout_count),
    archivedWorkouts: Number(row.archived_workout_count),
    publishedThisWeek: Number(row.published_this_week_count),
    resultsLogged: Number(row.result_count),
    importRuns: Number(row.import_run_count),
    pendingImportRuns: Number(row.pending_import_run_count),
    failedImportRuns: Number(row.failed_import_run_count),
    pendingDrafts: Number(row.pending_draft_count),
    approvedDrafts: Number(row.approved_draft_count),
    rejectedDrafts: Number(row.rejected_draft_count),
    publishedDrafts: Number(row.published_draft_count),
    mappings: Number(row.mapping_count),
    unresolvedMappings: Number(row.unresolved_mapping_count),
    unresolvedDrafts: Number(row.unresolved_draft_count),
  };
}

export async function fetchAdminDashboardStats(groupId: string) {
  if (devBypassEnabled) {
    return devDashboardFixture;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("get_admin_dashboard_stats", {
    p_group_id: groupId,
  });

  if (error) {
    throw error;
  }

  const row = ((data ?? []) as AdminDashboardStatsRow[])[0];
  return row ? formatAdminDashboardStats(row) : null;
}
