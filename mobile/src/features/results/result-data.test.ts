import { beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();
const maybeSingleMock = vi.fn();
const eqMock = vi.fn();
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

vi.mock("@/features/auth/AuthProvider", () => ({
  useAuthSession: () => ({
    user: { id: "profile-1" },
  }),
}));

describe("result detail data helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    maybeSingleMock.mockReset();
    eqMock.mockReset();
    selectMock.mockReset();
    fromMock.mockReset();

    eqMock.mockReturnValue({
      eq: eqMock,
      maybeSingle: maybeSingleMock,
    });

    selectMock.mockReturnValue({
      eq: eqMock,
    });

    fromMock.mockReturnValue({
      select: selectMock,
    });
  });

  it("submits a result through the hardened RPC", async () => {
    rpcMock.mockResolvedValue({
      data: {
        id: "result-1",
        workout_id: "workout-1",
        score_type: "rounds_reps",
        score_display: "5+12",
        primary_value: 5,
        secondary_value: 12,
        notes: "Felt strong",
        submitted_at: "2026-03-10T18:15:00.000Z",
        updated_at: "2026-03-10T18:16:00.000Z",
        profile_id: "profile-1",
      },
      error: null,
    });

    const { __testables } = await import("./result-data");

    const result = await __testables.submitResult("profile-1", {
      workoutId: "workout-1",
      scoreType: "rounds_reps",
      scoreDisplay: "5+12",
      primaryValue: 5,
      secondaryValue: 12,
      notes: "Felt strong",
    });

    expect(rpcMock).toHaveBeenCalledWith("upsert_current_user_result", {
      p_workout_id: "workout-1",
      p_score_type: "rounds_reps",
      p_score_display: "5+12",
      p_primary_value: 5,
      p_secondary_value: 12,
      p_notes: "Felt strong",
    });
    expect(result).toEqual({
      id: "result-1",
      workoutId: "workout-1",
      scoreType: "rounds_reps",
      scoreDisplay: "5+12",
      primaryValue: 5,
      secondaryValue: 12,
      notes: "Felt strong",
      submittedAt: "2026-03-10T18:15:00.000Z",
    });
  });

  it("surfaces RPC errors during result submission", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: new Error("Only published workouts can accept results."),
    });

    const { __testables } = await import("./result-data");

    await expect(
      __testables.submitResult("profile-1", {
        workoutId: "workout-1",
        scoreType: "time",
        scoreDisplay: "12:34",
        primaryValue: 754,
        secondaryValue: null,
        notes: null,
      }),
    ).rejects.toThrow("Only published workouts can accept results.");
  });

  it("formats a result detail row from Supabase data", async () => {
    maybeSingleMock.mockResolvedValue({
      data: {
        id: "result-1",
        workout_id: "workout-1",
        score_type: "rounds_reps",
        score_display: "5+12",
        primary_value: 5,
        secondary_value: 12,
        notes: "Felt strong",
        submitted_at: "2026-03-10T18:15:00.000Z",
        workout: {
          title: "Utorak",
          workout_date: "2026-03-10",
        },
      },
      error: null,
    });

    const { __testables } = await import("./result-data");

    const result = await __testables.fetchResultDetail(
      "profile-1",
      "result-1",
    );

    expect(fromMock).toHaveBeenCalledWith("result_entries");
    expect(result).toEqual({
      id: "result-1",
      workoutId: "workout-1",
      workoutTitle: "Utorak",
      workoutDate: "Tue 10 Mar",
      scoreType: "rounds_reps",
      scoreDisplay: "5+12",
      primaryValue: 5,
      secondaryValue: 12,
      notes: "Felt strong",
      submittedAt: "2026-03-10T18:15:00.000Z",
    });
  }, 10000);

  it("returns null when the result is not found", async () => {
    maybeSingleMock.mockResolvedValue({
      data: null,
      error: null,
    });

    const { __testables } = await import("./result-data");

    await expect(
      __testables.fetchResultDetail("profile-1", "missing-result"),
    ).resolves.toBeNull();
  }, 10000);
});
