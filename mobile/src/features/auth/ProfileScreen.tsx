import { useCallback, useEffect, useState } from "react";
import { Link, useRouter } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { ScreenShell, SectionCard, Pill } from "@/components/ui/ScreenShell";
import { Avatar } from "@/components/ui/Avatar";
import { StatRow } from "@/components/ui/StatRow";
import { Button } from "@/components/ui/Button";
import { fonts, palette, radii, spacing } from "@/constants/theme";
import { useAuthSession } from "@/features/auth/AuthProvider";
import { useResultHistory } from "@/features/results/result-data";
import {
  fetchMemberAttentionFeed,
  type AttentionFeedItem,
} from "@/features/notifications/attention-feed-data";
import { fetchPrimaryGroupId } from "@/features/groups/active-group-data";

const devBypassEnabled =
  Platform.OS === "web" &&
  process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

export function ProfileScreen() {
  const { isAdmin, profile, signOut, user, devPersonaKey, switchDevPersona } = useAuthSession();
  const router = useRouter();
  const displayName =
    profile?.displayName ?? user?.email?.split("@")[0] ?? "Athlete";
  const email = profile?.email ?? user?.email ?? "No email available";
  const roleLabel = isAdmin ? "Admin" : "Member";

  const historyQuery = useResultHistory();
  const results = historyQuery.data ?? [];

  // Compute quick stats from result history
  const totalLogged = results.length;
  const uniqueWorkouts = new Set(results.map((r) => r.workoutId)).size;
  const scoreTypes = new Set(results.map((r) => r.scoreType));
  const mostCommonType = results.length > 0
    ? [...scoreTypes].sort(
        (a, b) =>
          results.filter((r) => r.scoreType === b).length -
          results.filter((r) => r.scoreType === a).length,
      )[0] ?? "—"
    : "—";

  const typeLabels: Record<string, string> = {
    time: "Time",
    rounds_reps: "R+R",
    weight: "Weight",
    reps: "Reps",
  };

  /* ─── Member attention feed ─── */
  const [attentionItems, setAttentionItems] = useState<AttentionFeedItem[]>([]);

  const loadAttention = useCallback(async () => {
    try {
      const groupId = await fetchPrimaryGroupId();
      setAttentionItems(await fetchMemberAttentionFeed(groupId));
    } catch {
      setAttentionItems([]);
    }
  }, []);

  useEffect(() => {
    void loadAttention();
  }, [loadAttention]);

  useFocusEffect(
    useCallback(() => {
      void loadAttention();
      return undefined;
    }, [loadAttention]),
  );

  return (
    <ScreenShell title="Profile">
      {/* Identity header */}
      <View style={styles.identity}>
        <Avatar uri={profile?.avatarUrl} name={displayName} size="xl" />
        <Text style={styles.name}>{displayName}</Text>
        <Text style={styles.email}>{email}</Text>
        <Pill label={roleLabel} tone={isAdmin ? "gold" : "pine"} />
      </View>

      {/* Training summary */}
      {totalLogged > 0 ? (
        <StatRow
          items={[
            { label: "Results", value: totalLogged },
            { label: "Workouts", value: uniqueWorkouts },
            { label: "Top Type", value: typeLabels[mostCommonType] ?? mostCommonType },
          ]}
        />
      ) : null}

      {/* Member attention feed */}
      {attentionItems.length > 0 ? (
        <SectionCard title="For You">
          <View style={styles.feedList}>
            {attentionItems.map((item) => (
              <Pressable
                key={item.key}
                style={styles.feedCard}
                onPress={() => router.push(item.href as any)}
              >
                <View
                  style={[
                    styles.feedIndicator,
                    {
                      backgroundColor:
                        item.severity === "success"
                          ? palette.pine
                          : item.severity === "warning"
                            ? palette.gold
                            : item.severity === "danger"
                              ? palette.danger
                              : palette.accent,
                    },
                  ]}
                />
                <View style={styles.feedContent}>
                  <Text style={styles.feedTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.feedMessage} numberOfLines={2}>
                    {item.message}
                  </Text>
                </View>
                <Text style={styles.feedChevron}>{"\u203A"}</Text>
              </Pressable>
            ))}
          </View>
        </SectionCard>
      ) : null}

      {/* Account actions */}
      <SectionCard title="Workout Uploads">
        <MenuRow label="Upload Story Screenshots" href="/story-uploads" last />
      </SectionCard>

      {/* Account actions */}
      <SectionCard title="Account">
        <MenuRow label="Edit Profile" href="/profile/edit" />
        <MenuRow label="Preferences" href="/profile/preferences" />
        <MenuRow label="Account Settings" href="/profile/account" last />
      </SectionCard>

      {/* Admin shortcuts */}
      {isAdmin ? (
        <SectionCard title="Admin" tone="pine">
          <MenuRow label="Dashboard" href="/admin" light />
          <MenuRow label="Manage Workouts" href="/admin/workouts" light />
          <MenuRow label="Exercise Library" href="/admin/exercises" light />
          <MenuRow label="Upload Stories" href="/story-uploads" light />
          <MenuRow label="OCR Review" href="/admin/review-ocr" light />
          <MenuRow label="Import Runs" href="/admin/imports" light />
          <MenuRow label="Members" href="/admin/members" light last />
        </SectionCard>
      ) : null}

      {devBypassEnabled && devPersonaKey ? (
        <SectionCard title="Web dev personas">
          <Text style={styles.devHint}>
            Switch between the seeded browser-only admin and member accounts.
          </Text>
          <View style={styles.devPersonaRow}>
            <Button
              label="Use admin"
              onPress={() => switchDevPersona("admin")}
              variant={devPersonaKey === "admin" ? "primary" : "ghost"}
            />
            <Button
              label="Use member"
              onPress={() => switchDevPersona("member")}
              variant={devPersonaKey === "member" ? "primary" : "ghost"}
            />
          </View>
          <Text style={styles.devMeta}>
            Current persona: {devPersonaKey === "admin" ? "admin@synclift.local" : "member@synclift.local"}
          </Text>
        </SectionCard>
      ) : null}

      {/* Sign out */}
      <View style={styles.signOutWrap}>
        <Button
          label="Sign out"
          onPress={() => void signOut()}
          variant="ghost"
        />
      </View>
    </ScreenShell>
  );
}

