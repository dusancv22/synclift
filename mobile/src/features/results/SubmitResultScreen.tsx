import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ScreenShell, Pill, SectionCard } from "@/components/ui/ScreenShell";
import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/TextInput";
import { SegmentControl } from "@/components/ui/SegmentControl";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { fonts, palette, spacing, radii } from "@/constants/theme";
import { useWorkoutDetail } from "@/features/workouts/workout-data";
import {
  useSubmitResult,
  useMyResultForWorkout,
} from "@/features/results/result-data";
import type { Database } from "@/types/db";

type ScoreType = Database["public"]["Enums"]["score_type"];

const SCORE_TYPE_SEGMENTS: { key: ScoreType; label: string }[] = [
  { key: "time", label: "Time" },
  { key: "rounds_reps", label: "Rounds+Reps" },
  { key: "weight", label: "Weight" },
];

const SCORE_TYPE_HINTS: Record<string, string> = {
  time: "Enter your total completion time",
  rounds_reps: "Total rounds completed + extra reps",
  weight: "Your heaviest successful lift in kg",
};

export function SubmitResultScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const workoutId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { error, loading, workout } = useWorkoutDetail(workoutId);
  const existingResult = useMyResultForWorkout(workoutId);
  const submitMutation = useSubmitResult();

  const [scoreType, setScoreType] = useState<ScoreType>("time");
  const [minutes, setMinutes] = useState("");
  const [seconds, setSeconds] = useState("");
  const [rounds, setRounds] = useState("");
  const [reps, setReps] = useState("");
  const [weight, setWeight] = useState("");
  const [freeScore, setFreeScore] = useState("");
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [prefilled, setPrefilled] = useState(false);

  // Pre-fill form from existing result (edit mode)
  useEffect(() => {
    if (prefilled || !existingResult.data) return;
    const r = existingResult.data;
    setScoreType(r.scoreType);
    if (r.scoreType === "time" && r.primaryValue != null) {
      setMinutes(String(Math.floor(r.primaryValue / 60)));
      setSeconds(String(r.primaryValue % 60));
    } else if (r.scoreType === "rounds_reps") {
      if (r.primaryValue != null) setRounds(String(r.primaryValue));
      if (r.secondaryValue != null) setReps(String(r.secondaryValue));
    } else if (r.scoreType === "weight" && r.primaryValue != null) {
      setWeight(String(r.primaryValue));
    } else {
      setFreeScore(r.scoreDisplay);
    }
    if (r.notes) {
      setNotes(r.notes);
      setShowNotes(true);
    }
    setPrefilled(true);
  }, [existingResult.data, prefilled]);

  if (loading) {
    return (
      <ScreenShell title="Log Result" subtitle="Loading workout...">
        <LoadingState />
      </ScreenShell>
    );
  }

  if (error || !workout) {
    return (
      <ScreenShell title="Log Result" subtitle="Something went wrong">
        <ErrorState message={error ?? "Workout not found."} />
      </ScreenShell>
    );
  }

  function getScoreDisplay(): string {
    switch (scoreType) {
      case "time": {
        const m = minutes.padStart(2, "0");
        const s = seconds.padStart(2, "0");
        return `${m}:${s}`;
      }
      case "rounds_reps":
        return `${rounds || "0"}+${reps || "0"}`;
      case "weight":
        return `${weight} kg`;
      default:
        return freeScore;
    }
  }

  function getPrimaryValue(): number | null {
    switch (scoreType) {
      case "time":
        return (
          parseInt(minutes || "0", 10) * 60 + parseInt(seconds || "0", 10)
        );
      case "rounds_reps":
        return parseInt(rounds || "0", 10);
      case "weight":
        return parseFloat(weight || "0");
      default: {
        const n = parseFloat(freeScore);
        return isNaN(n) ? null : n;
      }
    }
  }

  function getSecondaryValue(): number | null {
    if (scoreType === "rounds_reps") {
      return parseInt(reps || "0", 10);
    }
    return null;
  }

  function isValid(): boolean {
    switch (scoreType) {
      case "time":
        return (
          parseInt(minutes || "0", 10) > 0 ||
          parseInt(seconds || "0", 10) > 0
        );
      case "rounds_reps":
        return (
          parseInt(rounds || "0", 10) > 0 || parseInt(reps || "0", 10) > 0
        );
      case "weight":
        return parseFloat(weight || "0") > 0;
      default:
        return freeScore.trim().length > 0;
    }
  }

  function handleSave() {
    if (!workout) return;
    submitMutation.mutate(
      {
        workoutId: workout.id,
        scoreType,
        scoreDisplay: getScoreDisplay(),
        primaryValue: getPrimaryValue(),
        secondaryValue: getSecondaryValue(),
        notes: notes.trim() || null,
      },
      {
        onSuccess: () => router.back(),
      },
    );
  }

  const valid = isValid();

  return (
    <ScreenShell
      title={existingResult.data ? "Edit Result" : "Log Result"}
      subtitle={workout.title}
      keyboardAware
      stickyFooter={
        <View style={styles.footerContent}>
          {/* Live score preview */}
          {valid ? (
            <View style={styles.preview}>
              <Text style={styles.previewLabel}>Your score</Text>
              <Text style={styles.previewValue}>{getScoreDisplay()}</Text>
            </View>
          ) : null}
          <Button
            label={existingResult.data ? "Update Result" : "Save Result"}
            onPress={handleSave}
            loading={submitMutation.isPending}
            disabled={!valid}
          />
        </View>
      }
    >
      {/* Workout context */}
      <View style={styles.context}>
        <Text style={styles.contextDate}>{workout.dateLabel}</Text>
        <Pill
          label={workout.status === "published" ? "Published" : "Draft"}
          tone={workout.status === "published" ? "pine" : "muted"}
        />
      </View>

      {/* Score type selector */}
      <View style={styles.modeSection}>
        <SegmentControl
          segments={SCORE_TYPE_SEGMENTS}
          activeKey={scoreType}
          onChange={setScoreType}
        />
        <Text style={styles.modeHint}>
          {SCORE_TYPE_HINTS[scoreType] ?? "Enter your result"}
        </Text>
      </View>

      {/* Score inputs — adapt to type */}
      <SectionCard title="Your Score">
        {scoreType === "time" ? (
          <View style={styles.timeRow}>
            <View style={styles.timeField}>
              <TextInput
                label="Minutes"
                placeholder="00"
                value={minutes}
                onChangeText={(t) => setMinutes(t.replace(/[^0-9]/g, ""))}
                keyboardType="number-pad"
                maxLength={3}
              />
            </View>
            <View style={styles.separatorWrap}>
              <Text style={styles.separator}>:</Text>
            </View>
            <View style={styles.timeField}>
              <TextInput
                label="Seconds"
                placeholder="00"
                value={seconds}
                onChangeText={(t) => setSeconds(t.replace(/[^0-9]/g, ""))}
                keyboardType="number-pad"
                maxLength={2}
              />
            </View>
          </View>
        ) : null}

        {scoreType === "rounds_reps" ? (
          <View style={styles.timeRow}>
            <View style={styles.timeField}>
              <TextInput
                label="Rounds"
                placeholder="0"
                value={rounds}
                onChangeText={(t) => setRounds(t.replace(/[^0-9]/g, ""))}
                keyboardType="number-pad"
                maxLength={3}
              />
            </View>
            <View style={styles.separatorWrap}>
              <Text style={styles.separator}>+</Text>
            </View>
            <View style={styles.timeField}>
              <TextInput
                label="Reps"
                placeholder="0"
                value={reps}
                onChangeText={(t) => setReps(t.replace(/[^0-9]/g, ""))}
                keyboardType="number-pad"
                maxLength={3}
              />
            </View>
          </View>
        ) : null}

        {scoreType === "weight" ? (
          <TextInput
            label="Weight (kg)"
            placeholder="0.0"
            value={weight}
            onChangeText={(t) => setWeight(t.replace(/[^0-9.]/g, ""))}
            keyboardType="decimal-pad"
            hint="Enter your top load in kilograms"
          />
        ) : null}

        {scoreType !== "time" &&
        scoreType !== "rounds_reps" &&
        scoreType !== "weight" ? (
          <TextInput
            label="Score"
            placeholder="Enter your result"
            value={freeScore}
            onChangeText={setFreeScore}
          />
        ) : null}
      </SectionCard>

      {/* Notes */}
      {!showNotes ? (
        <Pressable
          onPress={() => setShowNotes(true)}
          style={styles.addNotesRow}
        >
          <Text style={styles.addNotesText}>+ Add a note</Text>
          <Text style={styles.addNotesHint}>optional</Text>
        </Pressable>
      ) : (
        <SectionCard title="Notes">
          <TextInput
            label="Notes"
            placeholder="Scaling, technique, how it felt..."
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
        </SectionCard>
      )}

      {submitMutation.error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>
            {submitMutation.error instanceof Error
              ? submitMutation.error.message
              : "Failed to save result."}
          </Text>
        </View>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  context: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  contextDate: {
    fontSize: 15,
    color: palette.muted,
    fontFamily: fonts.regular,
  },
  modeSection: {
    gap: spacing.sm,
  },
  modeHint: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
    textAlign: "center",
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
  },
  timeField: {
    flex: 1,
  },
  separatorWrap: {
    paddingBottom: 16,
    justifyContent: "flex-end",
  },
  separator: {
    fontSize: 24,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  addNotesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  addNotesText: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: palette.accent,
  },
  addNotesHint: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  footerContent: {
    gap: spacing.md,
  },
  preview: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  previewLabel: {
    fontSize: 13,
    fontFamily: fonts.medium,
    color: palette.muted,
  },
  previewValue: {
    fontSize: 18,
    fontFamily: fonts.extrabold,
    color: palette.accent,
  },
  errorCard: {
    backgroundColor: palette.dangerSoft,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  errorText: {
    color: palette.danger,
    fontSize: 13,
    fontFamily: fonts.bold,
    textAlign: "center",
  },
});
