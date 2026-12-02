import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";

import { ScreenShell } from "@/components/ui/ScreenShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { fonts, palette, radii, spacing } from "@/constants/theme";
import {
  fetchImportRuns,
  type ImportRunListItem,
} from "@/features/admin/import-run-data";
import { requirePrimaryGroupId } from "@/features/groups/active-group-data";

/* ── Status pill config (inline, not imported) ── */

type StatusKey = "pending_review" | "processed" | "failed";

const statusPillConfig: Record<StatusKey, { bg: string; text: string; label: string }> = {
  pending_review: { bg: palette.accentSoft, text: palette.accent, label: "Pending" },
  processed: { bg: palette.pineSoft, text: palette.pine, label: "Processed" },
  failed: { bg: palette.dangerSoft, text: palette.danger, label: "Failed" },
};

function getStatusPill(status: string, statusLabel: string) {
  const config = statusPillConfig[status as StatusKey];
  if (config) {
    return config;
  }
  return { bg: palette.line, text: palette.muted, label: statusLabel };
}

/* ── Date formatting ── */

function formatReadableDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Belgrade",
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/* ── ImportRunCard ── */

function ImportRunCard({
  run,
  onPress,
}: {
  run: ImportRunListItem;
  onPress: () => void;
}) {
  const pill = getStatusPill(run.status, run.statusLabel);
  const needsAttention =
    run.counts.unresolvedMappings > 0 || run.counts.unresolvedDrafts > 0;

  return (
    <Pressable style={styles.card} onPress={onPress}>
      {/* Top row: mode label + status pill */}
      <View style={styles.topRow}>
        <Text style={styles.modeLabel} numberOfLines={1}>
          {run.importModeLabel}
        </Text>
        <View style={[styles.statusPill, { backgroundColor: pill.bg }]}>
          <Text style={[styles.statusPillText, { color: pill.text }]}>
            {pill.label}
          </Text>
        </View>
      </View>

      {/* Source */}
      <Text style={styles.sourceLabel} numberOfLines={1}>
        {run.sourceLabel}
      </Text>

      {/* Parser version */}
      <Text style={styles.caption}>Parser {run.parserVersion}</Text>

      {/* Summary */}
      <Text style={styles.summary} numberOfLines={2}>
        {run.summary}
      </Text>

      {/* Bottom row: dates */}
      <View style={styles.bottomRow}>
        <Text style={styles.dateText}>
          Started {formatReadableDate(run.startedAt)}
        </Text>
        {run.completedAt ? (
          <Text style={styles.dateText}>
            Completed {formatReadableDate(run.completedAt)}
          </Text>
        ) : null}
      </View>

      {/* Needs attention indicator */}
      {needsAttention ? (
        <View style={styles.attentionRow}>
          <View style={styles.attentionDot} />
          <Text style={styles.attentionText}>Needs attention</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/* ── ImportRunListScreen ── */

export function ImportRunListScreen() {
  const router = useRouter();
  const [runs, setRuns] = useState<ImportRunListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const groupId = await requirePrimaryGroupId();
      setRuns(await fetchImportRuns(groupId));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load import runs.",
      );
      setRuns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void load();
      return undefined;
    }, [load]),
  );

  if (loading) {
    return <LoadingState label="Loading import runs..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  return (
    <ScreenShell title="Import Runs" subtitle="OCR import history">
      {runs.length === 0 ? (
        <EmptyState
          title="No import runs"
          message="Run an OCR import and results will appear here."
        />
      ) : (
        <View style={styles.list}>
          {runs.map((run) => (
            <ImportRunCard
              key={run.id}
              run={run}
              onPress={() =>
                router.push(`/admin/imports/${run.id}` as any)
              }
            />
          ))}
        </View>
      )}
    </ScreenShell>
  );
}

/* ── Styles ── */

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    padding: 16,
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  modeLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  statusPill: {
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  statusPillText: {
    fontSize: 12,
    fontFamily: fonts.bold,
  },
  sourceLabel: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  caption: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  summary: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
    lineHeight: 18,
  },
  bottomRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  dateText: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  attentionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  attentionDot: {
    width: 8,
    height: 8,
    borderRadius: radii.full,
    backgroundColor: palette.accent,
  },
  attentionText: {
    fontSize: 12,
    fontFamily: fonts.semibold,
    color: palette.accent,
  },
});
