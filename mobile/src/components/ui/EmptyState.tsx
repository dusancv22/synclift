import { StyleSheet, Text, View } from "react-native";

import { palette, fonts, spacing } from "@/constants/theme";
import { Button } from "./Button";

type EmptyStateProps = {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button label={actionLabel} onPress={onAction} variant="outline" fullWidth={false} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingVertical: spacing["3xl"],
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  title: {
    fontSize: 18,
    fontFamily: fonts.bold,
    color: palette.ink,
    textAlign: "center",
  },
  message: {
    fontSize: 15,
    fontFamily: fonts.regular,
    color: palette.muted,
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 280,
  },
  action: {
    marginTop: spacing.md,
  },
});
