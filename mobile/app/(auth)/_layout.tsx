import { Slot } from "expo-router";

import { AuthLoadingState } from "@/features/auth/AuthLoadingState";
import { useAuthSession } from "@/features/auth/AuthProvider";

export default function AuthLayout() {
  const { initialized } = useAuthSession();

  if (!initialized) {
    return <AuthLoadingState label="Checking session..." />;
  }

  // No redirect here — this group handles both pre-auth (sign-in, verify)
  // and post-auth onboarding (complete-profile, avatar-upload, welcome).
  // Individual screens and the tabs layout handle their own guards.
  return <Slot />;
}
