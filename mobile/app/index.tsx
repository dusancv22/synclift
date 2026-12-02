import { Redirect } from "expo-router";

import { AuthLoadingState } from "@/features/auth/AuthLoadingState";
import { useAuthSession } from "@/features/auth/AuthProvider";

export default function IndexScreen() {
  const { initialized, profile, session } = useAuthSession();

  if (!initialized) {
    return <AuthLoadingState label="Restoring session..." />;
  }

  if (!session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  // Authenticated but profile incomplete — send to onboarding
  if (!profile?.displayName) {
    return <Redirect href={"/(auth)/complete-profile" as any} />;
  }

  return <Redirect href="/(tabs)/this-week" />;
}
