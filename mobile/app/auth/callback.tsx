import * as Linking from "expo-linking";
import { Redirect, router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { Button, ErrorState } from "@/components/ui";
import { palette, spacing } from "@/constants/theme";
import { AuthLoadingState } from "@/features/auth/AuthLoadingState";
import { useAuthSession } from "@/features/auth/AuthProvider";
import { getAuthCallbackError, resolveAuthCallbackState } from "@/features/auth/auth-callback";

/**
 * Landing route for magic links (`/auth/callback`, the `redirectTo` used by AuthProvider).
 * AuthProvider exchanges the tokens in the URL for a session; this screen waits for that,
 * then hands over to the index route, which picks onboarding or the weekly feed.
 */
export default function AuthCallbackScreen() {
  const url = Linking.useURL();
  const { initialized, session, profile, lastError } = useAuthSession();
  const state = resolveAuthCallbackState({
    initialized,
    hasSession: Boolean(session),
    hasProfile: Boolean(profile),
    lastError,
    url,
  });

  if (state === "signed-in") {
    return <Redirect href="/" />;
  }

  if (state === "no-link") {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (state === "failed") {
    return (
      <View style={styles.container}>
        <ErrorState
          message={`This sign-in link did not work (${lastError ?? (url ? getAuthCallbackError(url) : null)}). Request a new one.`}
        />
        <Button label="Back to sign in" onPress={() => router.replace("/(auth)/sign-in")} />
      </View>
    );
  }

  return <AuthLoadingState label="Signing you in..." />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    gap: spacing.lg,
    padding: spacing["2xl"],
    backgroundColor: palette.canvas,
  },
});
