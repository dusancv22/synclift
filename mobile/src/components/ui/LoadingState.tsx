import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { palette, fonts, spacing } from "@/constants/theme";

type LoadingStateProps = {
  label?: string;
};

export function LoadingState({ label }: LoadingStateProps) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={palette.accent} />
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing["3xl"],
    gap: spacing.md,
  },
  label: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
});
