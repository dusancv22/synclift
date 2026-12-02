import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { palette, spacing } from "@/constants/theme";

/**
 * Pinned footer at the bottom of a screen, above the safe area.
 * Typically wraps a Button component for a primary CTA.
 */
export function StickyFooter({ children }: PropsWithChildren) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, spacing["2xl"]) }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.line,
    backgroundColor: palette.canvas,
  },
});
