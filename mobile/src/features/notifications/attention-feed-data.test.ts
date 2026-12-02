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

describe("attention feed data helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("fetches admin attention feed through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          item_key: "pending-drafts",
          severity: "warning",
          kind: "ocr_review",
          title: "Draft review queue needs attention",
          message: "2 drafts still need review before they can be published.",
          href: "/admin/review-ocr/draft-1",
          entity_type: "workout_draft",
          entity_id: "draft-1",
          created_at: "2026-03-14T09:15:00.000Z",
        },
      ],
      error: null,
    });

    const { fetchAdminAttentionFeed } = await import("./attention-feed-data");

    await expect(fetchAdminAttentionFeed("group-1")).resolves.toEqual([
      {
        key: "pending-drafts",
        severity: "warning",
        severityLabel: "Warning",
        kind: "ocr_review",
        kindLabel: "Ocr Review",
        title: "Draft review queue needs attention",
        message: "2 drafts still need review before they can be published.",
        href: "/admin/review-ocr/draft-1",
        entityType: "workout_draft",
        entityLabel: "Workout Draft",
        entityId: "draft-1",
        createdAt: "2026-03-14T09:15:00.000Z",
      },
    ]);

    expect(rpcMock).toHaveBeenCalledWith("get_admin_attention_feed", {
      p_group_id: "group-1",
    });
  });

  it("fetches member attention feed through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          item_key: "log-this-week",
          severity: "warning",
          kind: "result_prompt",
          title: "You have not logged a result this week",
          message:
            "Open the current workout and submit a score to stay on the leaderboard.",
          href: "/workout/workout-1/submit",
          entity_type: "workout",
          entity_id: "workout-1",
          created_at: "2026-03-14T07:45:00.000Z",
        },
      ],
      error: null,
    });

    const { fetchMemberAttentionFeed } = await import("./attention-feed-data");

    await expect(fetchMemberAttentionFeed("group-1")).resolves.toEqual([
      {
        key: "log-this-week",
        severity: "warning",
        severityLabel: "Warning",
        kind: "result_prompt",
        kindLabel: "Result Prompt",
        title: "You have not logged a result this week",
        message:
          "Open the current workout and submit a score to stay on the leaderboard.",
        href: "/workout/workout-1/submit",
        entityType: "workout",
        entityLabel: "Workout",
        entityId: "workout-1",
        createdAt: "2026-03-14T07:45:00.000Z",
      },
    ]);

    expect(rpcMock).toHaveBeenCalledWith("get_member_attention_feed", {
      p_group_id: "group-1",
    });
  });
});
