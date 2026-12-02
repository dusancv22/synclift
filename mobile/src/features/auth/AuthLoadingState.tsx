import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/constants/theme";

export function AuthLoadingState({ label }: { label: string }) {
  return (
    <View style={styles.container}>
      <ActivityIndicator color={palette.accent} size="large" />
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    backgroundColor: palette.canvas,
    paddingHorizontal: 24
  },
  text: {
    color: palette.ink,
    fontSize: 15,
    fontFamily: fonts.bold,
  }
});
