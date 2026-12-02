import { Redirect, Stack } from "expo-router";

import { palette } from "@/constants/theme";
import { AuthLoadingState } from "@/features/auth/AuthLoadingState";
import { useAuthSession } from "@/features/auth/AuthProvider";

export default function AdminLayout() {
  const { initialized, isAdmin, session } = useAuthSession();

  if (!initialized) {
    return <AuthLoadingState label="Checking admin access..." />;
  }

  if (!session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (!isAdmin) {
    return <Redirect href="/(tabs)/profile" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: {
          backgroundColor: palette.canvas
        },
        headerTintColor: palette.ink,
        contentStyle: {
          backgroundColor: palette.canvas
        }
      }}
    >
      <Stack.Screen name="index" options={{ title: "Admin" }} />
      <Stack.Screen name="workouts/index" options={{ title: "Admin Workouts" }} />
      <Stack.Screen name="workouts/new" options={{ title: "New Workout" }} />
      <Stack.Screen name="workouts/[id]/index" options={{ title: "Workout Detail" }} />
      <Stack.Screen name="workouts/[id]/edit" options={{ title: "Edit Workout" }} />
      <Stack.Screen name="workouts/[id]/exercises" options={{ title: "Manage Exercises" }} />
      <Stack.Screen name="review-ocr/index" options={{ title: "Review OCR" }} />
      <Stack.Screen name="review-ocr/[id]" options={{ title: "Draft Detail" }} />
      <Stack.Screen name="imports/index" options={{ title: "Import Runs" }} />
      <Stack.Screen name="imports/[id]" options={{ title: "Import Detail" }} />
      <Stack.Screen name="mappings/[id]" options={{ title: "Exercise Mappings" }} />
      <Stack.Screen name="exercises/new" options={{ title: "New Exercise" }} />
      <Stack.Screen name="exercises/[id]/index" options={{ title: "Exercise Detail" }} />
      <Stack.Screen name="exercises/[id]/edit" options={{ title: "Edit Exercise" }} />
      <Stack.Screen name="exercises/index" options={{ title: "Exercise Library" }} />
      <Stack.Screen name="members/index" options={{ title: "Members" }} />
      <Stack.Screen name="members/[id]" options={{ title: "Member Detail" }} />
      <Stack.Screen name="activity" options={{ title: "Activity Log" }} />
    </Stack>
  );
}
