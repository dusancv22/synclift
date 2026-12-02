import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { ScreenShell, Pill } from "@/components/ui/ScreenShell";
import { StatRow } from "@/components/ui/StatRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { fonts, palette, radii, spacing } from "@/constants/theme";
import {
  useResultHistory,
  type ResultHistoryItem,
} from "@/features/results/result-data";

const scoreTypeLabels: Record<string, string> = {
  time: "Time",
  rounds_reps: "Rounds+Reps",
  weight: "Weight",
  reps: "Reps",
  distance: "Distance",
  points: "Points",
  other: "Other",
};

const scoreTypeTones: Record<string, "soft" | "pine" | "sky" | "gold" | "muted"> = {
  time: "sky",
  rounds_reps: "pine",
  weight: "gold",
  reps: "soft",
  distance: "soft",
  points: "soft",
  other: "muted",
};

// ─── Week grouping ────────────────────────────────────────────────────────────

type ResultGroup = {
  label: string;
  items: ResultHistoryItem[];
};

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day + 6) % 7; // days since Monday
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getWeekLabel(isoDate: string): string {
  const date = new Date(isoDate);
  const now = new Date();

  const currentWeekStart = getWeekStart(now);
  const lastWeekStart = new Date(currentWeekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);

  if (date >= currentWeekStart) return "This Week";
  if (date >= lastWeekStart) return "Last Week";

  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function groupByWeek(results: ResultHistoryItem[]): ResultGroup[] {
  const groups: ResultGroup[] = [];
  let currentLabel = "";

  for (const result of results) {
    const label = getWeekLabel(result.submittedAt);
    if (label !== currentLabel) {
      groups.push({ label, items: [] });
      currentLabel = label;
    }
    groups[groups.length - 1].items.push(result);
  }

  return groups;
}

// ─── Stats computation ────────────────────────────────────────────────────────

function computeStats(results: ResultHistoryItem[]) {
  const total = results.length;
  const now = new Date();
  const weekStart = getWeekStart(now);
  const thisWeek = results.filter(
    (r) => new Date(r.submittedAt) >= weekStart,
  ).length;
  const withNotes = results.filter((r) => r.notes).length;
  return { total, thisWeek, withNotes };
}

// ─── Component ────────────────────────────────────────────────────────────────

export function HistoryScreen() {
  const router = useRouter();
  const { data: results, error, isLoading } = useResultHistory();

  const groups = useMemo(
    () => (results ? groupByWeek(results) : []),
    [results],
  );
  const stats = useMemo(
    () => (results ? computeStats(results) : null),
    [results],
  );

  if (isLoading) {
    return (
      <ScreenShell title="History" subtitle="Your training log">
        <LoadingState label="Loading your results..." />
      </ScreenShell>
    );
  }

  if (error) {
    return (
      <ScreenShell title="History" subtitle="Something went wrong">
        <ErrorState
          message={
            error instanceof Error ? error.message : "Failed to load history."
          }
        />
      </ScreenShell>
    );
  }

  if (!results || results.length === 0) {
    return (
      <ScreenShell title="History" subtitle="Your training log">
        <EmptyState
          title="No results yet"
          message="Complete a workout and log your score to start tracking your progress."
          actionLabel="View This Week"
          onAction={() => router.push("/(tabs)/this-week" as any)}
        />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell
      title="History"
      subtitle={`${results.length} result${results.length !== 1 ? "s" : ""} logged`}
    >
      {/* Summary stats */}
      {stats ? (
        <StatRow
          items={[
            { label: "Total", value: stats.total },
            { label: "This Week", value: stats.thisWeek },
            { label: "With Notes", value: stats.withNotes },
          ]}
        />
      ) : null}

      {/* Grouped results */}
      {groups.map((group) => (
        <View key={group.label} style={styles.group}>
          <Text style={styles.groupHeader}>{group.label}</Text>
          <View style={styles.groupList}>
            {group.items.map((result) => (
              <Pressable
                key={result.id}
                style={({ pressed }) => [
                  styles.card,
                  pressed && styles.cardPressed,
                ]}
                onPress={() =>
                  router.push(`/result/${result.id}` as any)
                }
              >
                <View style={styles.cardRow}>
                  <View style={styles.cardLeft}>
                    <Text style={styles.workoutTitle} numberOfLines={1}>
                      {result.workoutTitle}
                    </Text>
                    <View style={styles.cardMeta}>
                      <Text style={styles.date}>{result.workoutDate}</Text>
                      <Pill
                        label={
                          scoreTypeLabels[result.scoreType] ?? result.scoreType
                        }
                        tone={scoreTypeTones[result.scoreType] ?? "muted"}
                      />
                    </View>
                  </View>
                  <Text style={styles.score}>{result.scoreDisplay}</Text>
                </View>
                {result.notes ? (
                  <Text style={styles.notes} numberOfLines={2}>
                    {result.notes}
                  </Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: spacing.sm,
  },
  groupHeader: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: palette.muted,
    textTransform: "uppercase",
    letterSpacing: 1.5,
    paddingLeft: spacing.xs,
  },
  groupList: {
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
  cardPressed: {
    opacity: 0.88,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  cardLeft: {
    flex: 1,
    gap: 4,
  },
  workoutTitle: {
    fontSize: 16,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  cardMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  date: {
    fontSize: 13,
    color: palette.muted,
    fontFamily: fonts.regular,
  },
  score: {
    fontSize: 20,
    fontFamily: fonts.extrabold,
    color: palette.accent,
    marginTop: 2,
  },
  notes: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
    lineHeight: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.line,
    paddingTop: spacing.sm,
  },
});
