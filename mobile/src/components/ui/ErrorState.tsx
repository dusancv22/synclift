import { StyleSheet, Text, View } from "react-native";

import { palette, fonts, radii, spacing } from "@/constants/theme";
import { Button } from "./Button";

type ErrorStateProps = {
  message?: string;
  onRetry?: () => void;
};

export function ErrorState({
  message = "Something went wrong",
  onRetry,
}: ErrorStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Text style={styles.icon}>!</Text>
      </View>
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? (
        <View style={styles.action}>
          <Button
            label="Try again"
            onPress={onRetry}
            variant="outline"
            fullWidth={false}
          />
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
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: palette.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  icon: {
    fontSize: 20,
    fontFamily: fonts.extrabold,
    color: palette.danger,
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
