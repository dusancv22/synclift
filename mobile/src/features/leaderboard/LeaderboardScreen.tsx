import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { ScreenShell, SectionCard } from "@/components/ui/ScreenShell";
import { SegmentControl } from "@/components/ui/SegmentControl";
import { LeaderboardRow } from "@/components/ui/LeaderboardRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { fonts, palette, spacing, radii } from "@/constants/theme";
import { useAuthSession } from "@/features/auth/AuthProvider";
import {
  useWeeklyLeaderboard,
  useMonthlyLeaderboard,
} from "@/features/leaderboard/leaderboard-data";

type LeaderboardView = "weekly" | "monthly";

const SEGMENTS: { key: LeaderboardView; label: string }[] = [
  { key: "weekly", label: "This Week" },
  { key: "monthly", label: "Monthly" },
];

export function LeaderboardScreen() {
  const [view, setView] = useState<LeaderboardView>("weekly");
  const { user } = useAuthSession();

  const weeklyQuery = useWeeklyLeaderboard();
  const monthlyQuery = useMonthlyLeaderboard();

  const activeQuery = view === "weekly" ? weeklyQuery : monthlyQuery;
  const standings = activeQuery.data ?? [];
  const myStanding = standings.find((s) => s.profileId === user?.id);
  const periodLabel = view === "weekly" ? "week" : "month";

  return (
    <ScreenShell title="Leaderboard" subtitle="Group rankings">
      <SegmentControl segments={SEGMENTS} activeKey={view} onChange={setView} />

      {/* Loading */}
      {activeQuery.isLoading ? (
        <LoadingState label="Loading rankings..." />
      ) : null}

      {/* Error */}
      {activeQuery.error && !activeQuery.isLoading ? (
        <ErrorState
          message={
            activeQuery.error instanceof Error
              ? activeQuery.error.message
              : "Failed to load leaderboard."
          }
          onRetry={() => void activeQuery.refetch()}
        />
      ) : null}

      {/* Content */}
      {!activeQuery.isLoading && !activeQuery.error ? (
        <>
          {/* Current user position hero */}
          <SectionCard title="Your Position" tone="pine">
            {myStanding ? (
              <View style={styles.heroLayout}>
                <Text style={styles.heroRankNumber}>#{myStanding.rank}</Text>
                <View style={styles.heroDetails}>
                  <Text style={styles.heroPoints}>
                    {myStanding.totalPoints} pts
                  </Text>
                  <Text style={styles.heroHint}>
                    {myStanding.workoutCount} workout
                    {myStanding.workoutCount !== 1 ? "s" : ""} logged this{" "}
                    {periodLabel}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.heroEmpty}>
                <Text style={styles.heroEmptyTitle}>Not ranked yet</Text>
                <Text style={styles.heroHint}>
                  Log a workout result to appear on the {periodLabel} leaderboard.
                </Text>
              </View>
            )}
          </SectionCard>

          {/* Standings table */}
          {standings.length > 0 ? (
            <SectionCard
              title={
                view === "weekly" ? "Weekly Standings" : "Monthly Standings"
              }
            >
              <View style={styles.table}>
                {/* Top 3 */}
                {standings.slice(0, 3).map((entry) => (
                  <LeaderboardRow
                    key={entry.profileId}
                    rank={entry.rank}
                    name={entry.displayName}
                    avatarUri={entry.avatarUrl}
                    points={entry.totalPoints}
                    subtitle={`${entry.workoutCount} workout${entry.workoutCount !== 1 ? "s" : ""}`}
                    isCurrentUser={entry.profileId === user?.id}
                  />
                ))}

                {/* Divider between top 3 and rest */}
                {standings.length > 3 ? (
                  <View style={styles.divider} />
                ) : null}

                {/* Rest of rankings */}
                {standings.slice(3).map((entry) => (
                  <LeaderboardRow
                    key={entry.profileId}
                    rank={entry.rank}
                    name={entry.displayName}
                    avatarUri={entry.avatarUrl}
                    points={entry.totalPoints}
                    subtitle={`${entry.workoutCount} workout${entry.workoutCount !== 1 ? "s" : ""}`}
                    isCurrentUser={entry.profileId === user?.id}
                  />
                ))}
              </View>
            </SectionCard>
          ) : (
            <EmptyState
              title="No rankings yet"
              message={`No results have been logged this ${periodLabel} yet. Be the first!`}
            />
          )}

          {/* Scoring explanation */}
          <View style={styles.scoringCard}>
            <Text style={styles.scoringTitle}>How points work</Text>
            <Text style={styles.scoringBody}>
              Each workout is ranked separately. Points are awarded by placement:
            </Text>
            <View style={styles.scoringGrid}>
              {[
                ["1st", "10"],
                ["2nd", "8"],
                ["3rd", "6"],
                ["4th", "5"],
                ["5th", "4"],
                ["6th", "3"],
                ["7th", "2"],
                ["8th+", "1"],
              ].map(([place, pts]) => (
                <View key={place} style={styles.scoringItem}>
                  <Text style={styles.scoringPlace}>{place}</Text>
                  <Text style={styles.scoringPts}>{pts}</Text>
                </View>
              ))}
            </View>
          </View>
        </>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  // Hero card
  heroLayout: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  heroRankNumber: {
    fontSize: 40,
    fontFamily: fonts.extrabold,
    color: palette.paper,
  },
  heroDetails: {
    flex: 1,
    gap: 2,
  },
  heroPoints: {
    fontSize: 18,
    fontFamily: fonts.bold,
    color: palette.paper,
  },
  heroHint: {
    color: palette.pineSoft,
    fontSize: 13,
    fontFamily: fonts.regular,
  },
  heroEmpty: {
    gap: 4,
  },
  heroEmptyTitle: {
    fontSize: 16,
    fontFamily: fonts.bold,
    color: palette.paper,
  },
  // Table
  table: {
    gap: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: palette.line,
    marginVertical: spacing.sm,
  },
  // Scoring footer
  scoringCard: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    padding: 16,
    gap: spacing.sm,
  },
  scoringTitle: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  scoringBody: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
    lineHeight: 18,
  },
  scoringGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  scoringItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: palette.canvas,
    borderRadius: radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  scoringPlace: {
    fontSize: 12,
    fontFamily: fonts.semibold,
    color: palette.muted,
  },
  scoringPts: {
    fontSize: 12,
    fontFamily: fonts.extrabold,
    color: palette.ink,
  },
});
