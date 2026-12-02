import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { ScreenShell } from "@/components/ui/ScreenShell";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { palette, fonts, spacing, radii } from "@/constants/theme";
import {
  fetchAdminActivity,
  type AdminActivityEvent,
} from "@/features/admin/admin-activity-data";
import { requirePrimaryGroupId } from "@/features/groups/active-group-data";
import {
  describeEvent,
  summarizePayload,
  indicatorColor,
  formatRelativeTimestamp,
} from "@/features/admin/activity-helpers";

/* ─── ActivityRow ─── */

function ActivityRow({ event }: { event: AdminActivityEvent }) {
  const color = indicatorColor(event);
  const description = describeEvent(event);
  const summary = summarizePayload(event);
  const timestamp = formatRelativeTimestamp(event.createdAt);

  return (
    <View style={styles.row}>
      <View style={[styles.indicator, { backgroundColor: color }]} />
      <View style={styles.rowContent}>
        <Text style={styles.eventDescription}>{description}</Text>
        {summary ? (
          <Text style={styles.payloadSummary} numberOfLines={1}>
            {summary}
          </Text>
        ) : null}
        <View style={styles.metaRow}>
          <Text style={styles.actorName} numberOfLines={1}>
            {event.actorDisplayName}
          </Text>
          <Text style={styles.metaDot}>{"\u00B7"}</Text>
          <Text style={styles.timestamp}>{timestamp}</Text>
        </View>
      </View>
    </View>
  );
}

/* ─── Screen ─── */

export function AdminActivityScreen() {
  const [events, setEvents] = useState<AdminActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const groupId = await requirePrimaryGroupId();
      const data = await fetchAdminActivity(groupId, 30);
      setEvents(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load activity feed.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      return undefined;
    }, [load]),
  );

  if (loading) {
    return <LoadingState label="Loading activity feed..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  return (
    <ScreenShell title="Activity" subtitle="Admin audit trail">
      {events.length === 0 ? (
        <EmptyState
          title="No activity yet"
          message="Admin actions will appear here as they happen."
        />
      ) : (
        <View style={styles.list}>
          {events.map((event) => (
            <ActivityRow key={event.id} event={event} />
          ))}
        </View>
      )}
    </ScreenShell>
  );
}

/* ─── Styles ─── */

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: "row",
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.sm,
    overflow: "hidden",
  },
  indicator: {
    width: 4,
  },
  rowContent: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  eventDescription: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: palette.ink,
  },
  payloadSummary: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: 2,
  },
  actorName: {
    fontSize: 12,
    fontFamily: fonts.medium,
    color: palette.muted,
    flexShrink: 1,
  },
  metaDot: {
    fontSize: 12,
    fontFamily: fonts.medium,
    color: palette.line,
  },
  timestamp: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
});
