import { Pressable, StyleSheet, Text, View } from "react-native";

import { palette, fonts, radii, spacing } from "@/constants/theme";
import { Pill } from "./ScreenShell";

type WorkoutCardProps = {
  title: string;
  /** e.g. "Monday, Mar 10" */
  date: string;
  /** e.g. "AMRAP", "For Time", "Strength" */
  typePill?: string;
  /** Number of linked exercises */
  exerciseCount?: number;
  /** Whether the user has already logged a result */
  resultLogged?: boolean;
  onPress: () => void;
};

export function WorkoutCard({
  title,
  date,
  typePill,
  exerciseCount,
  resultLogged,
  onPress,
}: WorkoutCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.topRow}>
        <View style={styles.pills}>
          {typePill ? <Pill label={typePill} tone="soft" /> : null}
          {resultLogged ? <Pill label="Logged" tone="pine" /> : null}
        </View>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {title}
      </Text>

      <View style={styles.meta}>
        <Text style={styles.date}>{date}</Text>
        {exerciseCount != null && exerciseCount > 0 ? (
          <Text style={styles.exercises}>
            {exerciseCount} exercise{exerciseCount !== 1 ? "s" : ""}
          </Text>
        ) : null}
      </View>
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
    justifyContent: "space-between",
    alignItems: "center",
  },
  pills: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  title: {
    fontSize: 18,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  meta: {
    flexDirection: "row",
    gap: spacing.md,
    alignItems: "center",
  },
  date: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  exercises: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
});
