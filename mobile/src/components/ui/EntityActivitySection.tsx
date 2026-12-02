import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { SectionCard } from "@/components/ui/ScreenShell";
import { fonts, palette, spacing, radii } from "@/constants/theme";
import {
  fetchEntityAdminActivity,
  type AdminActivityEvent,
} from "@/features/admin/admin-activity-data";
import { requirePrimaryGroupId } from "@/features/groups/active-group-data";
import {
  describeEvent,
  summarizePayload,
  indicatorColor,
  formatRelativeTimestamp,
} from "@/features/admin/activity-helpers";

/* ─── Props ─── */

type EntityActivitySectionProps = {
  entityType: string;
  entityId: string;
  /** Max items to show. Default 5. */
  limit?: number;
};

/* ─── Component ─── */

export function EntityActivitySection({
  entityType,
  entityId,
  limit = 5,
}: EntityActivitySectionProps) {
  const [events, setEvents] = useState<AdminActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const groupId = await requirePrimaryGroupId();
      const data = await fetchEntityAdminActivity(
        groupId,
        entityType,
        entityId,
        limit,
      );
      setEvents(data);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, limit]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <SectionCard title="Recent Activity">
        <Text style={styles.loadingText}>Loading activity...</Text>
      </SectionCard>
    );
  }

  if (events.length === 0) {
    return (
      <SectionCard title="Recent Activity">
        <Text style={styles.emptyText}>No activity recorded yet.</Text>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Recent Activity">
      <View style={styles.list}>
        {events.map((event) => (
          <ActivityPreviewRow key={event.id} event={event} />
        ))}
      </View>
    </SectionCard>
  );
}

/* ─── Row ─── */

function ActivityPreviewRow({ event }: { event: AdminActivityEvent }) {
  const color = indicatorColor(event);
  const description = describeEvent(event);
  const summary = summarizePayload(event);
  const timestamp = formatRelativeTimestamp(event.createdAt);

  return (
    <View style={styles.row}>
      <View style={[styles.indicator, { backgroundColor: color }]} />
      <View style={styles.rowContent}>
        <Text style={styles.eventDesc} numberOfLines={1}>
          {description}
        </Text>
        {summary ? (
          <Text style={styles.payloadSummary} numberOfLines={1}>
            {summary}
          </Text>
        ) : null}
        <Text style={styles.meta}>
          {event.actorDisplayName} {"\u00B7"} {timestamp}
        </Text>
      </View>
    </View>
  );
}

/* ─── Styles ─── */

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  loadingText: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  row: {
    flexDirection: "row",
    backgroundColor: palette.canvas,
    borderRadius: radii.sm,
    overflow: "hidden",
  },
  indicator: {
    width: 3,
  },
  rowContent: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    gap: 2,
  },
  eventDesc: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: palette.ink,
  },
  payloadSummary: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  meta: {
    fontSize: 11,
    fontFamily: fonts.regular,
    color: palette.line,
    marginTop: 2,
  },
});
