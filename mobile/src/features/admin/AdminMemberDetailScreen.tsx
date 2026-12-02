import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";

import { ScreenShell, SectionCard, Pill } from "@/components/ui/ScreenShell";
import { StatRow } from "@/components/ui/StatRow";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { EntityActivitySection } from "@/components/ui/EntityActivitySection";
import { palette, fonts, spacing, radii, typography } from "@/constants/theme";
import {
  fetchGroupMemberDetail,
  updateGroupMemberRole,
  updateGroupMemberStatus,
  type GroupMemberDetail,
  type GroupMemberRecentResult,
} from "@/features/admin/member-data";
import { requirePrimaryGroupId } from "@/features/groups/active-group-data";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function scoreColor(scoreType: GroupMemberRecentResult["scoreType"]): string {
  switch (scoreType) {
    case "time":
      return palette.sky;
    case "rounds_reps":
      return palette.pine;
    case "weight":
      return palette.gold;
    default:
      return palette.ink;
  }
}

function rolePillTone(role: GroupMemberDetail["role"]): "gold" | "pine" {
  return role === "admin" ? "gold" : "pine";
}

function statusPillTone(
  status: GroupMemberDetail["status"],
): "pine" | "muted" {
  return status === "active" ? "pine" : "muted";
}

export function AdminMemberDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [member, setMember] = useState<GroupMemberDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const groupId = await requirePrimaryGroupId();
      const data = await fetchGroupMemberDetail(groupId, id);
      setMember(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load member.",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    async function loadForEffect() {
      setLoading(true);
      setError(null);
      try {
        const groupId = await requirePrimaryGroupId();
        const data = await fetchGroupMemberDetail(groupId, id);
        if (!cancelled) {
          setMember(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load member.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadForEffect();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
      return undefined;
    }, [load]),
  );

  function reload() {
    setMember(null);
    void load();
  }

  async function handleRoleChange() {
    if (!member) return;
    const newRole = member.role === "admin" ? "member" : "admin";
    const newRoleLabel = newRole === "admin" ? "Admin" : "Member";

    Alert.alert(
      "Change Role",
      `Change ${member.displayName} from ${member.roleLabel} to ${newRoleLabel}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: `Make ${newRoleLabel}`,
          onPress: async () => {
            setActionLoading(true);
            try {
              const groupId = await requirePrimaryGroupId();
              await updateGroupMemberRole(groupId, member.profileId, newRole);
              Alert.alert("Role Updated", `${member.displayName} is now ${newRoleLabel}.`);
              reload();
            } catch (err) {
              Alert.alert("Failed", err instanceof Error ? err.message : "Could not update role.");
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  }

  async function handleStatusChange() {
    if (!member) return;
    const newStatus = member.status === "active" ? "inactive" : "active";
    const newStatusLabel = newStatus === "active" ? "Active" : "Inactive";

    Alert.alert(
      "Change Status",
      `Set ${member.displayName} to ${newStatusLabel}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: `Set ${newStatusLabel}`,
          style: newStatus === "inactive" ? "destructive" : "default",
          onPress: async () => {
            setActionLoading(true);
            try {
              const groupId = await requirePrimaryGroupId();
              await updateGroupMemberStatus(groupId, member.profileId, newStatus);
              Alert.alert("Status Updated", `${member.displayName} is now ${newStatusLabel}.`);
              reload();
            } catch (err) {
              Alert.alert("Failed", err instanceof Error ? err.message : "Could not update status.");
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  }

  if (loading) {
    return <LoadingState label="Loading member..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={reload} />;
  }

  if (!member) {
    return (
      <ErrorState
        message="Member not found."
        onRetry={() => router.back()}
      />
    );
  }

  return (
    <ScreenShell title={member.displayName} subtitle="Member detail">
      {/* Identity block */}
      <View style={styles.identity}>
        <Avatar uri={member.avatarUrl} name={member.displayName} size="xl" />
        <Text style={styles.displayName}>{member.displayName}</Text>
        {member.email ? (
          <Text style={styles.email}>{member.email}</Text>
        ) : null}
        <View style={styles.pillRow}>
          <Pill label={member.roleLabel} tone={rolePillTone(member.role)} />
          <Pill
            label={member.statusLabel}
            tone={statusPillTone(member.status)}
          />
        </View>
      </View>

      {/* Stat row */}
      <StatRow
        items={[
          { label: "Results", value: member.totalResults },
          { label: "Workouts", value: member.uniqueWorkouts },
          { label: "This Week", value: member.resultsThisWeek },
          { label: "Notes", value: member.notesCount },
        ]}
      />

      {/* Activity section */}
      <SectionCard title="Activity">
        <View style={styles.metaList}>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Joined</Text>
            <Text style={styles.metaValue}>{formatDate(member.joinedAt)}</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>First Result</Text>
            <Text style={styles.metaValue}>
              {member.firstResultAt ? formatDate(member.firstResultAt) : "\u2014"}
            </Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Last Result</Text>
            <Text style={styles.metaValue}>
              {member.lastResultAt ? formatDate(member.lastResultAt) : "\u2014"}
            </Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Top Score Type</Text>
            <Text style={styles.metaValue}>
              {member.topScoreTypeLabel ?? "\u2014"}
            </Text>
          </View>
        </View>
      </SectionCard>

      {/* Recent Results section */}
      <View style={styles.sectionHeaderWrap}>
        <Text style={styles.sectionHeader}>RECENT RESULTS</Text>
      </View>

      {member.recentResults.length === 0 ? (
        <Text style={styles.emptyText}>No results logged yet</Text>
      ) : (
        <View style={styles.resultsList}>
          {member.recentResults.map((result) => (
            <Pressable
              key={result.resultId}
              style={styles.resultCard}
              onPress={() =>
                router.push(`/admin/workouts/${result.workoutId}` as any)
              }
            >
              <View style={styles.resultTopRow}>
                <Text style={styles.resultTitle} numberOfLines={1}>
                  {result.workoutTitle}
                </Text>
                <Text
                  style={[
                    styles.resultScore,
                    { color: scoreColor(result.scoreType) },
                  ]}
                >
                  {result.scoreDisplay}
                </Text>
              </View>
              <View style={styles.resultBottomRow}>
                <Text style={styles.resultDate}>
                  {formatDate(result.workoutDate)}
                </Text>
                <Pill label={result.scoreTypeLabel} tone="muted" />
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {/* Recent Activity */}
      <EntityActivitySection
        entityType="group_member"
        entityId={member.profileId}
      />

      {/* Admin Actions */}
      <SectionCard title="Admin Actions">
        <View style={styles.actionList}>
          <View style={styles.actionItem}>
            <View style={styles.actionInfo}>
              <Text style={styles.actionLabel}>Role</Text>
              <Text style={styles.actionDesc}>
                Currently {member.roleLabel}
              </Text>
            </View>
            <Button
              label={member.role === "admin" ? "Make Member" : "Make Admin"}
              variant="outline"
              fullWidth={false}
              loading={actionLoading}
              onPress={() => void handleRoleChange()}
            />
          </View>
          <View style={styles.actionDivider} />
          <View style={styles.actionItem}>
            <View style={styles.actionInfo}>
              <Text style={styles.actionLabel}>Status</Text>
              <Text style={styles.actionDesc}>
                Currently {member.statusLabel}
              </Text>
            </View>
            <Button
              label={member.status === "active" ? "Deactivate" : "Activate"}
              variant={member.status === "active" ? "danger" : "outline"}
              fullWidth={false}
              loading={actionLoading}
              onPress={() => void handleStatusChange()}
            />
          </View>
        </View>
      </SectionCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  /* Identity block */
  identity: {
    alignItems: "center",
    gap: spacing.sm,
  },
  displayName: {
    fontSize: 22,
    fontFamily: fonts.extrabold,
    color: palette.ink,
    textAlign: "center",
  },
  email: {
    ...typography.body,
    color: palette.muted,
    textAlign: "center",
  },
  pillRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },

  /* Activity metadata */
  metaList: {
    gap: 0,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.sm,
  },
  metaLabel: {
    ...typography.body,
    color: palette.muted,
  },
  metaValue: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: palette.ink,
  },
  metaDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.line,
  },

  /* Recent Results section */
  sectionHeaderWrap: {
    paddingTop: spacing.sm,
  },
  sectionHeader: {
    ...typography.eyebrow,
    color: palette.muted,
  },
  emptyText: {
    ...typography.body,
    color: palette.muted,
  },
  resultsList: {
    gap: spacing.sm,
  },
  resultCard: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  resultTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  resultTitle: {
    flex: 1,
    fontSize: 15,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  resultScore: {
    fontSize: 15,
    fontFamily: fonts.semibold,
  },
  resultBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  resultDate: {
    ...typography.caption,
    color: palette.muted,
  },

  /* Admin actions */
  actionList: {
    gap: 0,
  },
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  actionInfo: {
    flex: 1,
    gap: 2,
  },
  actionLabel: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: palette.ink,
  },
  actionDesc: {
    ...typography.caption,
    color: palette.muted,
  },
  actionDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.line,
  },
});
