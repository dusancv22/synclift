export type WorkoutStatus = "draft" | "published";

export type WorkoutSummary = {
  id: string;
  title: string;
  dateLabel: string;
  scoreHint: string;
  intensity: "engine" | "strength" | "gymnastics";
  status: WorkoutStatus;
  description: string;
  exerciseIds: string[];
};

export type Exercise = {
  id: string;
  name: string;
  aliases: string[];
  description: string;
  tutorialLabel: string;
};

export type LeaderboardEntry = {
  rank: number;
  athlete: string;
  points: number;
  movement: string;
};

export type OcrDraft = {
  id: string;
  sourceLabel: string;
  extractedAt: string;
  status: "ready" | "needs-review" | "blocked";
  unknownExercises: number;
};
