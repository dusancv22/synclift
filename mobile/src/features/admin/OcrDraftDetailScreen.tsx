import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { ScreenShell, SectionCard } from "@/components/ui/ScreenShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StickyFooter } from "@/components/ui/StickyFooter";
import { fonts, palette, radii, spacing, typography } from "@/constants/theme";
import {
  publishDraftToWorkout,
  useOcrDraftDetail,
  updateDraftReviewStatus,
} from "@/features/admin/ocr-draft-data";

export function OcrDraftDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { draft, error, loading, reload } = useOcrDraftDetail(id);
  const [reviewing, setReviewing] = useState(false);
  const [publishing, setPublishing] = useState(false);

  async function handleReview(status: "approved" | "rejected") {
    if (!draft) return;
    setReviewing(true);
    try {
      await updateDraftReviewStatus(draft.id, status);
      Alert.alert(
        status === "approved" ? "Approved" : "Rejected",
        `Draft "${draft.title}" has been ${status}.`,
        [{ text: "OK", onPress: () => router.back() }],
      );
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to update draft.");
    } finally {
      setReviewing(false);
    }
  }

  async function handlePublish() {
    if (!draft) return;
    setPublishing(true);
    try {
      const workoutId = await publishDraftToWorkout(draft.id);
      Alert.alert("Published", `Draft "${draft.title}" is now a live workout.`, [
        {
          text: "Open Workout",
          onPress: () => router.replace(`/admin/workouts/${workoutId}` as any),
        },
      ]);
    } catch (err) {
      Alert.alert(
        "Publish failed",
        err instanceof Error ? err.message : "Failed to publish workout draft.",
      );
    } finally {
      setPublishing(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading draft..." />;
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => void reload()}
      />
    );
  }

  if (!draft) {
    return (
      <ErrorState
        message="Draft not found."
        onRetry={() => router.back()}
      />
    );
  }

  const statusValue = draft.reviewStatusValue as
    | "pending_review"
    | "approved"
    | "rejected"
    | "draft"
    | "published"
    | "archived";

  return (
    <ScreenShell
      title={draft.title}
      subtitle={draft.dayLabel}
      stickyFooter={
        statusValue === "pending_review" || statusValue === "approved" ? (
          <StickyFooter>
            <View style={styles.footerButtons}>
              {statusValue === "pending_review" ? (
                <>
                  <View style={styles.footerBtn}>
                    <Button
                      label="Approve"
                      variant="secondary"
                      loading={reviewing}
                      onPress={() => void handleReview("approved")}
                    />
                  </View>
                  <View style={styles.footerBtn}>
                    <Button
                      label="Reject"
                      variant="danger"
                      loading={reviewing}
                      onPress={() => void handleReview("rejected")}
                    />
                  </View>
                </>
              ) : null}
              {statusValue === "approved" ? (
                <View style={styles.footerBtn}>
                  <Button
                    label={
                      draft.publishedWorkoutId
                        ? "Open Published Workout"
                        : "Publish Workout"
                    }
                    loading={publishing}
                    onPress={() =>
                      draft.publishedWorkoutId
                        ? router.push(`/admin/workouts/${draft.publishedWorkoutId}` as any)
                        : void handlePublish()
                    }
                  />
                </View>
              ) : null}
            </View>
          </StickyFooter>
        ) : undefined
      }
    >
      {/* Status & metadata */}
      <SectionCard title="Status">
        <View style={styles.metaRow}>
          <StatusBadge status={statusValue} />
          <Text style={styles.metaText}>{draft.importModeLabel}</Text>
        </View>
        <Text style={styles.metaText}>
          Imported {draft.importedAtLabel} from {draft.sourceLabel}
        </Text>
        {draft.reviewNotes ? (
          <Text style={styles.noteText}>Notes: {draft.reviewNotes}</Text>
        ) : null}
      </SectionCard>

      {/* Scoring hints */}
      {(draft.timeCap || draft.rxPlus || draft.scoreHint) ? (
        <SectionCard title="Scoring hints">
          {draft.timeCap ? (
            <Text style={styles.body}>Time cap: {draft.timeCap}</Text>
          ) : null}
          {draft.rxPlus ? (
            <Text style={styles.body}>Rx+: {draft.rxPlus}</Text>
          ) : null}
          {draft.scoreHint ? (
            <Text style={styles.body}>Score type: {draft.scoreHint}</Text>
          ) : null}
        </SectionCard>
      ) : null}

      {/* Parsed segments */}
      {draft.segments.length > 0 ? (
        <SectionCard title={`Parsed segments (${draft.segments.length})`}>
          {draft.segments.map((seg, idx) => (
            <View key={idx} style={styles.segmentBlock}>
              <Text style={styles.segmentLabel}>Segment {idx + 1}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
              >
                <Text style={styles.codeBlock}>
                  {JSON.stringify(seg, null, 2)}
                </Text>
              </ScrollView>
            </View>
          ))}
        </SectionCard>
      ) : null}

      {/* Template alignment */}
      {draft.templateAlignment.length > 0 ? (
        <SectionCard title="Template alignment">
          {draft.templateAlignment.map((entry, idx) => (
            <ScrollView
              key={idx}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              <Text style={styles.codeBlock}>
                {JSON.stringify(entry, null, 2)}
              </Text>
            </ScrollView>
          ))}
        </SectionCard>
      ) : null}

      {/* OCR lines */}
      {draft.ocrLines.length > 0 ? (
        <SectionCard title={`OCR lines (${draft.ocrLines.length})`}>
          {draft.ocrLines.map((line, idx) => (
            <Text key={idx} style={styles.ocrLine}>
              {typeof line === "string" ? line : JSON.stringify(line)}
            </Text>
          ))}
        </SectionCard>
      ) : null}

      {/* Exercise Mappings link */}
      <Button
        label="View Exercise Mappings"
        variant="outline"
        onPress={() => router.push(`/admin/mappings/${draft.id}` as any)}
      />

      {/* Raw text */}
      {draft.rawText ? (
        <SectionCard title="Raw OCR text">
          <Text style={styles.rawText}>{draft.rawText}</Text>
        </SectionCard>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  metaText: {
    ...typography.caption,
    color: palette.muted,
  },
  noteText: {
    ...typography.caption,
    color: palette.pine,
    fontFamily: fonts.semibold,
  },
  body: {
    ...typography.body,
    color: palette.ink,
  },
  segmentBlock: {
    gap: spacing.xs,
  },
  segmentLabel: {
    ...typography.captionBold,
    color: palette.ink,
  },
  codeBlock: {
    fontSize: 12,
    fontFamily: "monospace",
    color: palette.ink,
    backgroundColor: palette.canvas,
    padding: spacing.sm,
    borderRadius: radii.sm,
    lineHeight: 18,
  },
  ocrLine: {
    ...typography.caption,
    color: palette.ink,
    lineHeight: 20,
  },
  rawText: {
    ...typography.caption,
    color: palette.muted,
    lineHeight: 20,
  },
  footerButtons: {
    flexDirection: "row",
    gap: spacing.md,
  },
  footerBtn: {
    flex: 1,
  },
});
