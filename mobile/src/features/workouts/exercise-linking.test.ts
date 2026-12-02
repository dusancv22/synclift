import {
  findExerciseMatches,
  normalizeWorkoutText,
  type ExerciseCatalogEntry,
} from "@/features/workouts/exercise-linking";

describe("exercise linking helpers", () => {
  it("normalizes workout text like the backend matcher", () => {
    expect(normalizeWorkoutText("Rx+ 60/42,5 kg | 500/400m Row")).toBe(
      "rx 60 42 5 kg 500 400m row",
    );
  });

  it("finds exercise matches in workout text in source order", () => {
    const exercises: ExerciseCatalogEntry[] = [
      { canonicalName: "Running", aliases: ["Team Run", "400m Run"] },
      { canonicalName: "Abmat Sit Ups", aliases: ["Synchro Abmat Sit Ups"] },
      { canonicalName: "Thrusters", aliases: ["Barbell Thrusters"] },
      { canonicalName: "Echo Bike", aliases: ["Cal Echo Bike"] },
    ];

    expect(
      findExerciseMatches(
        "Partner WOD | 3 Rounds for time: | 800m Team Run | 50 Synchro Abmat Sit Ups | 24 Thrusters 50/35 kg | TC 30",
        exercises,
      ).map((entry) => entry.canonicalName),
    ).toEqual(["Running", "Abmat Sit Ups", "Thrusters"]);
  });

  it("prefers longer aliases when two candidates share a start position", () => {
    const exercises: ExerciseCatalogEntry[] = [
      { canonicalName: "Bench Press", aliases: ["Barbell Bench Press"] },
      { canonicalName: "Close-Grip Bench Press", aliases: [] },
    ];

    const matches = findExerciseMatches(
      "On The 3:00 x 4 Sets: | 4 Close-Grip Bench Press + 8 Bench Press",
      exercises,
    );

    expect(matches[0]).toMatchObject({
      canonicalName: "Close-Grip Bench Press",
    });
    expect(matches[1]).toMatchObject({
      canonicalName: "Bench Press",
    });
  });
});
