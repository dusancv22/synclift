import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { fonts, palette, spacing } from "@/constants/theme";
import { useAuthSession } from "@/features/auth/AuthProvider";

const RESEND_COOLDOWN = 60;

export function VerifyScreen() {
  const router = useRouter();
  const { lastError, pendingEmail, sendMagicLink } = useAuthSession();
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleResend() {
    if (!pendingEmail || cooldown > 0) return;
    setResending(true);
    await sendMagicLink(pendingEmail);
    setResending(false);
    setCooldown(RESEND_COOLDOWN);
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.icon}>✉️</Text>
        <Text style={styles.title}>Check your inbox</Text>
        {pendingEmail ? (
          <Text style={styles.email}>{pendingEmail}</Text>
        ) : null}
        <Text style={styles.body}>
          We sent a magic link to your email. Tap it on this device to sign in.
        </Text>

        {lastError ? (
          <Text style={styles.error}>{lastError}</Text>
        ) : null}

        <View style={styles.actions}>
          <Button
            label={
              resending
                ? "Sending..."
                : cooldown > 0
                  ? `Resend in ${cooldown}s`
                  : "Resend magic link"
            }
            onPress={() => void handleResend()}
            variant="outline"
            loading={resending}
            disabled={cooldown > 0}
          />

          <Button
            label="Use a different email"
            onPress={() => router.replace("/(auth)/sign-in")}
            variant="ghost"
          />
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
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  icon: {
    fontSize: 48,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.extrabold,
    color: palette.ink,
    textAlign: "center",
  },
  email: {
    fontSize: 16,
    fontFamily: fonts.bold,
    color: palette.accent,
    textAlign: "center",
  },
  body: {
    fontSize: 15,
    color: palette.muted,
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 280,
    fontFamily: fonts.regular,
  },
  error: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: palette.danger,
    textAlign: "center",
  },
  actions: {
    width: "100%",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
});
