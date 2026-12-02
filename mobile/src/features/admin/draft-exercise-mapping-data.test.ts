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

describe("draft exercise mapping data helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("lists draft exercise mappings through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          mapping_id: "mapping-1",
          draft_id: "draft-1",
          import_run_id: "import-1",
          group_id: "group-1",
          exercise_id: "exercise-1",
          canonical_name: "Running",
          aliases: ["Run", "Team Run"],
          exercise_status: "published",
          tutorial_url: null,
          description: null,
          segment_type: "for_time",
          segment_heading: "3 Rounds for time:",
          segment_index: 1,
          line_index: 0,
          source_text: "800m Team Run",
          normalized_text: "800m team run",
          matched_text: "Team Run",
          mapping_status: "resolved",
          match_method: "catalog_match",
          match_score: 1,
          created_at: "2026-03-14T10:00:00.000Z",
          updated_at: "2026-03-14T10:00:00.000Z",
        },
      ],
      error: null,
    });

    const { fetchDraftExerciseMappings } = await import(
      "./draft-exercise-mapping-data"
    );

    await expect(fetchDraftExerciseMappings("draft-1")).resolves.toEqual([
      {
        id: "mapping-1",
        draftId: "draft-1",
        importRunId: "import-1",
        groupId: "group-1",
        segmentType: "for_time",
        segmentHeading: "3 Rounds for time:",
        segmentIndex: 1,
        lineIndex: 0,
        sourceText: "800m Team Run",
        normalizedText: "800m team run",
        mappingStatus: "resolved",
        mappingStatusLabel: "Resolved",
        matchMethod: "catalog_match",
        matchMethodLabel: "Catalog Match",
        matchScore: 1,
        matchedText: "Team Run",
        exerciseId: "exercise-1",
        exerciseName: "Running",
        exerciseAliases: ["Run", "Team Run"],
        tutorialUrl: null,
        description: null,
        isResolved: true,
        isIgnored: false,
      },
    ]);

    expect(rpcMock).toHaveBeenCalledWith("list_draft_exercise_mappings", {
      p_draft_id: "draft-1",
    });
  });

  it("refreshes mappings through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: 3,
      error: null,
    });

    const { refreshDraftExerciseMappings } = await import(
      "./draft-exercise-mapping-data"
    );

    await expect(refreshDraftExerciseMappings("draft-1")).resolves.toBe(3);

    expect(rpcMock).toHaveBeenCalledWith("refresh_draft_exercise_mappings", {
      p_draft_id: "draft-1",
    });
  });

  it("updates draft exercise mappings through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "mapping-1",
      error: null,
    });

    const { updateDraftExerciseMapping } = await import(
      "./draft-exercise-mapping-data"
    );

    await expect(
      updateDraftExerciseMapping("mapping-1", {
        status: "resolved",
        exerciseId: "exercise-1",
      }),
    ).resolves.toBe("mapping-1");

    expect(rpcMock).toHaveBeenCalledWith("update_draft_exercise_mapping", {
      p_mapping_id: "mapping-1",
      p_mapping_status: "resolved",
      p_exercise_id: "exercise-1",
    });
  });
});
