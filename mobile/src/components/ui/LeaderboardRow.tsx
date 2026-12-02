import { StyleSheet, Text, View } from "react-native";

import { palette, fonts, spacing, radii } from "@/constants/theme";
import { Avatar } from "./Avatar";

type LeaderboardRowProps = {
  rank: number;
  name: string;
  avatarUri?: string | null;
  points: number;
  subtitle?: string;
  /** Highlight this row as the current user */
  isCurrentUser?: boolean;
};

const RANK_COLORS: Record<number, string> = {
  1: palette.gold,
  2: "#A0A0A0",
  3: "#CD7F32",
};

export function LeaderboardRow({
  rank,
  name,
  avatarUri,
  points,
  subtitle,
  isCurrentUser,
}: LeaderboardRowProps) {
  const badgeBg = RANK_COLORS[rank] ?? palette.line;
  const badgeText = rank <= 3 ? "#FFFFFF" : palette.ink;

  return (
    <View style={[styles.row, isCurrentUser && styles.rowHighlight]}>
      <View style={[styles.rankBadge, { backgroundColor: badgeBg }]}>
        <Text style={[styles.rankText, { color: badgeText }]}>{rank}</Text>
      </View>
      <Avatar uri={avatarUri} name={name} size="sm" />
      <View style={styles.nameBlock}>
        <Text style={styles.name} numberOfLines={1}>{name}</Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
        ) : null}
      </View>
      <Text style={styles.points}>{points} pts</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.sm,
  },
  rowHighlight: {
    backgroundColor: palette.accentSoft,
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: {
    fontSize: 14,
    fontFamily: fonts.extrabold,
  },
  nameBlock: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: palette.ink,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  subtitle: {
    fontFamily: fonts.regular,
    color: palette.muted,
    fontSize: 12,
  },
  points: {
    color: palette.pine,
    fontSize: 15,
    fontFamily: fonts.extrabold,
  },
});
