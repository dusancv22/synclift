import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { ScreenShell, SectionCard, Pill } from "@/components/ui/ScreenShell";
import { WorkoutCard } from "@/components/ui/WorkoutCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { palette, spacing } from "@/constants/theme";
import { useAdminWorkouts } from "@/features/workouts/workout-data";

export function AdminWorkoutsScreen() {
  const router = useRouter();
  const { error, loading, reload, workouts } = useAdminWorkouts();

  const publishedCount = useMemo(
    () => workouts.filter((w) => w.status === "published").length,
    [workouts],
  );
  const draftCount = useMemo(
    () => workouts.filter((w) => w.status === "draft").length,
    [workouts],
  );

  if (loading) {
    return <LoadingState label="Loading admin workout queue..." />;
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => void reload()}
      />
    );
  }

  return (
    <ScreenShell title="Admin Workouts" subtitle="Manage all group workouts">
      {/* Stats hero */}
      <SectionCard title="Publishing overview" tone="pine">
        <View style={styles.statsRow}>
          <Pill label={`${publishedCount} published`} tone="pine" />
          <Pill label={`${draftCount} draft`} tone="soft" />
        </View>
      </SectionCard>

      {/* Create button */}
      <Button
        label="Create Workout"
        variant="secondary"
        onPress={() => router.push("/admin/workouts/new" as any)}
      />

      {/* Workout list */}
      {workouts.length === 0 ? (
        <EmptyState
          title="No workouts yet"
          message="Create or import a workout and it will appear here."
        />
      ) : (
        <View style={styles.list}>
          {workouts.map((workout) => (
            <View key={workout.id} style={styles.cardWrapper}>
              <WorkoutCard
                title={workout.title}
                date={workout.dateLabel}
                typePill={workout.sourceLabel}
                onPress={() =>
                  router.push(`/admin/workouts/${workout.id}` as any)
                }
              />
              <View style={styles.badgeOverlay}>
                <StatusBadge status={workout.status} />
              </View>
            </View>
          ))}
        </View>
      )}

      {/* OCR queue link */}
      <View style={styles.ocrLink}>
        <Button
          label="Open OCR Review Queue"
          variant="secondary"
          onPress={() => router.push("/admin/review-ocr" as any)}
        />
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  list: {
    gap: spacing.md,
  },
  cardWrapper: {
    position: "relative",
  },
  badgeOverlay: {
    position: "absolute",
    top: spacing.md,
    right: spacing.md,
  },
  ocrLink: {
    paddingTop: spacing.sm,
  },
});
