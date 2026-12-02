import { useCallback, useEffect, useState } from "react";
import { Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";

import { ScreenShell, SectionCard, Pill } from "@/components/ui/ScreenShell";
import { StatRow } from "@/components/ui/StatRow";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { EntityActivitySection } from "@/components/ui/EntityActivitySection";
import { palette, fonts, spacing, radii, typography } from "@/constants/theme";
import {
  fetchAdminExerciseDetail,
  setExerciseStatus,
  type AdminExerciseDetail,
  type AdminExerciseRecentWorkout,
} from "@/features/exercises/admin-exercise-data";

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function statusPillTone(status: string): "pine" | "muted" {
  return status === "published" ? "pine" : "muted";
}

export function AdminExerciseDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const exerciseId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [exercise, setExercise] = useState<AdminExerciseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminExerciseDetail(exerciseId);
      setExercise(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load exercise.");
    } finally {
      setLoading(false);
    }
  }, [exerciseId]);

  useEffect(() => {
    let cancelled = false;

    async function loadForEffect() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchAdminExerciseDetail(exerciseId);
        if (!cancelled) {
          setExercise(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load exercise.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadForEffect();
    return () => {
      cancelled = true;
    };
  }, [exerciseId]);

  useFocusEffect(
    useCallback(() => {
      void load();
      return undefined;
    }, [load]),
  );

  function reload() {
    void load();
  }

  function handleStatusChange(newStatus: "published" | "draft") {
    if (!exercise) return;
    const label = newStatus === "published" ? "Publish" : "Revert to Draft";
    Alert.alert(
      label,
      `${label} "${exercise.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: label,
          onPress: async () => {
            setActionLoading(true);
            try {
              await setExerciseStatus(exercise.id, newStatus);
              Alert.alert("Done", `Exercise is now ${newStatus}.`);
              reload();
            } catch (err) {
              Alert.alert("Failed", err instanceof Error ? err.message : "Could not update status.");
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  }

  if (loading) {
    return (
      <ScreenShell title="Exercise" subtitle="Loading details...">
        <LoadingState label="Loading exercise detail..." />
      </ScreenShell>
    );
  }

  if (error) {
    return (
      <ScreenShell title="Exercise" subtitle="Something went wrong">
        <ErrorState message={error} onRetry={reload} />
      </ScreenShell>
    );
  }

  if (!exercise) {
    return (
      <ScreenShell title="Not Found" subtitle="Exercise detail">
        <ErrorState message="The requested exercise was not found." />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell title={exercise.name} subtitle="Exercise detail">
      {/* Status row */}
      <View style={styles.statusRow}>
        <Pill
          label={exercise.statusLabel}
          tone={statusPillTone(exercise.status)}
        />
      </View>

      {/* Description */}
      <SectionCard title="Description">
        <Text style={styles.body}>{exercise.description}</Text>
      </SectionCard>

      {/* Aliases */}
      {exercise.aliases.length > 0 ? (
        <View style={styles.aliasSection}>
          <Text style={styles.sectionEyebrow}>ALIASES</Text>
          <View style={styles.aliasWrap}>
            {exercise.aliases.map((alias) => (
              <View key={alias} style={styles.aliasPill}>
                <Text style={styles.aliasPillText}>{alias}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* Tutorial link */}
      {exercise.tutorialUrl ? (
        <Pressable
          style={styles.tutorialCard}
          onPress={() => void Linking.openURL(exercise.tutorialUrl!)}
        >
          <Text style={styles.tutorialLabel}>Tutorial</Text>
          <Text style={styles.tutorialUrl} numberOfLines={1}>
            {exercise.tutorialUrl}
          </Text>
        </Pressable>
      ) : null}

      {/* Stat row */}
      <StatRow
        items={[
          { label: "Workouts", value: exercise.linkedWorkoutCount },
          { label: "Published", value: exercise.publishedWorkoutCount },
          { label: "Mappings", value: exercise.draftMappingCount },
          { label: "Unresolved", value: exercise.unresolvedMappingCount },
        ]}
      />

      {/* Attention banner for unresolved mappings */}
      {exercise.unresolvedMappingCount > 0 ? (
        <SectionCard title="Attention" tone="gold">
          <Text style={styles.attentionText}>
            {exercise.unresolvedMappingCount} unresolved mapping
            {exercise.unresolvedMappingCount === 1 ? "" : "s"} need
            {exercise.unresolvedMappingCount === 1 ? "s" : ""} review.
          </Text>
        </SectionCard>
      ) : null}

      {/* Recent Workouts */}
      <View style={styles.recentSection}>
        <Text style={styles.sectionEyebrow}>RECENT WORKOUTS</Text>
        {exercise.recentWorkouts.length === 0 ? (
          <Text style={styles.bodyMuted}>No workout usage yet.</Text>
        ) : (
          <View style={styles.recentList}>
            {exercise.recentWorkouts.map((workout) => (
              <RecentWorkoutCard
                key={workout.workoutId}
                workout={workout}
                onPress={() =>
                  router.push(`/admin/workouts/${workout.workoutId}` as any)
                }
              />
            ))}
          </View>
        )}
      </View>

      {/* Admin Actions */}
      <SectionCard title="Admin Actions">
        <View style={styles.actionList}>
          <Button
            label="Edit Exercise"
            variant="outline"
            onPress={() =>
              router.push(`/admin/exercises/${exercise.id}/edit` as any)
            }
          />
          {exercise.status === "draft" ? (
            <Button
              label="Publish"
              variant="secondary"
              loading={actionLoading}
              onPress={() => handleStatusChange("published")}
            />
          ) : null}
          {exercise.status === "published" ? (
            <Button
              label="Revert to Draft"
              variant="outline"
              loading={actionLoading}
              onPress={() => handleStatusChange("draft")}
            />
          ) : null}
        </View>
      </SectionCard>

      {/* Recent Activity */}
      <EntityActivitySection entityType="exercise" entityId={exercise.id} />

      {/* Metadata */}
      <SectionCard title="Info">
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Created</Text>
          <Text style={styles.metaValue}>{formatDate(exercise.createdAt)}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Updated</Text>
          <Text style={styles.metaValue}>{formatDate(exercise.updatedAt)}</Text>
        </View>
      </SectionCard>
    </ScreenShell>
  );
}

/* ─── Recent Workout Card ─── */

function RecentWorkoutCard({
  workout,
  onPress,
}: {
  workout: AdminExerciseRecentWorkout;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.workoutCard} onPress={onPress}>
      <View style={styles.workoutCardTop}>
        <Text style={styles.workoutTitle} numberOfLines={1}>
          {workout.title}
        </Text>
        <Text style={styles.workoutDate}>{formatDate(workout.workoutDate)}</Text>
      </View>
      <Pill
        label={workout.status}
        tone={statusPillTone(workout.status)}
      />
    </Pressable>
  );
}

/* ─── Styles ─── */

const styles = StyleSheet.create({
  statusRow: {
    flexDirection: "row",
  },
  body: {
    ...typography.body,
    color: palette.ink,
  },
  bodyMuted: {
    ...typography.body,
    color: palette.muted,
  },
  sectionEyebrow: {
    ...typography.eyebrow,
    color: palette.muted,
  },
  aliasSection: {
    gap: spacing.sm,
  },
  aliasWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  aliasPill: {
    backgroundColor: palette.accentSoft,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  aliasPillText: {
    fontSize: 12,
    fontFamily: fonts.bold,
    color: palette.accent,
  },
  tutorialCard: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  tutorialLabel: {
    ...typography.captionBold,
    color: palette.ink,
  },
  tutorialUrl: {
    ...typography.caption,
    color: palette.accent,
  },
  attentionText: {
    ...typography.body,
    color: palette.gold,
    fontFamily: fonts.medium,
  },
  recentSection: {
    gap: spacing.sm,
  },
  recentList: {
    gap: spacing.sm,
  },
  workoutCard: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  workoutCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  workoutTitle: {
    ...typography.cardTitle,
    color: palette.ink,
    flex: 1,
  },
  workoutDate: {
    ...typography.caption,
    color: palette.muted,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metaLabel: {
    ...typography.caption,
    color: palette.muted,
  },
  metaValue: {
    ...typography.captionBold,
    color: palette.ink,
  },
  actionList: {
    gap: spacing.sm,
  },
});
