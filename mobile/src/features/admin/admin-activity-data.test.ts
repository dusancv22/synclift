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

describe("admin activity data helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("lists admin activity through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          event_id: "activity-1",
          group_id: "group-1",
          actor_profile_id: "profile-1",
          actor_display_name: "Alex Admin",
          actor_email: "alex@example.com",
          event_type: "draft_published",
          entity_type: "workout_draft",
          entity_id: "draft-1",
          payload: { linked_exercise_count: 4 },
          created_at: "2026-03-14T10:15:00.000Z",
        },
      ],
      error: null,
    });

    const { fetchAdminActivity } = await import("./admin-activity-data");

    await expect(fetchAdminActivity("group-1", 25, "2026-03-15T00:00:00.000Z"))
      .resolves.toEqual([
        {
          id: "activity-1",
          groupId: "group-1",
          actorProfileId: "profile-1",
          actorDisplayName: "Alex Admin",
          actorEmail: "alex@example.com",
          eventType: "draft_published",
          eventLabel: "Draft Published",
          entityType: "workout_draft",
          entityLabel: "Workout Draft",
          entityId: "draft-1",
          payload: { linked_exercise_count: 4 },
          createdAt: "2026-03-14T10:15:00.000Z",
        },
      ]);

    expect(rpcMock).toHaveBeenCalledWith("list_admin_activity_events", {
      p_group_id: "group-1",
      p_limit: 25,
      p_before: "2026-03-15T00:00:00.000Z",
    });
  });

  it("lists entity activity through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          event_id: "activity-2",
          group_id: "group-1",
          actor_profile_id: null,
          actor_display_name: null,
          actor_email: "admin@example.com",
          event_type: "member_status_updated",
          entity_type: "group_member",
          entity_id: "member-2",
          payload: { next_status: "inactive" },
          created_at: "2026-03-14T09:40:00.000Z",
        },
      ],
      error: null,
    });

    const { fetchEntityAdminActivity } = await import("./admin-activity-data");

    await expect(
      fetchEntityAdminActivity("group-1", "group_member", "member-2", 10),
    ).resolves.toEqual([
      {
        id: "activity-2",
        groupId: "group-1",
        actorProfileId: null,
        actorDisplayName: "admin@example.com",
        actorEmail: "admin@example.com",
        eventType: "member_status_updated",
        eventLabel: "Member Status Updated",
        entityType: "group_member",
        entityLabel: "Group Member",
        entityId: "member-2",
        payload: { next_status: "inactive" },
        createdAt: "2026-03-14T09:40:00.000Z",
      },
    ]);

    expect(rpcMock).toHaveBeenCalledWith("list_entity_admin_activity", {
      p_group_id: "group-1",
      p_entity_type: "group_member",
      p_entity_id: "member-2",
      p_limit: 10,
    });
  });
});
