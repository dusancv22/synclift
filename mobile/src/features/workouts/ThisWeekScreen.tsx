import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { ScreenShell, Pill } from "@/components/ui/ScreenShell";
import { WorkoutCard } from "@/components/ui/WorkoutCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { fonts, palette, spacing } from "@/constants/theme";
import { usePublishedWeekWorkouts } from "@/features/workouts/workout-data";

export function ThisWeekScreen() {
  const router = useRouter();
  const { error, loading, reload, workouts } = usePublishedWeekWorkouts();

  const weekRange = getWeekRangeLabel();

  return (
    <ScreenShell title="This Week" subtitle={weekRange}>
      {loading ? <LoadingState label="Loading workouts..." /> : null}

      {!loading && error ? (
        <ErrorState message={error} onRetry={() => void reload()} />
      ) : null}

      {!loading && !error && workouts.length === 0 ? (
        <EmptyState
          title="No workouts yet"
          message="This week's feed is empty. Once a workout is published, it will appear here."
        />
      ) : null}

      {!loading && !error && workouts.length > 0 ? (
        <View style={styles.feed}>
          {workouts.map((workout) => {
            const isToday = isTodayLabel(workout.dateLabel);
            return (
              <View key={workout.id} style={styles.dayGroup}>
                <View style={styles.dayHeader}>
                  <Text
                    style={[
                      styles.dayLabel,
                      isToday && styles.dayLabelToday,
                    ]}
                  >
                    {workout.dateLabel}
                  </Text>
                  {isToday ? <Pill label="Today" tone="accent" /> : null}
                </View>
                <WorkoutCard
                  title={workout.title}
                  date={workout.dateLabel}
                  typePill={workout.sourceLabel}
                  exerciseCount={parseExerciseCount(
                    workout.exerciseCountLabel,
                  )}
                  onPress={() => router.push(`/workout/${workout.id}`)}
                />
              </View>
            );
          })}
        </View>
      ) : null}
    </ScreenShell>
  );
}

function getWeekRangeLabel(): string {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = (day + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${fmt(monday)} – ${fmt(sunday)}`;
}

function isTodayLabel(dateLabel: string): boolean {
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "short",
  });
  return dateLabel.toLowerCase().startsWith(today.slice(0, 3).toLowerCase());
}

function parseExerciseCount(label: string): number {
  const match = label.match(/^(\d+)/);
  return match ? parseInt(match[1]!, 10) : 0;
}

const styles = StyleSheet.create({
  feed: {
    gap: spacing.lg,
  },
  dayGroup: {
    gap: spacing.sm,
  },
  dayHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  dayLabel: {
    fontSize: 12,
    fontFamily: fonts.bold,
    color: palette.muted,
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  dayLabelToday: {
    color: palette.accent,
  },
});
