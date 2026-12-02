import { beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();

vi.mock("react-native", () => ({
  Platform: { OS: "ios" },
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    rpc: rpcMock,
  },
}));

describe("admin dashboard data helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("fetches admin dashboard stats through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          group_id: "group-1",
          timezone: "Europe/Belgrade",
          active_member_count: 12,
          active_admin_count: 2,
          total_workout_count: 18,
          published_workout_count: 14,
          draft_workout_count: 3,
          archived_workout_count: 1,
          published_this_week_count: 5,
          result_count: 41,
          import_run_count: 3,
          pending_import_run_count: 1,
          failed_import_run_count: 0,
          pending_draft_count: 6,
          approved_draft_count: 8,
          rejected_draft_count: 1,
          published_draft_count: 8,
          mapping_count: 21,
          unresolved_mapping_count: 1,
          unresolved_draft_count: 1,
        },
      ],
      error: null,
    });

    const { fetchAdminDashboardStats } = await import("./admin-dashboard-data");

    await expect(fetchAdminDashboardStats("group-1")).resolves.toEqual({
      groupId: "group-1",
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
    });

    expect(rpcMock).toHaveBeenCalledWith("get_admin_dashboard_stats", {
      p_group_id: "group-1",
    });
  });

  it("returns null when the RPC returns no rows", async () => {
    rpcMock.mockResolvedValue({
      data: [],
      error: null,
    });

    const { fetchAdminDashboardStats } = await import("./admin-dashboard-data");

    await expect(fetchAdminDashboardStats("missing-group")).resolves.toBeNull();
  });
});
