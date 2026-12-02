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

describe("admin member data helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("lists group members through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          profile_id: "member-1",
          display_name: "Ruben A.",
          email: "nikola@example.com",
          avatar_url: null,
          role: "admin",
          status: "active",
          joined_at: "2026-03-10T10:00:00.000Z",
        },
        {
          profile_id: "member-2",
          display_name: null,
          email: "priya@example.com",
          avatar_url: null,
          role: "member",
          status: "inactive",
          joined_at: "2026-03-11T10:00:00.000Z",
        },
      ],
      error: null,
    });

    const { fetchGroupMembers } = await import("./member-data");

    await expect(fetchGroupMembers("group-1")).resolves.toEqual([
      {
        profileId: "member-1",
        displayName: "Ruben A.",
        email: "nikola@example.com",
        avatarUrl: null,
        role: "admin",
        roleLabel: "Admin",
        status: "active",
        statusLabel: "Active",
        joinedAt: "2026-03-10T10:00:00.000Z",
      },
      {
        profileId: "member-2",
        displayName: "priya@example.com",
        email: "priya@example.com",
        avatarUrl: null,
        role: "member",
        roleLabel: "Member",
        status: "inactive",
        statusLabel: "Inactive",
        joinedAt: "2026-03-11T10:00:00.000Z",
      },
    ]);

    expect(rpcMock).toHaveBeenCalledWith("list_group_members", {
      p_group_id: "group-1",
    });
  });

  it("updates a group member role through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "member-1",
      error: null,
    });

    const { updateGroupMemberRole } = await import("./member-data");

    await expect(
      updateGroupMemberRole("group-1", "member-1", "admin"),
    ).resolves.toBe("member-1");

    expect(rpcMock).toHaveBeenCalledWith("update_group_member_role", {
      p_group_id: "group-1",
      p_profile_id: "member-1",
      p_role: "admin",
    });
  });

  it("updates a group member status through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "member-1",
      error: null,
    });

    const { updateGroupMemberStatus } = await import("./member-data");

    await expect(
      updateGroupMemberStatus("group-1", "member-1", "inactive"),
    ).resolves.toBe("member-1");

    expect(rpcMock).toHaveBeenCalledWith("update_group_member_status", {
      p_group_id: "group-1",
      p_profile_id: "member-1",
      p_status: "inactive",
    });
  });

  it("fetches group member detail through the expected RPC", async () => {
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
          status: "active",
          joined_at: "2026-03-11T10:00:00.000Z",
          total_result_count: 2,
          unique_workout_count: 2,
          notes_count: 1,
          results_this_week_count: 1,
          first_result_at: "2026-03-05T10:00:00.000Z",
          last_result_at: "2026-03-11T10:00:00.000Z",
          top_score_type: "rounds_reps",
          recent_results: [
            {
              result_id: "result-1",
              workout_id: "workout-1",
              workout_title: "Ponedeljak",
              workout_date: "2026-03-09",
              score_type: "time",
              score_display: "22:45",
              submitted_at: "2026-03-09T18:30:00.000Z",
            },
          ],
        },
      ],
      error: null,
    });

    const { fetchGroupMemberDetail } = await import("./member-data");

    await expect(fetchGroupMemberDetail("group-1", "member-2")).resolves.toEqual({
      profileId: "member-2",
      displayName: "priya@example.com",
      email: "priya@example.com",
      avatarUrl: null,
      role: "member",
      roleLabel: "Member",
      status: "active",
      statusLabel: "Active",
      joinedAt: "2026-03-11T10:00:00.000Z",
      isActiveProfile: true,
      totalResults: 2,
      uniqueWorkouts: 2,
      notesCount: 1,
      resultsThisWeek: 1,
      firstResultAt: "2026-03-05T10:00:00.000Z",
      lastResultAt: "2026-03-11T10:00:00.000Z",
      topScoreType: "rounds_reps",
      topScoreTypeLabel: "Rounds Reps",
      recentResults: [
        {
          resultId: "result-1",
          workoutId: "workout-1",
          workoutTitle: "Ponedeljak",
          workoutDate: "2026-03-09",
          scoreType: "time",
          scoreTypeLabel: "Time",
          scoreDisplay: "22:45",
          submittedAt: "2026-03-09T18:30:00.000Z",
        },
      ],
    });

    expect(rpcMock).toHaveBeenCalledWith("get_group_member_detail", {
      p_group_id: "group-1",
      p_profile_id: "member-2",
    });
  });
});
