import { beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();
const maybeSingleMock = vi.fn();
const eqMock = vi.fn();
const orderMock = vi.fn();
const limitMock = vi.fn();
const selectMock = vi.fn();
const fromMock = vi.fn();

vi.mock("react-native", () => ({
  Platform: { OS: "ios" },
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    rpc: rpcMock,
    from: fromMock,
  },
}));

describe("story upload data helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    maybeSingleMock.mockReset();
    eqMock.mockReset();
    orderMock.mockReset();
    limitMock.mockReset();
    selectMock.mockReset();
    fromMock.mockReset();

    maybeSingleMock.mockResolvedValue({
      data: { story_upload_policy: "members_can_upload" },
      error: null,
    });

    limitMock.mockResolvedValue({
      data: [],
      error: null,
    });

    orderMock.mockReturnValue({
      limit: limitMock,
    });

    eqMock.mockReturnValue({
      maybeSingle: maybeSingleMock,
      order: orderMock,
    });

    selectMock.mockReturnValue({
      eq: eqMock,
    });

    fromMock.mockReturnValue({
      select: selectMock,
    });
  });

  it("fetches story upload policy from groups", async () => {
    const { fetchStoryUploadPolicy } = await import("./story-upload-data");

    const policy = await fetchStoryUploadPolicy("group-1");

    expect(fromMock).toHaveBeenCalledWith("groups");
    expect(policy).toBe("members_can_upload");
  });

  it("updates story upload policy through the RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "admins_only",
      error: null,
    });

    const { updateStoryUploadPolicy } = await import("./story-upload-data");

    const policy = await updateStoryUploadPolicy("group-1", "admins_only");

    expect(rpcMock).toHaveBeenCalledWith("set_group_story_upload_policy", {
      p_group_id: "group-1",
      p_policy: "admins_only",
    });
    expect(policy).toBe("admins_only");
  });

  it("creates a story upload batch through the RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "batch-1",
      error: null,
    });

    const { createStoryUploadBatch } = await import("./story-upload-data");

    const batchId = await createStoryUploadBatch(
      "group-1",
      "2026-03-16",
      "Upcoming week screenshots",
    );

    expect(rpcMock).toHaveBeenCalledWith("create_story_upload_batch", {
      p_group_id: "group-1",
      p_target_week_start: "2026-03-16",
      p_notes: "Upcoming week screenshots",
    });
    expect(batchId).toBe("batch-1");
  });

  it("finalizes a story upload batch through the RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "batch-1",
      error: null,
    });

    const { finalizeStoryUploadBatch } = await import("./story-upload-data");

    await finalizeStoryUploadBatch("batch-1", [
      {
        storagePath: "user-1/batch-1/ponedeljak.jpg",
        originalName: "ponedeljak.jpg",
        mimeType: "image/jpeg",
        byteSize: 1024,
        dayHint: "Ponedeljak",
        sortOrder: 1,
      },
    ]);

    expect(rpcMock).toHaveBeenCalledWith("finalize_story_upload_batch", {
      p_batch_id: "batch-1",
      p_files: [
        {
          storage_path: "user-1/batch-1/ponedeljak.jpg",
          original_name: "ponedeljak.jpg",
          mime_type: "image/jpeg",
          byte_size: 1024,
          day_hint: "Ponedeljak",
          sort_order: 1,
        },
      ],
    });
  });
});
