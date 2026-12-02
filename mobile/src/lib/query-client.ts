import { QueryClient } from "@tanstack/react-query";

export const queryKeys = {
  workouts: {
    all: ["workouts"] as const,
    publishedWeek: () => ["workouts", "published-week"] as const,
    adminList: () => ["workouts", "admin-list"] as const,
    detail: (workoutId: string) => ["workouts", "detail", workoutId] as const,
  },
  results: {
    all: ["results"] as const,
    history: () => ["results", "history"] as const,
    byWorkout: (workoutId: string) => ["results", "workout", workoutId] as const,
    detail: (resultId: string) => ["results", "detail", resultId] as const,
  },
  leaderboard: {
    all: ["leaderboard"] as const,
    overview: () => ["leaderboard", "overview"] as const,
    activeGroup: (userId: string) => ["leaderboard", "active-group", userId] as const,
    weekly: (groupId: string, from: string, to: string) =>
      ["leaderboard", "weekly", groupId, from, to] as const,
    monthly: (groupId: string, from: string, to: string) =>
      ["leaderboard", "monthly", groupId, from, to] as const,
    workout: (workoutId: string) => ["leaderboard", "workout", workoutId] as const,
  },
  ocrDrafts: {
    all: ["ocr-drafts"] as const,
    adminQueue: () => ["ocr-drafts", "admin-queue"] as const,
    detail: (draftId: string) => ["ocr-drafts", "detail", draftId] as const,
  },
  profile: {
    current: () => ["profile", "current"] as const,
    stats: (groupId?: string | null) => ["profile", "stats", groupId ?? "__auto__"] as const,
    memberStats: (groupId: string, profileId: string) =>
      ["profile", "member-stats", groupId, profileId] as const,
  },
  attention: {
    admin: (groupId: string) => ["attention", "admin", groupId] as const,
    member: (groupId?: string | null) => ["attention", "member", groupId ?? "__auto__"] as const,
  },
} as const;

export function createAppQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        refetchOnWindowFocus: false,
        staleTime: 30_000,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

export const queryClient = createAppQueryClient();
