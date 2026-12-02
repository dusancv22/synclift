import { Pressable, StyleSheet, Text, View } from "react-native";

import { palette, fonts, radii, spacing } from "@/constants/theme";
import { StatusBadge } from "./StatusBadge";
import { Pill } from "./ScreenShell";

type DraftCardProps = {
  title: string;
  dayLabel: string;
  reviewStatus: "pending_review" | "approved" | "rejected";
  importMode: string;
  summary: string;
  rawTextPreview?: string | null;
  onPress: () => void;
};

export function DraftCard({
  title,
  dayLabel,
  reviewStatus,
  importMode,
  summary,
  rawTextPreview,
  onPress,
}: DraftCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.topRow}>
        <StatusBadge status={reviewStatus} />
        <Text style={styles.importMode}>{importMode}</Text>
      </View>

      <Text style={styles.title} numberOfLines={1}>{title}</Text>

      <View style={styles.meta}>
        <Pill label={dayLabel} tone="muted" />
      </View>

      <Text style={styles.summary} numberOfLines={2}>{summary}</Text>

      {rawTextPreview ? (
        <Text style={styles.preview} numberOfLines={2}>{rawTextPreview}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    padding: 18,
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.9,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  importMode: {
    fontSize: 11,
    fontFamily: fonts.semibold,
    color: palette.muted,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  title: {
    fontSize: 18,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  meta: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  summary: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: palette.muted,
    lineHeight: 20,
  },
  preview: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.ink,
    lineHeight: 18,
    backgroundColor: palette.canvas,
    padding: spacing.sm,
    borderRadius: radii.sm,
    overflow: "hidden",
  },
});
