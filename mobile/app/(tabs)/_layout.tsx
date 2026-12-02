import { Redirect, Tabs } from "expo-router";

import { fonts, palette } from "@/constants/theme";
import { AuthLoadingState } from "@/features/auth/AuthLoadingState";
import { useAuthSession } from "@/features/auth/AuthProvider";

export default function TabsLayout() {
  const { initialized, profile, session } = useAuthSession();

  if (!initialized) {
    return <AuthLoadingState label="Loading your training hub..." />;
  }

  if (!session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  // Profile incomplete — send to onboarding
  if (!profile?.displayName) {
    return <Redirect href={"/(auth)/complete-profile" as any} />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.muted,
        tabBarStyle: {
          backgroundColor: palette.paper,
          borderTopColor: palette.line,
          // Icon + 12 px label need about 56 px; at 64 px total (48 px after padding) the labels were cut off.
          height: 72,
          paddingBottom: 8,
          paddingTop: 8
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontFamily: fonts.bold,
        }
      }}
    >
      <Tabs.Screen name="this-week" options={{ title: "This Week" }} />
      <Tabs.Screen name="history" options={{ title: "History" }} />
      <Tabs.Screen name="leaderboard" options={{ title: "Leaderboard" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
