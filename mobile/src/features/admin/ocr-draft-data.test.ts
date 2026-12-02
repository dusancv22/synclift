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

describe("OCR draft RPC helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("calls the review_workout_draft RPC with the requested status", async () => {
    rpcMock.mockResolvedValue({
      data: "draft-123",
      error: null,
    });

    const { updateDraftReviewStatus } = await import("./ocr-draft-data");

    await expect(
      updateDraftReviewStatus("draft-123", "approved"),
    ).resolves.toBe("draft-123");

    expect(rpcMock).toHaveBeenCalledWith("review_workout_draft", {
      p_draft_id: "draft-123",
      p_review_status: "approved",
      p_review_notes: null,
    });
  });

  it("passes review notes through the review_workout_draft RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "draft-123",
      error: null,
    });

    const { updateDraftReviewStatus } = await import("./ocr-draft-data");

    await expect(
      updateDraftReviewStatus("draft-123", "rejected", "Needs exercise mapping"),
    ).resolves.toBe("draft-123");

    expect(rpcMock).toHaveBeenCalledWith("review_workout_draft", {
      p_draft_id: "draft-123",
      p_review_status: "rejected",
      p_review_notes: "Needs exercise mapping",
    });
  });

  it("calls the publish_workout_draft RPC with the draft id", async () => {
    rpcMock.mockResolvedValue({
      data: "workout-123",
      error: null,
    });

    const { publishDraftToWorkout } = await import("./ocr-draft-data");

    await expect(publishDraftToWorkout("draft-123")).resolves.toBe(
      "workout-123",
    );

    expect(rpcMock).toHaveBeenCalledWith("publish_workout_draft", {
      p_draft_id: "draft-123",
    });
  });

  it("throws when the RPC returns an error", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: new Error("publish failed"),
    });

    const { publishDraftToWorkout } = await import("./ocr-draft-data");

    await expect(publishDraftToWorkout("draft-123")).rejects.toThrow(
      "publish failed",
    );
  });
});
