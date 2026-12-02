import { Pressable, StyleSheet, Text, View } from "react-native";

import { palette, fonts, radii, spacing } from "@/constants/theme";

type SegmentControlProps<T extends string> = {
  segments: { key: T; label: string }[];
  activeKey: T;
  onChange: (key: T) => void;
};

export function SegmentControl<T extends string>({
  segments,
  activeKey,
  onChange,
}: SegmentControlProps<T>) {
  return (
    <View style={styles.track}>
      {segments.map((seg) => {
        const active = seg.key === activeKey;
        return (
          <Pressable
            key={seg.key}
            onPress={() => onChange(seg.key)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>
              {seg.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    backgroundColor: palette.line,
    borderRadius: radii.md,
    padding: 3,
  },
  segment: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: radii.md - 2,
  },
  segmentActive: {
    backgroundColor: palette.paper,
  },
  label: {
    fontSize: 14,
    fontFamily: fonts.semibold,
    color: palette.muted,
  },
  labelActive: {
    color: palette.ink,
    fontFamily: fonts.bold,
  },
});
