import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";

import { ScreenShell, SectionCard, Pill } from "@/components/ui/ScreenShell";
import { StatRow } from "@/components/ui/StatRow";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { palette, fonts, spacing, radii } from "@/constants/theme";
import {
  fetchAdminDashboardStats,
  type AdminDashboardStats,
} from "@/features/admin/admin-dashboard-data";
import {
  fetchAdminAttentionFeed,
  type AttentionFeedItem,
} from "@/features/notifications/attention-feed-data";
import { requirePrimaryGroupId } from "@/features/groups/active-group-data";

export function AdminDashboardScreen() {
  const router = useRouter();

  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [attentionItems, setAttentionItems] = useState<AttentionFeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const groupId = await requirePrimaryGroupId();
      const [result, attention] = await Promise.all([
        fetchAdminDashboardStats(groupId),
        fetchAdminAttentionFeed(groupId).catch(() => [] as AttentionFeedItem[]),
      ]);
      setStats(result);
      setAttentionItems(attention);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load dashboard stats.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useFocusEffect(
    useCallback(() => {
      void loadStats();
      return undefined;
    }, [loadStats]),
  );

  if (loading) {
    return <LoadingState label="Loading admin dashboard..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void loadStats()} />;
  }

  if (!stats) {
    return (
      <ErrorState message="No dashboard data available for this group." />
    );
  }

  return (
    <ScreenShell title="Admin" subtitle="Operations hub">
      {/* Needs Attention — live attention feed */}
      <SectionCard title="Needs Attention" tone="gold">
        {attentionItems.length > 0 ? (
          <View style={styles.attentionList}>
            {attentionItems.map((item) => (
              <Pressable
                key={item.key}
                style={styles.attentionCard}
                onPress={() => router.push(item.href as any)}
              >
                <View
                  style={[
                    styles.attentionIndicator,
                    {
                      backgroundColor:
                        item.severity === "danger"
                          ? palette.danger
                          : item.severity === "warning"
                            ? palette.gold
                            : palette.accent,
                    },
                  ]}
                />
                <View style={styles.attentionContent}>
                  <Text style={styles.attentionTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.attentionMessage} numberOfLines={2}>
                    {item.message}
                  </Text>
                </View>
                <Text style={styles.attentionChevron}>{"\u203A"}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Text style={styles.allClear}>
            All clear -- nothing needs your attention right now.
          </Text>
        )}
      </SectionCard>

      {/* Key metrics */}
      <StatRow
        items={[
          { label: "This Week", value: stats.publishedThisWeek },
          { label: "Results", value: stats.resultsLogged },
          { label: "Members", value: stats.activeMembers },
        ]}
      />

      {/* Workouts */}
      <SectionCard title="Workouts">
        <View style={styles.pillRow}>
          <Pill label={`${stats.publishedWorkouts} published`} tone="pine" />
          <Pill label={`${stats.draftWorkouts} draft`} tone="gold" />
          <Pill label={`${stats.archivedWorkouts} archived`} tone="muted" />
        </View>
        <Button
          label="Manage Workouts"
          variant="outline"
          onPress={() => router.push("/admin/workouts" as any)}
        />
      </SectionCard>

      {/* OCR Pipeline */}
      <SectionCard title="OCR Pipeline">
        <View style={styles.pillRow}>
          <Pill label={`${stats.pendingDrafts} pending`} tone="accent" />
          <Pill label={`${stats.approvedDrafts} approved`} tone="pine" />
          <Pill label={`${stats.rejectedDrafts} rejected`} tone="danger" />
        </View>
        <Button
          label="Review OCR Drafts"
          variant="outline"
          onPress={() => router.push("/admin/review-ocr" as any)}
        />
      </SectionCard>

      {/* Quick Links */}
      <View style={styles.quickLinks}>
        <Text style={styles.quickLinksTitle}>Quick Links</Text>
        <View style={styles.quickLinksButtons}>
          <Button
            label="Create Workout"
            variant="secondary"
            onPress={() => router.push("/admin/workouts/new" as any)}
          />
          <Button
            label="Create Exercise"
            variant="secondary"
            onPress={() => router.push("/admin/exercises/new" as any)}
          />
          <Button
            label="Exercise Library"
            variant="outline"
            onPress={() => router.push("/admin/exercises" as any)}
          />
          <Button
            label="Upload Stories"
            variant="outline"
            onPress={() => router.push("/story-uploads" as any)}
          />
          <Button
            label="Import Runs"
            variant="outline"
            onPress={() => router.push("/admin/imports" as any)}
          />
          <Button
            label="Members"
            variant="outline"
            onPress={() => router.push("/admin/members" as any)}
          />
          <Button
            label="Activity Log"
            variant="ghost"
            onPress={() => router.push("/admin/activity" as any)}
          />
        </View>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  attentionList: {
    gap: spacing.sm,
  },
  attentionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: palette.canvas,
    borderRadius: radii.sm,
    padding: spacing.md,
    gap: spacing.sm,
  },
  attentionIndicator: {
    width: 4,
    borderRadius: 2,
    alignSelf: "stretch",
  },
  attentionContent: {
    flex: 1,
    gap: 2,
  },
  attentionTitle: {
    fontSize: 14,
    fontFamily: fonts.bold,
    color: palette.ink,
    lineHeight: 18,
  },
  attentionMessage: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
    lineHeight: 18,
  },
  attentionChevron: {
    fontSize: 20,
    color: palette.muted,
  },
  allClear: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: palette.muted,
    lineHeight: 20,
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  quickLinks: {
    gap: spacing.md,
  },
  quickLinksTitle: {
    fontSize: 16,
    fontFamily: fonts.extrabold,
    color: palette.ink,
  },
  quickLinksButtons: {
    gap: spacing.sm,
  },
});
