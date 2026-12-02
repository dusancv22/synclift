import { StyleSheet, Text, View } from "react-native";

import { palette, fonts, radii, spacing } from "@/constants/theme";

type Status =
  | "draft"
  | "published"
  | "archived"
  | "pending_review"
  | "approved"
  | "rejected";

type StatusBadgeProps = {
  status: Status;
};

const statusConfig: Record<Status, { bg: string; text: string; label: string }> = {
  draft: { bg: palette.line, text: palette.muted, label: "Draft" },
  published: { bg: palette.pineSoft, text: palette.pine, label: "Published" },
  archived: { bg: palette.line, text: palette.muted, label: "Archived" },
  pending_review: { bg: palette.accentSoft, text: palette.accent, label: "Pending" },
  approved: { bg: palette.pineSoft, text: palette.pine, label: "Approved" },
  rejected: { bg: palette.dangerSoft, text: palette.danger, label: "Rejected" },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status] ?? statusConfig.draft;

  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.text, { color: config.text }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  text: {
    fontSize: 12,
    fontFamily: fonts.bold,
  },
});
