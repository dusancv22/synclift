import { StyleSheet, Text, View } from "react-native";

import { palette, fonts, spacing, radii } from "@/constants/theme";

type StatItem = {
  label: string;
  value: string | number;
};

type StatRowProps = {
  items: StatItem[];
};

export function StatRow({ items }: StatRowProps) {
  return (
    <View style={styles.row}>
      {items.map((item, i) => (
        <View
          key={item.label}
          style={[styles.stat, i < items.length - 1 && styles.statDivider]}
        >
          <Text style={styles.value}>{item.value}</Text>
          <Text style={styles.label}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    overflow: "hidden",
  },
  stat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: spacing.lg,
    gap: 2,
  },
  statDivider: {
    borderRightWidth: 1,
    borderRightColor: palette.line,
  },
  value: {
    fontSize: 22,
    fontFamily: fonts.extrabold,
    color: palette.ink,
  },
  label: {
    fontSize: 12,
    fontFamily: fonts.medium,
    color: palette.muted,
  },
});
