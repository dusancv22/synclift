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

describe("admin workout RPC helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("creates a manual workout through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "workout-123",
      error: null,
    });

    const { createManualWorkout } = await import("./admin-workout-data");

    await expect(
      createManualWorkout({
        groupId: "group-1",
        workoutDate: "2026-03-16",
        title: "  Monday Strength  ",
        description: "  Back squat + metcon  ",
        rawText: "  Back Squat | 5x5  ",
        status: "draft",
      }),
    ).resolves.toBe("workout-123");

    expect(rpcMock).toHaveBeenCalledWith("create_manual_workout", {
      p_group_id: "group-1",
      p_workout_date: "2026-03-16",
      p_title: "Monday Strength",
      p_description: "Back squat + metcon",
      p_raw_text: "Back Squat | 5x5",
      p_status: "draft",
    });
  });

  it("updates a manual workout through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "workout-123",
      error: null,
    });

    const { updateManualWorkout } = await import("./admin-workout-data");

    await expect(
      updateManualWorkout({
        workoutId: "workout-123",
        workoutDate: "2026-03-17",
        title: "  Updated Workout ",
        description: "  Updated description  ",
        rawText: "  Thrusters | Run ",
      }),
    ).resolves.toBe("workout-123");

    expect(rpcMock).toHaveBeenCalledWith("update_manual_workout", {
      p_workout_id: "workout-123",
      p_workout_date: "2026-03-17",
      p_title: "Updated Workout",
      p_description: "Updated description",
      p_raw_text: "Thrusters | Run",
    });
  });

  it("changes workout status through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "workout-123",
      error: null,
    });

    const { setWorkoutStatus } = await import("./admin-workout-data");

    await expect(
      setWorkoutStatus("workout-123", "published"),
    ).resolves.toBe("workout-123");

    expect(rpcMock).toHaveBeenCalledWith("set_workout_status", {
      p_workout_id: "workout-123",
      p_status: "published",
    });
  });

  it("fetches admin workout detail through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          workout_id: "workout-123",
          group_id: "group-1",
          title: "Monday Partner WOD",
          description: null,
          raw_text: "Run | Thrusters | Burpees",
          workout_date: "2026-03-16",
          status: "published",
          source_type: "ocr",
          published_at: "2026-03-12T21:44:00.000Z",
          created_at: "2026-03-12T21:40:00.000Z",
          updated_at: "2026-03-12T21:44:00.000Z",
          linked_exercise_count: 2,
          linked_result_count: 5,
          latest_result_at: "2026-03-13T18:15:00.000Z",
          source_draft_id: "draft-1",
          import_run_id: "import-1",
          linked_exercises: [
            {
              exercise_id: "exercise-1",
              canonical_name: "Thrusters",
              aliases: ["Barbell Thrusters"],
              exercise_status: "published",
              tutorial_url: "https://youtube.test/thrusters",
              notes: "50/35 kg",
              sort_order: 1,
            },
          ],
        },
      ],
      error: null,
    });

    const { fetchAdminWorkoutDetail } = await import("./admin-workout-data");

    await expect(fetchAdminWorkoutDetail("workout-123")).resolves.toEqual({
      id: "workout-123",
      groupId: "group-1",
      title: "Monday Partner WOD",
      description: "Description still being added.",
      rawText: "Run | Thrusters | Burpees",
      workoutDate: "2026-03-16",
      status: "published",
      statusLabel: "Published",
      sourceType: "ocr",
      sourceTypeLabel: "Ocr",
      publishedAt: "2026-03-12T21:44:00.000Z",
      createdAt: "2026-03-12T21:40:00.000Z",
      updatedAt: "2026-03-12T21:44:00.000Z",
      linkedExerciseCount: 2,
      linkedResultCount: 5,
      latestResultAt: "2026-03-13T18:15:00.000Z",
      sourceDraftId: "draft-1",
      importRunId: "import-1",
      linkedExercises: [
        {
          exerciseId: "exercise-1",
          canonicalName: "Thrusters",
          aliases: ["Barbell Thrusters"],
          status: "published",
          tutorialUrl: "https://youtube.test/thrusters",
          notes: "50/35 kg",
          sortOrder: 1,
        },
      ],
    });

    expect(rpcMock).toHaveBeenCalledWith("get_admin_workout_detail", {
      p_workout_id: "workout-123",
    });
  });

  it("replaces workout exercises through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: 2,
      error: null,
    });

    const { replaceWorkoutExercises } = await import("./admin-workout-data");

    await expect(
      replaceWorkoutExercises("workout-123", [
        {
          exerciseId: "exercise-1",
          notes: " 50/35 kg ",
        },
        {
          exerciseId: "exercise-2",
          notes: "   ",
        },
      ]),
    ).resolves.toBe(2);

    expect(rpcMock).toHaveBeenCalledWith("replace_workout_exercises", {
      p_workout_id: "workout-123",
      p_links: [
        {
          exercise_id: "exercise-1",
          notes: "50/35 kg",
        },
        {
          exercise_id: "exercise-2",
          notes: null,
        },
      ],
    });
  });
});
