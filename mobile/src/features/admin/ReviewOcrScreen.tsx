import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { ScreenShell, SectionCard, Pill } from "@/components/ui/ScreenShell";
import { DraftCard } from "@/components/ui/DraftCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { palette, spacing } from "@/constants/theme";
import { useAdminOcrDrafts } from "@/features/admin/ocr-draft-data";

export function ReviewOcrScreen() {
  const router = useRouter();
  const { drafts, error, loading, reload } = useAdminOcrDrafts();

  const pendingCount = useMemo(
    () => drafts.filter((d) => d.reviewStatusValue === "pending_review").length,
    [drafts],
  );
  const approvedCount = useMemo(
    () => drafts.filter((d) => d.reviewStatusValue === "approved").length,
    [drafts],
  );
  const rejectedCount = useMemo(
    () => drafts.filter((d) => d.reviewStatusValue === "rejected").length,
    [drafts],
  );

  if (loading) {
    return <LoadingState label="Loading OCR review queue..." />;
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
    <ScreenShell title="OCR Review" subtitle="Inspect imports before publishing">
      {/* Stats hero */}
      <SectionCard title="Queue overview" tone="pine">
        <View style={styles.statsRow}>
          <Pill label={`${pendingCount} pending`} tone="accent" />
          <Pill label={`${approvedCount} approved`} tone="pine" />
          <Pill label={`${rejectedCount} rejected`} tone="soft" />
        </View>
        <Text style={styles.heroHint}>
          Review each draft before it reaches members.
        </Text>
      </SectionCard>

      {/* Draft list */}
      {drafts.length === 0 ? (
        <EmptyState
          title="No OCR drafts"
          message="Run the manual screenshot ingest, then drafts will appear here for review."
        />
      ) : (
        <View style={styles.list}>
          {drafts.map((draft) => (
            <DraftCard
              key={draft.id}
              title={draft.title}
              dayLabel={draft.dayLabel}
              reviewStatus={
                draft.reviewStatusValue as
                  | "pending_review"
                  | "approved"
                  | "rejected"
              }
              importMode={draft.importModeLabel}
              summary={draft.primarySummary}
              rawTextPreview={draft.rawTextPreview}
              onPress={() =>
                router.push(`/admin/review-ocr/${draft.id}` as any)
              }
            />
          ))}
        </View>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  heroHint: {
    color: palette.pineSoft,
    fontSize: 13,
  },
  list: {
    gap: spacing.md,
  },
});
