import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";

import { ScreenShell, SectionCard, Pill } from "@/components/ui/ScreenShell";
import { StatRow } from "@/components/ui/StatRow";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { EntityActivitySection } from "@/components/ui/EntityActivitySection";
import { fonts, palette, radii, spacing } from "@/constants/theme";
import {
  fetchAdminWorkoutDetail,
  setWorkoutStatus,
  type AdminWorkoutDetail,
  type AdminWorkoutLinkedExercise,
} from "@/features/workouts/admin-workout-data";

/* ─── Helpers ─── */

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function statusPillTone(
  status: AdminWorkoutDetail["status"],
): "pine" | "soft" | "muted" {
  switch (status) {
    case "published":
      return "pine";
    case "draft":
      return "soft";
    case "archived":
      return "muted";
    default:
      return "muted";
  }
}

function sourcePillTone(
  source: AdminWorkoutDetail["sourceType"],
): "accent" | "pine" | "sky" {
  switch (source) {
    case "ocr":
      return "accent";
    case "manual":
      return "pine";
    case "imported":
      return "sky";
    default:
      return "accent";
  }
}

/* ─── Screen ─── */

export function AdminWorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [workout, setWorkout] = useState<AdminWorkoutDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async (cancelled = false) => {
    setLoading(true);
    setError(null);

    try {
      const detail = await fetchAdminWorkoutDetail(id);
      if (!cancelled) {
        setWorkout(detail);
      }
    } catch (err) {
      if (!cancelled) {
        setError(
          err instanceof Error ? err.message : "Failed to load workout.",
        );
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;

    void load(cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void load();
      return undefined;
    }, [load]),
  );

  function reload() {
    void load();
  }

  function handleStatusChange(newStatus: "published" | "draft" | "archived") {
    if (!workout) return;
    const labels: Record<string, string> = {
      published: "Publish",
      draft: "Revert to Draft",
      archived: "Archive",
    };
    Alert.alert(
      labels[newStatus],
      `${labels[newStatus]} "${workout.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: labels[newStatus],
          style: newStatus === "archived" ? "destructive" : "default",
          onPress: async () => {
            setActionLoading(true);
            try {
              await setWorkoutStatus(workout.id, newStatus);
              Alert.alert("Done", `Workout is now ${newStatus}.`);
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

  /* Loading */
  if (loading) {
    return <LoadingState label="Loading workout detail..." />;
  }

  /* Error */
  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => {
          void load();
        }}
      />
    );
  }

  /* Not found */
  if (!workout) {
    return (
      <ErrorState
        message="Workout not found."
        onRetry={() => router.back()}
      />
    );
  }

  const sortedExercises = [...workout.linkedExercises].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );

  const latestResultLabel = workout.latestResultAt
    ? formatDate(workout.latestResultAt)
    : "\u2014";

  const showProvenance = workout.sourceDraftId || workout.importRunId;

  return (
    <ScreenShell
      title={workout.title}
      subtitle={formatDate(workout.workoutDate)}
    >
      {/* Status + Source pills */}
      <View style={styles.pillRow}>
        <Pill label={workout.statusLabel} tone={statusPillTone(workout.status)} />
        <Pill
          label={workout.sourceTypeLabel}
          tone={sourcePillTone(workout.sourceType)}
        />
      </View>

      {/* Stat row */}
      <StatRow
        items={[
          { label: "Exercises", value: workout.linkedExerciseCount },
          { label: "Results", value: workout.linkedResultCount },
          { label: "Latest Result", value: latestResultLabel },
        ]}
      />

      {/* Description */}
      <SectionCard title="Description">
        <Text style={styles.body}>{workout.description}</Text>
      </SectionCard>

      {/* Raw Text (conditional) */}
      {workout.rawText ? (
        <SectionCard title="OCR Raw Text">
          <Text style={styles.rawTextBlock}>{workout.rawText}</Text>
        </SectionCard>
      ) : null}

      {/* Source / Provenance (conditional) */}
      {showProvenance ? (
        <SectionCard title="Source">
          <View style={styles.metaList}>
            <MetaRow label="Source Type" value={workout.sourceTypeLabel} />

            {workout.sourceDraftId ? (
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Draft ID</Text>
                <Pressable
                  onPress={() =>
                    router.push(
                      `/admin/review-ocr/${workout.sourceDraftId}` as any,
                    )
                  }
                >
                  <Text style={styles.metaLink}>{workout.sourceDraftId}</Text>
                </Pressable>
              </View>
            ) : null}

            {workout.importRunId ? (
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Import Run</Text>
                <Pressable
                  onPress={() =>
                    router.push(
                      `/admin/imports/${workout.importRunId}` as any,
                    )
                  }
                >
                  <Text style={styles.metaLink}>{workout.importRunId}</Text>
                </Pressable>
              </View>
            ) : null}

            <MetaRow
              label="Published"
              value={
                workout.publishedAt
                  ? formatDate(workout.publishedAt)
                  : "Not yet"
              }
            />
          </View>
        </SectionCard>
      ) : null}

      {/* Admin Actions */}
      <SectionCard title="Admin Actions">
        <View style={styles.actionList}>
          <Button
            label="Edit Workout"
            variant="outline"
            onPress={() =>
              router.push(`/admin/workouts/${workout.id}/edit` as any)
            }
          />
          {workout.status === "draft" ? (
            <Button
              label="Publish"
              variant="secondary"
              loading={actionLoading}
              onPress={() => handleStatusChange("published")}
            />
          ) : null}
          {workout.status === "published" ? (
            <View style={styles.actionRow}>
              <View style={styles.actionBtn}>
                <Button
                  label="Revert to Draft"
                  variant="outline"
                  loading={actionLoading}
                  onPress={() => handleStatusChange("draft")}
                />
              </View>
              <View style={styles.actionBtn}>
                <Button
                  label="Archive"
                  variant="danger"
                  loading={actionLoading}
                  onPress={() => handleStatusChange("archived")}
                />
              </View>
            </View>
          ) : null}
          {workout.status === "archived" ? (
            <Button
              label="Revert to Draft"
              variant="outline"
              loading={actionLoading}
              onPress={() => handleStatusChange("draft")}
            />
          ) : null}
        </View>
      </SectionCard>

      {/* Linked Exercises */}
      <View style={styles.linkedHeader}>
        <Text style={styles.sectionHeader}>LINKED EXERCISES</Text>
        <Pressable
          onPress={() =>
            router.push(`/admin/workouts/${workout.id}/exercises` as any)
          }
        >
          <Text style={styles.manageLink}>Manage</Text>
        </Pressable>
      </View>

      {sortedExercises.length === 0 ? (
        <Text style={styles.emptyText}>No linked exercises</Text>
      ) : (
        <View style={styles.exerciseList}>
          {sortedExercises.map((exercise) => (
            <ExerciseCard
              key={exercise.exerciseId}
              exercise={exercise}
              onPress={() =>
                router.push(
                  `/admin/exercises/${exercise.exerciseId}` as any,
                )
              }
            />
          ))}
        </View>
      )}

      {/* Recent Activity */}
      <EntityActivitySection entityType="workout" entityId={workout.id} />
    </ScreenShell>
  );
}

/* ─── Sub-components ─── */

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaItem}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

function ExerciseCard({
  exercise,
  onPress,
}: {
  exercise: AdminWorkoutLinkedExercise;
  onPress: () => void;
}) {
  const exerciseStatusTone =
    exercise.status === "published" ? "pine" : "soft";
  const exerciseStatusLabel =
    exercise.status === "published" ? "Published" : "Draft";

  return (
    <Pressable style={styles.exerciseCard} onPress={onPress}>
      <View style={styles.exerciseHeader}>
        <Text style={styles.exerciseName}>{exercise.canonicalName}</Text>
        <Pill label={exerciseStatusLabel} tone={exerciseStatusTone} />
      </View>

      {exercise.aliases.length > 0 ? (
        <Text style={styles.exerciseAliases}>
          {exercise.aliases.join(", ")}
        </Text>
      ) : null}

      {exercise.notes ? (
        <Text style={styles.exerciseNotes}>{exercise.notes}</Text>
      ) : null}
    </Pressable>
  );
}

/* ─── Styles ─── */

const styles = StyleSheet.create({
  pillRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  body: {
    color: palette.ink,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: fonts.regular,
  },
  rawTextBlock: {
    fontFamily: "monospace",
    fontSize: 13,
    lineHeight: 20,
    color: palette.muted,
    backgroundColor: palette.canvas,
    padding: spacing.md,
    borderRadius: radii.sm,
    overflow: "hidden",
  },
  linkedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  sectionHeader: {
    fontSize: 11,
    fontFamily: fonts.bold,
    letterSpacing: 2,
    color: palette.muted,
  },
  manageLink: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: palette.accent,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  exerciseList: {
    gap: spacing.md,
  },
  exerciseCard: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    padding: 16,
    gap: spacing.xs,
  },
  exerciseHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  exerciseName: {
    fontSize: 15,
    fontFamily: fonts.bold,
    color: palette.ink,
    flexShrink: 1,
  },
  exerciseAliases: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
    lineHeight: 18,
  },
  exerciseNotes: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
    lineHeight: 18,
  },
  metaList: {
    gap: spacing.sm,
  },
  metaItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
  },
  metaLabel: {
    fontSize: 13,
    fontFamily: fonts.medium,
    color: palette.muted,
  },
  metaValue: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.ink,
  },
  metaLink: {
    fontSize: 13,
    fontFamily: fonts.medium,
    color: palette.accent,
  },
  actionList: {
    gap: spacing.sm,
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  actionBtn: {
    flex: 1,
  },
});
