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

describe("admin import run data helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("lists OCR import runs with mapping counts through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          import_run_id: "import-1",
          import_mode: "manual_upload_folder",
          source_ref: "uploads/story-screenshots/2026-03-09",
          parser_version: "story-ocr-prototype@1",
          status: "pending_review",
          started_at: "2026-03-12T21:44:00.000Z",
          completed_at: null,
          created_by: null,
          updated_by: null,
          created_at: "2026-03-12T21:44:00.000Z",
          updated_at: "2026-03-12T21:44:00.000Z",
          draft_count: 6,
          pending_count: 6,
          approved_count: 0,
          rejected_count: 0,
          published_count: 0,
          mapping_count: 21,
          resolved_mapping_count: 20,
          unresolved_mapping_count: 1,
          ignored_mapping_count: 0,
          unresolved_draft_count: 1,
        },
      ],
      error: null,
    });

    const { fetchImportRuns } = await import("./import-run-data");

    await expect(fetchImportRuns("group-1")).resolves.toEqual([
      {
        id: "import-1",
        importModeLabel: "Manual Upload Folder",
        sourceLabel: "uploads/story-screenshots/2026-03-09",
        parserVersion: "story-ocr-prototype@1",
        status: "pending_review",
        statusLabel: "Pending Review",
        startedAt: "2026-03-12T21:44:00.000Z",
        completedAt: null,
        summary: "6 drafts | 1 unresolved mapping | 0 published",
        counts: {
          drafts: 6,
          pending: 6,
          approved: 0,
          rejected: 0,
          published: 0,
          mappings: 21,
          resolvedMappings: 20,
          unresolvedMappings: 1,
          ignoredMappings: 0,
          unresolvedDrafts: 1,
        },
      },
    ]);

    expect(rpcMock).toHaveBeenCalledWith("list_ocr_import_runs", {
      p_group_id: "group-1",
    });
  });

  it("fetches import run detail with mapping counts through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          import_run_id: "import-1",
          group_id: "group-1",
          import_mode: "manual_upload_folder",
          source_ref: "uploads/story-screenshots/2026-03-09",
          parser_version: "story-ocr-prototype@1",
          status: "processed",
          source_payload: { image_count: 6 },
          started_at: "2026-03-12T21:44:00.000Z",
          completed_at: "2026-03-12T21:48:00.000Z",
          created_by: null,
          updated_by: null,
          created_at: "2026-03-12T21:44:00.000Z",
          updated_at: "2026-03-12T21:48:00.000Z",
          draft_count: 6,
          pending_count: 0,
          approved_count: 6,
          rejected_count: 0,
          published_count: 6,
          mapping_count: 21,
          resolved_mapping_count: 21,
          unresolved_mapping_count: 0,
          ignored_mapping_count: 0,
          unresolved_draft_count: 0,
        },
      ],
      error: null,
    });

    const { fetchImportRunDetail } = await import("./import-run-data");

    await expect(fetchImportRunDetail("import-1")).resolves.toEqual({
      id: "import-1",
      groupId: "group-1",
      importModeLabel: "Manual Upload Folder",
      sourceLabel: "uploads/story-screenshots/2026-03-09",
      parserVersion: "story-ocr-prototype@1",
      status: "processed",
      statusLabel: "Processed",
      startedAt: "2026-03-12T21:44:00.000Z",
      completedAt: "2026-03-12T21:48:00.000Z",
      sourcePayload: { image_count: 6 },
      counts: {
        drafts: 6,
        pending: 0,
        approved: 6,
        rejected: 0,
        published: 6,
        mappings: 21,
        resolvedMappings: 21,
        unresolvedMappings: 0,
        ignoredMappings: 0,
        unresolvedDrafts: 0,
      },
    });

    expect(rpcMock).toHaveBeenCalledWith("get_ocr_import_run_detail", {
      p_import_run_id: "import-1",
    });
  });

  it("returns null when import run detail RPC returns no rows", async () => {
    rpcMock.mockResolvedValue({
      data: [],
      error: null,
    });

    const { fetchImportRunDetail } = await import("./import-run-data");

    await expect(fetchImportRunDetail("missing-run")).resolves.toBeNull();
  });
});
