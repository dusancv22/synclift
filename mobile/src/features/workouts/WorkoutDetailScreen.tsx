import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Pill, ScreenShell, SectionCard } from "@/components/ui/ScreenShell";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { fonts, palette, spacing, radii } from "@/constants/theme";
import { useWorkoutDetail } from "@/features/workouts/workout-data";
import { useMyResultForWorkout } from "@/features/results/result-data";

export function WorkoutDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const workoutId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { error, loading, reload, workout } = useWorkoutDetail(workoutId);
  const myResult = useMyResultForWorkout(workoutId);

  if (loading) {
    return (
      <ScreenShell title="Workout" subtitle="Loading details...">
        <LoadingState label="Pulling workout data..." />
      </ScreenShell>
    );
  }

  if (error) {
    return (
      <ScreenShell title="Workout" subtitle="Something went wrong">
        <ErrorState message={error} onRetry={() => void reload()} />
      </ScreenShell>
    );
  }

  if (!workout) {
    return (
      <ScreenShell title="Not Found" subtitle="This workout doesn't exist">
        <ErrorState message="The requested workout was not found." />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell
      title={workout.title}
      subtitle={`${workout.dateLabel} · ${workout.sourceLabel}`}
      stickyFooter={
        <Button
          label={myResult.data ? "Update Result" : "Log Result"}
          onPress={() => router.push(`/workout/${workout.id}/submit`)}
        />
      }
    >
      {/* Metadata pills */}
      <View style={styles.pillRow}>
        <Pill
          label={workout.status === "published" ? "Published" : "Draft"}
          tone={workout.status === "published" ? "pine" : "muted"}
        />
        {myResult.data ? <Pill label="Logged" tone="pine" /> : null}
      </View>

      {/* Existing result summary */}
      {myResult.data ? (
        <SectionCard title="Your Result" tone="pine">
          <Text style={styles.resultScore}>{myResult.data.scoreDisplay}</Text>
          {myResult.data.notes ? (
            <Text style={styles.resultNotes}>{myResult.data.notes}</Text>
          ) : null}
        </SectionCard>
      ) : null}

      {/* Workout brief */}
      <SectionCard title="Workout Brief">
        <Text style={styles.body}>{workout.description}</Text>
      </SectionCard>

      {/* Linked exercises */}
      <SectionCard title="Exercises">
        {workout.exercises.length > 0 ? (
          workout.exercises.map((exercise) => (
            <Link asChild href={`/exercise/${exercise.id}`} key={exercise.id}>
              <Pressable style={styles.exerciseItem}>
                <Text style={styles.exerciseName}>{exercise.name}</Text>
                <Text style={styles.exerciseHint} numberOfLines={2}>
                  {exercise.notes ??
                    (exercise.tutorialUrl
                      ? "Tutorial available"
                      : "Technique cues available")}
                </Text>
              </Pressable>
            </Link>
          ))
        ) : (
          <Text style={styles.bodyMuted}>
            No exercises linked to this workout yet.
          </Text>
        )}
      </SectionCard>

      {/* Raw source text (OCR imports) */}
      {workout.rawText ? (
        <SectionCard title="Source Text">
          <Text style={styles.bodyMuted}>{workout.rawText}</Text>
        </SectionCard>
      ) : null}
    </ScreenShell>
  );
}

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
  bodyMuted: {
    color: palette.muted,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: fonts.regular,
  },
  exerciseItem: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.paper,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 4,
  },
  exerciseName: {
    color: palette.ink,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  exerciseHint: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 20,
    fontFamily: fonts.regular,
  },
  resultScore: {
    color: palette.paper,
    fontSize: 20,
    fontFamily: fonts.bold,
  },
  resultNotes: {
    color: palette.pineSoft,
    fontSize: 13,
    lineHeight: 20,
    fontFamily: fonts.regular,
  },
});
