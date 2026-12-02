import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { ScreenShell, SectionCard, Pill } from "@/components/ui/ScreenShell";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { fonts, palette, radii, spacing } from "@/constants/theme";
import { useResultDetail } from "@/features/results/result-data";

const scoreTypeLabels: Record<string, string> = {
  time: "Time",
  rounds_reps: "Rounds+Reps",
  weight: "Weight",
  reps: "Reps",
  distance: "Distance",
  points: "Points",
  other: "Other",
};

const scoreTypeTones: Record<string, "sky" | "pine" | "gold" | "soft" | "muted"> = {
  time: "sky",
  rounds_reps: "pine",
  weight: "gold",
  reps: "soft",
  distance: "soft",
  points: "soft",
  other: "muted",
};

export function ResultDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const resultId = Array.isArray(id) ? id[0] : id;
  const { data: result, isLoading, error } = useResultDetail(resultId);

  if (isLoading) {
    return (
      <ScreenShell title="Result" subtitle="Loading...">
        <LoadingState label="Loading result..." />
      </ScreenShell>
    );
  }

  if (error) {
    return (
      <ScreenShell title="Result" subtitle="Something went wrong">
        <ErrorState
          message={
            error instanceof Error ? error.message : "Failed to load result."
          }
        />
      </ScreenShell>
    );
  }

  if (!result) {
    return (
      <ScreenShell title="Result" subtitle="Not found">
        <ErrorState
          message="This result could not be found."
          onRetry={() => router.back()}
        />
      </ScreenShell>
    );
  }

  const submittedDate = new Date(result.submittedAt).toLocaleDateString(
    "en-US",
    {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    },
  );

  return (
    <ScreenShell
      title="Result"
      subtitle={result.workoutTitle}
      stickyFooter={
        <View style={styles.footerButtons}>
          <View style={styles.footerBtn}>
            <Button
              label="View Workout"
              onPress={() =>
                router.push(`/workout/${result.workoutId}` as any)
              }
              variant="outline"
            />
          </View>
          <View style={styles.footerBtn}>
            <Button
              label="Edit Result"
              onPress={() =>
                router.push(
                  `/workout/${result.workoutId}/submit` as any,
                )
              }
            />
          </View>
        </View>
      }
    >
      {/* Score hero */}
      <SectionCard title="Your Score" tone="pine">
        <Text style={styles.scoreValue}>{result.scoreDisplay}</Text>
        <View style={styles.scoreMetaRow}>
          <Pill
            label={scoreTypeLabels[result.scoreType] ?? result.scoreType}
            tone={scoreTypeTones[result.scoreType] ?? "muted"}
          />
          <Text style={styles.scoreDate}>{result.workoutDate}</Text>
        </View>
      </SectionCard>

      {/* Notes */}
      {result.notes ? (
        <SectionCard title="Notes">
          <Text style={styles.notesText}>{result.notes}</Text>
        </SectionCard>
      ) : (
        <SectionCard title="Notes">
          <Text style={styles.notesEmpty}>
            No notes recorded for this result.
          </Text>
        </SectionCard>
      )}

      {/* Metadata */}
      <View style={styles.metaCard}>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Workout</Text>
          <Text style={styles.metaValue}>{result.workoutTitle}</Text>
        </View>
        <View style={styles.metaDivider} />
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Workout date</Text>
          <Text style={styles.metaValue}>{result.workoutDate}</Text>
        </View>
        <View style={styles.metaDivider} />
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Submitted</Text>
          <Text style={styles.metaValue}>{submittedDate}</Text>
        </View>
        <View style={styles.metaDivider} />
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Score type</Text>
          <Text style={styles.metaValue}>
            {scoreTypeLabels[result.scoreType] ?? result.scoreType}
          </Text>
        </View>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  // Score hero
  scoreValue: {
    fontSize: 36,
    fontFamily: fonts.extrabold,
    color: palette.paper,
  },
  scoreMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  scoreDate: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.pineSoft,
  },
  // Notes
  notesText: {
    fontSize: 15,
    fontFamily: fonts.regular,
    color: palette.ink,
    lineHeight: 22,
  },
  notesEmpty: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: palette.muted,
    fontStyle: "italic",
  },
  // Metadata
  metaCard: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    padding: 16,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
  },
  metaDivider: {
    height: 1,
    backgroundColor: palette.line,
  },
  metaLabel: {
    fontSize: 13,
    fontFamily: fonts.medium,
    color: palette.muted,
  },
  metaValue: {
    fontSize: 14,
    fontFamily: fonts.semibold,
    color: palette.ink,
  },
  // Footer
  footerButtons: {
    flexDirection: "row",
    gap: spacing.md,
  },
  footerBtn: {
    flex: 1,
  },
});
