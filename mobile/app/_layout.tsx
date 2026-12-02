import { useCallback } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from "@expo-google-fonts/inter";
import { View } from "react-native";

import { palette, fonts } from "@/constants/theme";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { queryClient } from "@/lib/query-client";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  const onLayoutReady = useCallback(() => {
    if (fontsLoaded) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <View style={{ flex: 1 }} onLayout={onLayoutReady}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShadowVisible: false,
              headerStyle: {
                backgroundColor: palette.canvas,
              },
              headerTintColor: palette.ink,
              headerTitleStyle: {
                fontFamily: fonts.bold,
                fontSize: 18,
              },
              contentStyle: {
                backgroundColor: palette.canvas,
              },
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="workout/[id]/index" options={{ title: "Workout" }} />
            <Stack.Screen name="workout/[id]/submit" options={{ title: "Log Result", presentation: "modal" }} />
            <Stack.Screen name="exercise/[id]" options={{ title: "Exercise" }} />
            <Stack.Screen name="admin" options={{ headerShown: false }} />
            <Stack.Screen name="story-uploads" options={{ title: "Upload Stories" }} />
            <Stack.Screen name="profile/edit" options={{ title: "Edit Profile" }} />
            <Stack.Screen name="profile/preferences" options={{ title: "Preferences" }} />
            <Stack.Screen name="profile/account" options={{ title: "Account" }} />
          </Stack>
        </AuthProvider>
      </QueryClientProvider>
    </View>
  );
}
