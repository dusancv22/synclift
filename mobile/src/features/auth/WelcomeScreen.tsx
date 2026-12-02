import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { fonts, palette, radii, spacing } from "@/constants/theme";

const FEATURES = [
  {
    label: "TW",
    color: palette.accent,
    name: "This Week",
    desc: "See your upcoming workouts and log results",
  },
  {
    label: "HI",
    color: palette.sky,
    name: "History",
    desc: "Track your past scores and training progress",
  },
  {
    label: "LB",
    color: palette.gold,
    name: "Leaderboard",
    desc: "Compare rankings within your group",
  },
  {
    label: "PR",
    color: palette.pine,
    name: "Profile",
    desc: "Manage your account and settings",
  },
];

export function WelcomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Step indicator */}
        <View style={styles.stepRow}>
          <Text style={styles.stepText}>Step 3 of 3</Text>
          <View style={styles.stepTrack}>
            <View style={[styles.stepDot, styles.stepDotDone]} />
            <View style={[styles.stepDot, styles.stepDotDone]} />
            <View style={[styles.stepDot, styles.stepDotActive]} />
          </View>
        </View>

        <View style={styles.header}>
          <Text style={styles.eyebrow}>SYNC LIFT</Text>
          <Text style={styles.title}>You're all set</Text>
          <Text style={styles.subtitle}>
            Here's what you'll find in the app.
          </Text>
        </View>

        <View style={styles.featureList}>
          {FEATURES.map((feature) => (
            <View key={feature.name} style={styles.featureRow}>
              <View
                style={[
                  styles.featureIcon,
                  { backgroundColor: feature.color },
                ]}
              >
                <Text style={styles.featureIconText}>{feature.label}</Text>
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureName}>{feature.name}</Text>
                <Text style={styles.featureDesc}>{feature.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          label="Let's go"
          onPress={() => router.replace("/(tabs)/this-week")}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.canvas,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    gap: spacing["3xl"],
  },
  stepRow: {
    alignItems: "center",
    gap: spacing.sm,
  },
  stepText: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: palette.muted,
  },
  stepTrack: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  stepDot: {
    width: 32,
    height: 4,
    borderRadius: radii.full,
    backgroundColor: palette.line,
  },
  stepDotActive: {
    backgroundColor: palette.accent,
  },
  stepDotDone: {
    backgroundColor: palette.pine,
  },
  header: {
    gap: spacing.sm,
  },
  eyebrow: {
    fontSize: 12,
    fontFamily: fonts.bold,
    letterSpacing: 2,
    color: palette.accent,
  },
  title: {
    fontSize: 28,
    fontFamily: fonts.extrabold,
    color: palette.ink,
  },
  subtitle: {
    fontSize: 15,
    color: palette.muted,
    lineHeight: 22,
    fontFamily: fonts.regular,
  },
  featureList: {
    gap: spacing.lg,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  featureIconText: {
    fontSize: 13,
    fontFamily: fonts.extrabold,
    color: "#FFFFFF",
  },
  featureText: {
    flex: 1,
    gap: 2,
  },
  featureName: {
    fontSize: 16,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  featureDesc: {
    fontSize: 13,
    color: palette.muted,
    fontFamily: fonts.regular,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing["3xl"],
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
});
