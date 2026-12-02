import type { Exercise, LeaderboardEntry, OcrDraft, WorkoutSummary } from "@/types/domain";

export const workouts: WorkoutSummary[] = [
  {
    id: "mon-hero",
    title: "Monday Engine Builder",
    dateLabel: "Mon 17 Mar",
    scoreHint: "12:34 finish time",
    intensity: "engine",
    status: "published",
    description:
      "3 rounds for time: 400m run, 21 kettlebell swings, 12 burpee box step-overs. Pace the first round and close hard.",
    exerciseIds: ["run", "kettlebell-swing", "burpee-box-step-over"]
  },
  {
    id: "wed-strength",
    title: "Wednesday Barbell Ladder",
    dateLabel: "Wed 19 Mar",
    scoreHint: "Top clean complex",
    intensity: "strength",
    status: "published",
    description:
      "Build through 6 sets of a clean pull + hang clean + front squat. Record top successful load and any technical notes.",
    exerciseIds: ["clean-pull", "hang-clean", "front-squat"]
  },
  {
    id: "sat-team",
    title: "Saturday Team Piece",
    dateLabel: "Sat 22 Mar",
    scoreHint: "Rounds + reps",
    intensity: "gymnastics",
    status: "draft",
    description:
      "Partner workout draft from OCR import. Alternating rounds of synchronized wall walks, rowing calories, and devil press.",
    exerciseIds: ["wall-walk", "row", "devil-press"]
  }
];

export const exercises: Exercise[] = [
  {
    id: "run",
    name: "Run",
    aliases: ["400m run", "jog"],
    description: "Hold a repeatable pace and relax the shoulders early so the final interval still has a kick.",
    tutorialLabel: "Running mechanics notes"
  },
  {
    id: "kettlebell-swing",
    name: "Kettlebell Swing",
    aliases: ["kb swing"],
    description: "Drive from the hips, keep the bell close, and let the shoulders guide rather than lift.",
    tutorialLabel: "Hip hinge and timing"
  },
  {
    id: "burpee-box-step-over",
    name: "Burpee Box Step-Over",
    aliases: ["bbso"],
    description: "Stay smooth through the floor phase and protect the heart rate by stepping with intent.",
    tutorialLabel: "Cadence and footwork"
  },
  {
    id: "clean-pull",
    name: "Clean Pull",
    aliases: ["pull from floor"],
    description: "Push through the floor patiently, keep the bar close, and finish with vertical extension.",
    tutorialLabel: "Bar path and leg drive"
  },
  {
    id: "hang-clean",
    name: "Hang Clean",
    aliases: ["power clean from hang"],
    description: "Stay over the bar in the dip and snap the elbows quickly on the catch.",
    tutorialLabel: "Turnover timing"
  },
  {
    id: "front-squat",
    name: "Front Squat",
    aliases: ["fs"],
    description: "Elbows tall, ribs down, and drive up through the middle of the foot.",
    tutorialLabel: "Rack position checklist"
  },
  {
    id: "wall-walk",
    name: "Wall Walk",
    aliases: ["ww"],
    description: "Keep the core braced and take short, precise hand steps to stay in control.",
    tutorialLabel: "Body line and hand placement"
  },
  {
    id: "row",
    name: "Row",
    aliases: ["erg"],
    description: "Open with the legs, finish with the hips, and recover calmly to keep watts stable.",
    tutorialLabel: "Stroke sequence primer"
  },
  {
    id: "devil-press",
    name: "Devil Press",
    aliases: ["db devil press"],
    description: "Use a wide base, snap the hips, and breathe on every rep before the dumbbells leave the floor.",
    tutorialLabel: "Cycle efficiency"
  }
];

export const leaderboard: LeaderboardEntry[] = [
  { rank: 1, athlete: "Maya O.", points: 26, movement: "Strong engine week" },
  { rank: 2, athlete: "Ruben A.", points: 24, movement: "Clean complex PR" },
  { rank: 3, athlete: "Nora E.", points: 21, movement: "Consistent finishes" },
  { rank: 4, athlete: "Theo L.", points: 18, movement: "Big Saturday push" }
];

export const ocrDrafts: OcrDraft[] = [
  {
    id: "ocr-17",
    sourceLabel: "Sunday story batch",
    extractedAt: "Sun 16 Mar, 23:08",
    status: "ready",
    unknownExercises: 0
  },
  {
    id: "ocr-18",
    sourceLabel: "Manual retry batch",
    extractedAt: "Mon 17 Mar, 06:03",
    status: "needs-review",
    unknownExercises: 2
  }
];

export const resultHighlights = [
  "You finished Monday in 12:34, 41s faster than the prior benchmark.",
  "Your top clean complex reached 82.5 kg with a smoother rack catch.",
  "You logged 3 workouts this week and kept a 100% submission streak."
];

export const profileSnapshot = {
  name: "Alex Rivera",
  group: "SyncLift Crew",
  role: "Admin",
  email: "alex@example.com"
};

export function getWorkoutById(id: string | string[] | undefined) {
  const workoutId = Array.isArray(id) ? id[0] : id;
  return workouts.find((workout) => workout.id === workoutId);
}

export function getExerciseById(id: string | string[] | undefined) {
  const exerciseId = Array.isArray(id) ? id[0] : id;
  return exercises.find((exercise) => exercise.id === exerciseId);
}
