import { beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();
const orderMock = vi.fn();
const selectMock = vi.fn(() => ({
  order: orderMock,
}));
const fromMock = vi.fn(() => ({
  select: selectMock,
}));

vi.mock("react-native", () => ({
  Platform: { OS: "ios" },
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    rpc: rpcMock,
    from: fromMock,
  },
}));

describe("admin exercise data helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    orderMock.mockReset();
    selectMock.mockClear();
    fromMock.mockClear();
  });

  it("lists admin exercises with UI-friendly labels", async () => {
    orderMock.mockResolvedValue({
      data: [
        {
          id: "exercise-1",
          canonical_name: "Thrusters",
          aliases: ["Barbell Thrusters"],
          description: "Front squat to press",
          tutorial_url: "https://youtube.test/thrusters",
          status: "published",
        },
        {
          id: "exercise-2",
          canonical_name: "Muscle Ups",
          aliases: [],
          description: null,
          tutorial_url: null,
          status: "draft",
        },
      ],
      error: null,
    });

    const { fetchAdminExercises } = await import("./admin-exercise-data");

    await expect(fetchAdminExercises()).resolves.toEqual([
      {
        id: "exercise-1",
        name: "Thrusters",
        aliases: ["Barbell Thrusters"],
        description: "Front squat to press",
        tutorialUrl: "https://youtube.test/thrusters",
        status: "published",
        statusLabel: "Published",
      },
      {
        id: "exercise-2",
        name: "Muscle Ups",
        aliases: [],
        description: "Technique cues are still being added.",
        tutorialUrl: null,
        status: "draft",
        statusLabel: "Draft",
      },
    ]);

    expect(fromMock).toHaveBeenCalledWith("exercises");
    expect(selectMock).toHaveBeenCalledWith(
      "id, canonical_name, aliases, description, tutorial_url, status",
    );
    expect(orderMock).toHaveBeenCalledWith("canonical_name", {
      ascending: true,
    });
  });

  it("creates an exercise through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "exercise-123",
      error: null,
    });

    const { createExercise } = await import("./admin-exercise-data");

    await expect(
      createExercise({
        canonicalName: "  Power Cleans  ",
        aliases: ["P. Clean", " Power Clean ", "p. clean", "  "],
        description: "  Fast turnover from the floor. ",
        tutorialUrl: " https://youtube.test/power-clean ",
        status: "draft",
      }),
    ).resolves.toBe("exercise-123");

    expect(rpcMock).toHaveBeenCalledWith("create_exercise", {
      p_canonical_name: "Power Cleans",
      p_aliases: ["P. Clean", "Power Clean"],
      p_description: "Fast turnover from the floor.",
      p_tutorial_url: "https://youtube.test/power-clean",
      p_status: "draft",
    });
  });

  it("updates an exercise through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "exercise-123",
      error: null,
    });

    const { updateExercise } = await import("./admin-exercise-data");

    await expect(
      updateExercise({
        exerciseId: "exercise-123",
        canonicalName: "  Power Clean  ",
        aliases: [" P. Clean ", "power clean", "P. Clean"],
        description: " Updated cue ",
        tutorialUrl: "   ",
      }),
    ).resolves.toBe("exercise-123");

    expect(rpcMock).toHaveBeenCalledWith("update_exercise", {
      p_exercise_id: "exercise-123",
      p_canonical_name: "Power Clean",
      p_aliases: ["P. Clean"],
      p_description: "Updated cue",
      p_tutorial_url: null,
    });
  });

  it("changes exercise status through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "exercise-123",
      error: null,
    });

    const { setExerciseStatus } = await import("./admin-exercise-data");

    await expect(
      setExerciseStatus("exercise-123", "published"),
    ).resolves.toBe("exercise-123");

    expect(rpcMock).toHaveBeenCalledWith("set_exercise_status", {
      p_exercise_id: "exercise-123",
      p_status: "published",
    });
  });

  it("fetches admin exercise detail through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          exercise_id: "exercise-1",
          canonical_name: "Thrusters",
          aliases: ["Barbell Thrusters"],
          description: null,
          tutorial_url: "https://youtube.test/thrusters",
          status: "published",
          created_at: "2026-03-01T10:00:00.000Z",
          updated_at: "2026-03-12T10:00:00.000Z",
          linked_workout_count: 4,
          published_workout_count: 3,
          draft_mapping_count: 5,
          unresolved_mapping_count: 1,
          recent_workouts: [
            {
              workout_id: "workout-1",
              title: "Ponedeljak",
              workout_date: "2026-03-09",
              status: "published",
              source_type: "ocr",
            },
          ],
        },
      ],
      error: null,
    });

    const { fetchAdminExerciseDetail } = await import("./admin-exercise-data");

    await expect(fetchAdminExerciseDetail("exercise-1")).resolves.toEqual({
      id: "exercise-1",
      name: "Thrusters",
      aliases: ["Barbell Thrusters"],
      description: "Technique cues are still being added.",
      tutorialUrl: "https://youtube.test/thrusters",
      status: "published",
      statusLabel: "Published",
      createdAt: "2026-03-01T10:00:00.000Z",
      updatedAt: "2026-03-12T10:00:00.000Z",
      linkedWorkoutCount: 4,
      publishedWorkoutCount: 3,
      draftMappingCount: 5,
      unresolvedMappingCount: 1,
      recentWorkouts: [
        {
          workoutId: "workout-1",
          title: "Ponedeljak",
          workoutDate: "2026-03-09",
          status: "published",
          sourceType: "ocr",
        },
      ],
    });

    expect(rpcMock).toHaveBeenCalledWith("get_admin_exercise_detail", {
      p_exercise_id: "exercise-1",
    });
  });
});
