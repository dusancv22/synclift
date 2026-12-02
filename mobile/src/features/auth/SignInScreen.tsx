import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/TextInput";
import { fonts, palette, spacing } from "@/constants/theme";
import { useAuthSession } from "@/features/auth/AuthProvider";

export function SignInScreen() {
  const [email, setEmail] = useState("");
  const {
    clearAuthMessage,
    isSendingMagicLink,
    lastError,
    sendMagicLink,
  } = useAuthSession();

  async function handleSend() {
    clearAuthMessage();
    const success = await sendMagicLink(email);
    if (success) {
      router.push("/(auth)/verify");
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Branding */}
        <View style={styles.branding}>
          <Text style={styles.eyebrow}>SYNC LIFT</Text>
          <Text style={styles.title}>Train hard.{"\n"}Log fast.</Text>
          <Text style={styles.subtitle}>
            Sign in with your email to join your training group.
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <TextInput
            label="Email"
            placeholder="athlete@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={() => void handleSend()}
            error={lastError ?? undefined}
          />

          <Button
            label={isSendingMagicLink ? "Sending..." : "Send magic link"}
            onPress={() => void handleSend()}
            loading={isSendingMagicLink}
            disabled={!email.trim()}
          />

          <Text style={styles.hint}>
            We'll email you a sign-in link. No password needed.
          </Text>
        </View>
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
  branding: {
    gap: spacing.sm,
  },
  eyebrow: {
    fontSize: 12,
    fontFamily: fonts.bold,
    letterSpacing: 2,
    color: palette.accent,
  },
  title: {
    fontSize: 32,
    fontFamily: fonts.extrabold,
    color: palette.ink,
    lineHeight: 38,
  },
  subtitle: {
    fontSize: 15,
    color: palette.muted,
    lineHeight: 22,
    fontFamily: fonts.regular,
  },
  form: {
    gap: spacing.lg,
  },
  hint: {
    fontSize: 13,
    color: palette.muted,
    textAlign: "center",
    fontFamily: fonts.regular,
  },
});
