import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/TextInput";
import { fonts, palette, radii, spacing } from "@/constants/theme";
import { updateCurrentProfile } from "@/features/auth/profile-data";
import { useAuthSession } from "@/features/auth/AuthProvider";

export function CompleteProfileScreen() {
  const router = useRouter();
  const { profile, user } = useAuthSession();

  const [displayName, setDisplayName] = useState(
    profile?.displayName ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameValid = displayName.trim().length >= 2;

  async function handleContinue() {
    if (!nameValid || !user) return;

    setSaving(true);
    setError(null);

    try {
      await updateCurrentProfile({
        displayName: displayName.trim(),
      });
      router.replace("/(auth)/avatar-upload" as any);
    } catch (nextError) {
      setError(
        nextError instanceof Error
          ? nextError.message
          : "Unable to update your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Step indicator */}
        <View style={styles.stepRow}>
          <Text style={styles.stepText}>Step 1 of 3</Text>
          <View style={styles.stepTrack}>
            <View style={[styles.stepDot, styles.stepDotActive]} />
            <View style={styles.stepDot} />
            <View style={styles.stepDot} />
          </View>
        </View>

        <View style={styles.header}>
          <Text style={styles.eyebrow}>SYNC LIFT</Text>
          <Text style={styles.title}>Set up your profile</Text>
          <Text style={styles.subtitle}>
            Choose a name your training group will see. You can change it anytime.
          </Text>
        </View>

        {/* Avatar placeholder */}
        <Pressable
          style={styles.avatarWrap}
          onPress={() => router.push("/(auth)/avatar-upload" as any)}
        >
          <Avatar
            uri={profile?.avatarUrl}
            name={displayName || "?"}
            size="xl"
          />
          <Text style={styles.avatarHint}>Photo comes next</Text>
        </Pressable>

        {/* Display name */}
        <TextInput
          label="Display name"
          placeholder="e.g. Sam W."
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
          autoComplete="name"
          returnKeyType="done"
          error={error ?? undefined}
          hint={
            !nameValid && displayName.length > 0
              ? "At least 2 characters"
              : undefined
          }
        />
      </View>

      {/* Sticky footer */}
      <View style={styles.footer}>
        <Button
          label="Continue"
          onPress={() => void handleContinue()}
          loading={saving}
          disabled={!nameValid}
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
    gap: spacing["2xl"],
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
  avatarWrap: {
    alignItems: "center",
    gap: spacing.sm,
  },
  avatarHint: {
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
