import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { ScreenShell, SectionCard } from "@/components/ui/ScreenShell";
import { fonts, palette, spacing } from "@/constants/theme";

type ToggleKey = "workoutPublished" | "weeklySummary";

export function PreferencesScreen() {
  const [toggles, setToggles] = useState<Record<ToggleKey, boolean>>({
    workoutPublished: true,
    weeklySummary: false,
  });

  function flipToggle(key: ToggleKey) {
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function handleComingSoon(feature: string) {
    Alert.alert("Coming Soon", `${feature} coming soon.`);
  }

  return (
    <ScreenShell title="Preferences">
      {/* Notifications */}
      <SectionCard title="Notifications">
        <ToggleRow
          label="Workout published"
          value={toggles.workoutPublished}
          onToggle={() => flipToggle("workoutPublished")}
        />
        <ToggleRow
          label="Weekly summary"
          value={toggles.weeklySummary}
          onToggle={() => flipToggle("weeklySummary")}
          last
        />
      </SectionCard>

      {/* Display */}
      <SectionCard title="Display">
        <MenuRow
          label="Score format"
          value="Default"
          onPress={() => handleComingSoon("Customization")}
          muted
          last
        />
      </SectionCard>

      {/* Data */}
      <SectionCard title="Data">
        <MenuRow
          label="Export my results"
          onPress={() => handleComingSoon("Export feature")}
          muted
          last
        />
      </SectionCard>
    </ScreenShell>
  );
}

/* ─── ToggleRow ─── */

function ToggleRow({
  label,
  value,
  onToggle,
  last,
}: {
  label: string;
  value: boolean;
  onToggle: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      style={[styles.row, last && styles.rowLast]}
      onPress={onToggle}
    >
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.toggleIndicator, value && styles.toggleOn]}>
        {value ? "On" : "Off"}
      </Text>
    </Pressable>
  );
}

/* ─── MenuRow ─── */

function MenuRow({
  label,
  value,
  onPress,
  muted,
  last,
}: {
  label: string;
  value?: string;
  onPress: () => void;
  muted?: boolean;
  last?: boolean;
}) {
  return (
    <Pressable
      style={[styles.row, last && styles.rowLast]}
      onPress={onPress}
    >
      <Text style={[styles.rowLabel, muted && styles.rowLabelMuted]}>
        {label}
      </Text>
      <View style={styles.rowRight}>
        {value ? (
          <Text style={[styles.rowValue, muted && styles.rowValueMuted]}>
            {value}
          </Text>
        ) : null}
        <Text style={styles.chevron}>{"\u203A"}</Text>
      </View>
    </Pressable>
  );
}

/* ─── Styles ─── */

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowLabel: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: palette.ink,
  },
  rowLabelMuted: {
    color: palette.muted,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  rowValue: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: palette.ink,
  },
  rowValueMuted: {
    color: palette.muted,
  },
  toggleIndicator: {
    fontSize: 14,
    fontFamily: fonts.bold,
    color: palette.muted,
  },
  toggleOn: {
    color: palette.pine,
  },
  chevron: {
    fontSize: 20,
    color: palette.muted,
  },
});
