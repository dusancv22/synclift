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

describe("profile stats RPC helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("fetches current profile stats through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          profile_id: "profile-1",
          group_id: "group-1",
          display_name: "Ruben A.",
          email: "nikola@example.com",
          avatar_url: null,
          is_active: true,
          role: "admin",
          status: "active",
          joined_at: "2026-03-10T10:00:00.000Z",
          total_result_count: 6,
          unique_workout_count: 5,
          notes_count: 3,
          results_this_week_count: 4,
          first_result_at: "2026-03-01T10:00:00.000Z",
          last_result_at: "2026-03-12T10:00:00.000Z",
          top_score_type: "time",
        },
      ],
      error: null,
    });

    const { fetchCurrentProfileStats } = await import("./profile-stats-data");

    await expect(fetchCurrentProfileStats("group-1")).resolves.toEqual({
      profileId: "profile-1",
      groupId: "group-1",
      displayName: "Ruben A.",
      email: "nikola@example.com",
      avatarUrl: null,
      isActive: true,
      role: "admin",
      roleLabel: "Admin",
      status: "active",
      statusLabel: "Active",
      joinedAt: "2026-03-10T10:00:00.000Z",
      totalResults: 6,
      uniqueWorkouts: 5,
      notesCount: 3,
      resultsThisWeek: 4,
      firstResultAt: "2026-03-01T10:00:00.000Z",
      lastResultAt: "2026-03-12T10:00:00.000Z",
      topScoreType: "time",
      topScoreTypeLabel: "Time",
    });

    expect(rpcMock).toHaveBeenCalledWith("get_current_profile_stats", {
      p_group_id: "group-1",
    });
  });

  it("fetches group member stats through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          profile_id: "member-2",
          group_id: "group-1",
          display_name: null,
          email: "priya@example.com",
          avatar_url: null,
          is_active: true,
          role: "member",
          status: "inactive",
          joined_at: "2026-03-11T10:00:00.000Z",
          total_result_count: 2,
          unique_workout_count: 2,
          notes_count: 1,
          results_this_week_count: 1,
          first_result_at: "2026-03-05T10:00:00.000Z",
          last_result_at: "2026-03-11T10:00:00.000Z",
          top_score_type: "rounds_reps",
        },
      ],
      error: null,
    });

    const { fetchGroupMemberStats } = await import("./profile-stats-data");

    await expect(fetchGroupMemberStats("group-1", "member-2")).resolves.toEqual({
      profileId: "member-2",
      groupId: "group-1",
      displayName: "priya@example.com",
      email: "priya@example.com",
      avatarUrl: null,
      isActive: true,
      role: "member",
      roleLabel: "Member",
      status: "inactive",
      statusLabel: "Inactive",
      joinedAt: "2026-03-11T10:00:00.000Z",
      totalResults: 2,
      uniqueWorkouts: 2,
      notesCount: 1,
      resultsThisWeek: 1,
      firstResultAt: "2026-03-05T10:00:00.000Z",
      lastResultAt: "2026-03-11T10:00:00.000Z",
      topScoreType: "rounds_reps",
      topScoreTypeLabel: "Rounds Reps",
    });

    expect(rpcMock).toHaveBeenCalledWith("get_group_member_stats", {
      p_group_id: "group-1",
      p_profile_id: "member-2",
    });
  });
});