function MenuRow({
  label,
  href,
  light,
  last,
}: {
  label: string;
  href: string;
  light?: boolean;
  last?: boolean;
}) {
  return (
    <Link asChild href={href as any}>
      <Pressable style={StyleSheet.flatten([styles.menuRow, last && styles.menuRowLast])}>
        <Text style={StyleSheet.flatten([styles.menuLabel, light && styles.menuLabelLight])}>
          {label}
        </Text>
        <Text style={StyleSheet.flatten([styles.chevron, light && styles.menuLabelLight])}>
          ›
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  identity: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  name: {
    fontSize: 22,
    fontFamily: fonts.extrabold,
    color: palette.ink,
    marginTop: spacing.sm,
  },
  email: {
    fontSize: 15,
    color: palette.muted,
    fontFamily: fonts.regular,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  menuRowLast: {
    borderBottomWidth: 0,
  },
  menuLabel: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: palette.ink,
  },
  menuLabelLight: {
    color: palette.paper,
  },
  chevron: {
    fontSize: 20,
    color: palette.muted,
  },
  feedList: {
    gap: spacing.sm,
  },
  feedCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: palette.canvas,
    borderRadius: radii.sm,
    padding: spacing.md,
    gap: spacing.sm,
  },
  feedIndicator: {
    width: 4,
    borderRadius: 2,
    alignSelf: "stretch",
  },
  feedContent: {
    flex: 1,
    gap: 2,
  },
  feedTitle: {
    fontSize: 14,
    fontFamily: fonts.bold,
    color: palette.ink,
    lineHeight: 18,
  },
  feedMessage: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
    lineHeight: 18,
  },
  feedChevron: {
    fontSize: 20,
    color: palette.muted,
  },
  signOutWrap: {
    paddingTop: spacing.sm,
  },
  devHint: {
    fontSize: 14,
    lineHeight: 20,
    color: palette.muted,
    fontFamily: fonts.regular,
    marginBottom: spacing.md,
  },
  devPersonaRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  devMeta: {
    fontSize: 13,
    lineHeight: 18,
    color: palette.muted,
    fontFamily: fonts.medium,
    marginTop: spacing.sm,
  },
});
