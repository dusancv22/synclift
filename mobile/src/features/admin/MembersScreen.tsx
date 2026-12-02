import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";

import { ScreenShell } from "@/components/ui/ScreenShell";
import { Avatar } from "@/components/ui/Avatar";
import { StatRow } from "@/components/ui/StatRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { palette, fonts, spacing, radii } from "@/constants/theme";
import {
  fetchGroupMembers,
  type GroupMemberListItem,
} from "@/features/admin/member-data";
import { requirePrimaryGroupId } from "@/features/groups/active-group-data";

function formatJoinedDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

type StatusTone = "active" | "inactive" | "suspended";

const statusBgMap: Record<StatusTone, string> = {
  active: palette.pineSoft,
  inactive: palette.line,
  suspended: palette.dangerSoft,
};

const statusTextMap: Record<StatusTone, string> = {
  active: palette.pine,
  inactive: palette.muted,
  suspended: palette.danger,
};

function MemberCard({
  member,
  onPress,
}: {
  member: GroupMemberListItem;
  onPress: () => void;
}) {
  const roleBg = member.role === "admin" ? palette.goldSoft : palette.pineSoft;
  const roleColor = member.role === "admin" ? palette.gold : palette.pine;
  const statusBg = statusBgMap[member.status];
  const statusColor = statusTextMap[member.status];

  return (
    <Pressable style={styles.memberCard} onPress={onPress}>
      <View style={styles.memberRow}>
        <Avatar uri={member.avatarUrl} name={member.displayName} size="sm" />

        <View style={styles.nameBlock}>
          <Text style={styles.memberName} numberOfLines={1}>
            {member.displayName}
          </Text>
          {member.email ? (
            <Text style={styles.memberEmail} numberOfLines={1}>
              {member.email}
            </Text>
          ) : null}
        </View>

        <View style={styles.pillGroup}>
          <View style={[styles.pill, { backgroundColor: roleBg }]}>
            <Text style={[styles.pillText, { color: roleColor }]}>
              {member.roleLabel}
            </Text>
          </View>
          <View style={[styles.pill, { backgroundColor: statusBg }]}>
            <Text style={[styles.pillText, { color: statusColor }]}>
              {member.statusLabel}
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.joinedCaption}>
        Joined {formatJoinedDate(member.joinedAt)}
      </Text>
    </Pressable>
  );
}

export function MembersScreen() {
  const router = useRouter();
  const [members, setMembers] = useState<GroupMemberListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const groupId = await requirePrimaryGroupId();
      const data = await fetchGroupMembers(groupId);
      setMembers(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load members.",
      );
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

  const admins = useMemo(
    () => members.filter((m) => m.role === "admin"),
    [members],
  );
  const regularMembers = useMemo(
    () => members.filter((m) => m.role === "member"),
    [members],
  );
  const activeCount = useMemo(
    () => members.filter((m) => m.status === "active").length,
    [members],
  );

  if (loading) {
    return <LoadingState label="Loading members..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  return (
    <ScreenShell title="Members" subtitle="Group roster">
      <StatRow
        items={[
          { label: "Total", value: members.length },
          { label: "Admins", value: admins.length },
          { label: "Active", value: activeCount },
        ]}
      />

      {members.length === 0 ? (
        <EmptyState
          title="No members yet"
          message="Members will appear here once they join the group."
        />
      ) : (
        <>
          {admins.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionHeader}>Admins</Text>
              <View style={styles.memberList}>
                {admins.map((member) => (
                  <MemberCard
                    key={member.profileId}
                    member={member}
                    onPress={() =>
                      router.push(`/admin/members/${member.profileId}` as any)
                    }
                  />
                ))}
              </View>
            </View>
          ) : null}

          {regularMembers.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionHeader}>Members</Text>
              <View style={styles.memberList}>
                {regularMembers.map((member) => (
                  <MemberCard
                    key={member.profileId}
                    member={member}
                    onPress={() =>
                      router.push(`/admin/members/${member.profileId}` as any)
                    }
                  />
                ))}
              </View>
            </View>
          ) : null}
        </>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  sectionHeader: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: palette.muted,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  memberList: {
    gap: spacing.sm,
  },
  memberCard: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  nameBlock: {
    flex: 1,
    gap: 2,
  },
  memberName: {
    fontSize: 15,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  memberEmail: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  pillGroup: {
    flexDirection: "row",
    gap: spacing.xs,
  },
  pill: {
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  pillText: {
    fontSize: 11,
    fontFamily: fonts.bold,
  },
  joinedCaption: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: palette.muted,
    paddingLeft: 44,
  },
});
