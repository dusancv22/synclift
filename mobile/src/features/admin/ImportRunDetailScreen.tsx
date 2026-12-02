import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { ScreenShell, SectionCard, Pill } from "@/components/ui/ScreenShell";
import { StatRow } from "@/components/ui/StatRow";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { fonts, palette, radii, spacing, typography } from "@/constants/theme";
import {
  fetchImportRunDetail,
  type ImportRunDetail,
} from "@/features/admin/import-run-data";

/* ─── Helpers ─── */

type PillTone = "accent" | "pine" | "danger" | "muted";

function statusPillTone(status: string): PillTone {
  switch (status) {
    case "pending_review":
      return "accent";
    case "processed":
      return "pine";
    case "failed":
      return "danger";
    default:
      return "muted";
  }
}

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* ─── MetadataRow ─── */

function MetadataRow({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string | number;
  valueColor?: string;
}) {
  return (
    <View style={styles.metadataRow}>
      <Text style={styles.metadataLabel}>{label}</Text>
      <Text
        style={[
          styles.metadataValue,
          valueColor ? { color: valueColor } : null,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

/* ─── MetadataTable ─── */

type MetadataItem = {
  label: string;
  value: string | number;
  valueColor?: string;
};

function MetadataTable({ items }: { items: MetadataItem[] }) {
  return (
    <View>
      {items.map((item, idx) => (
        <View key={item.label}>
          <MetadataRow
            label={item.label}
            value={item.value}
            valueColor={item.valueColor}
          />
          {idx < items.length - 1 ? <View style={styles.hairline} /> : null}
        </View>
      ))}
    </View>
  );
}

/* ─── Screen ─── */

export function ImportRunDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [run, setRun] = useState<ImportRunDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchImportRunDetail(id);
      setRun(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load import run.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  if (loading) {
    return <LoadingState label="Loading import run..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  if (!run) {
    return (
      <ErrorState message="Import run not found." onRetry={() => router.back()} />
    );
  }

  const { counts } = run;

  return (
    <ScreenShell
      title={run.importModeLabel}
      subtitle={run.sourceLabel}
      stickyFooter={
        <Button
          label="View OCR Drafts"
          onPress={() => router.push("/admin/review-ocr" as any)}
        />
      }
    >
      {/* Status */}
      <SectionCard title="Status">
        <Pill label={run.statusLabel} tone={statusPillTone(run.status)} />
        <MetadataTable
          items={[
            { label: "Started", value: formatTimestamp(run.startedAt) },
            {
              label: "Completed",
              value: run.completedAt
                ? formatTimestamp(run.completedAt)
                : "In progress",
            },
          ]}
        />
      </SectionCard>

      {/* Quick stats */}
      <StatRow
        items={[
          { label: "Drafts", value: counts.drafts },
          { label: "Published", value: counts.published },
          { label: "Unresolved", value: counts.unresolvedMappings },
        ]}
      />

      {/* Draft Breakdown */}
      <SectionCard title="Draft Breakdown">
        <MetadataTable
          items={[
            { label: "Pending", value: counts.pending },
            { label: "Approved", value: counts.approved },
            { label: "Rejected", value: counts.rejected },
            { label: "Published", value: counts.published },
          ]}
        />
      </SectionCard>

      {/* Exercise Mappings */}
      <SectionCard title="Exercise Mappings">
        <MetadataTable
          items={[
            { label: "Total", value: counts.mappings },
            { label: "Resolved", value: counts.resolvedMappings },
            {
              label: "Unresolved",
              value: counts.unresolvedMappings,
              valueColor:
                counts.unresolvedMappings > 0 ? palette.accent : undefined,
            },
            { label: "Ignored", value: counts.ignoredMappings },
          ]}
        />
      </SectionCard>

      {/* Source Details */}
      <SectionCard title="Source Details">
        <MetadataRow label="Parser version" value={run.parserVersion} />
        <View style={styles.hairline} />
        <Text style={styles.sourceHeading}>Source payload</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          <Text style={styles.codeBlock}>
            {JSON.stringify(run.sourcePayload, null, 2)}
          </Text>
        </ScrollView>
      </SectionCard>
    </ScreenShell>
  );
}

/* ─── Styles ─── */

const styles = StyleSheet.create({
  metadataRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.sm,
  },
  metadataLabel: {
    ...typography.caption,
    color: palette.muted,
  },
  metadataValue: {
    fontSize: 14,
    fontFamily: fonts.semibold,
    color: palette.ink,
  },
  hairline: {
    height: 1,
    backgroundColor: palette.line,
  },
  sourceHeading: {
    ...typography.captionBold,
    color: palette.ink,
    marginTop: spacing.xs,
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
});
