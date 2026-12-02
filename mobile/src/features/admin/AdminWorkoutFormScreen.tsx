import { useCallback, useEffect, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";

import { ScreenShell } from "@/components/ui/ScreenShell";
import { TextInput } from "@/components/ui/TextInput";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StickyFooter } from "@/components/ui/StickyFooter";
import { spacing } from "@/constants/theme";
import {
  createManualWorkout,
  updateManualWorkout,
  fetchAdminWorkoutDetail,
} from "@/features/workouts/admin-workout-data";
import { requirePrimaryGroupId } from "@/features/groups/active-group-data";

export function AdminWorkoutFormScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const isEdit = Boolean(params.id);

  const [title, setTitle] = useState("");
  const [workoutDate, setWorkoutDate] = useState(() => {
    const now = new Date();
    return now.toISOString().split("T")[0];
  });
  const [description, setDescription] = useState("");
  const [rawText, setRawText] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingData, setLoadingData] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadWorkout = useCallback(async () => {
    if (!isEdit || !params.id) {
      return;
    }
    const workoutId = params.id;

    setLoadingData(true);
    setLoadError(null);

    try {
      const data = await fetchAdminWorkoutDetail(workoutId);
      if (!data) return;
      setTitle(data.title);
      setWorkoutDate(data.workoutDate);
      setDescription(data.description ?? "");
      setRawText(data.rawText ?? "");
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Failed to load workout.",
      );
    } finally {
      setLoadingData(false);
    }
  }, [isEdit, params.id]);

  useEffect(() => {
    if (!isEdit || !params.id) return;
    let cancelled = false;

    async function loadWorkoutForEffect() {
      const workoutId = params.id;
      if (!workoutId) return;

      setLoadingData(true);
      setLoadError(null);

      try {
        const data = await fetchAdminWorkoutDetail(workoutId);
        if (cancelled || !data) return;
        setTitle(data.title);
        setWorkoutDate(data.workoutDate);
        setDescription(data.description ?? "");
        setRawText(data.rawText ?? "");
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load workout.",
          );
        }
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }

    void loadWorkoutForEffect();
    return () => {
      cancelled = true;
    };
  }, [isEdit, params.id]);

  useFocusEffect(
    useCallback(() => {
      if (isEdit && params.id) {
        void loadWorkout();
      }
      return undefined;
    }, [isEdit, params.id, loadWorkout]),
  );

  async function handleSave() {
    if (!title.trim()) {
      Alert.alert("Missing Title", "Please enter a workout title.");
      return;
    }
    if (!workoutDate.trim()) {
      Alert.alert("Missing Date", "Please enter a workout date.");
      return;
    }

    setSaving(true);
    try {
      if (isEdit && params.id) {
        await updateManualWorkout({
          workoutId: params.id,
          workoutDate,
          title: title.trim(),
          description: description.trim() || null,
          rawText: rawText.trim() || null,
        });
        Alert.alert("Saved", "Workout updated successfully.", [
          { text: "OK", onPress: () => router.back() },
        ]);
      } else {
        const groupId = await requirePrimaryGroupId();
        const workoutId = await createManualWorkout({
          groupId,
          workoutDate,
          title: title.trim(),
          description: description.trim() || null,
          rawText: rawText.trim() || null,
          status: "draft",
        });
        Alert.alert("Created", "Workout created as draft.", [
          {
            text: "View Workout",
            onPress: () =>
              router.replace(`/admin/workouts/${workoutId}` as any),
          },
        ]);
      }
    } catch (err) {
      Alert.alert(
        "Error",
        err instanceof Error ? err.message : "Failed to save workout.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loadingData) {
    return <LoadingState label="Loading workout..." />;
  }

  if (loadError) {
    return (
      <ErrorState
        message={loadError}
        onRetry={() => {
          void loadWorkout();
        }}
      />
    );
  }

  return (
    <ScreenShell
      title={isEdit ? "Edit Workout" : "Create Workout"}
      subtitle="Manual workout entry"
      keyboardAware
      stickyFooter={
        <StickyFooter>
          <Button
            label={isEdit ? "Save Changes" : "Create Workout"}
            onPress={() => void handleSave()}
            loading={saving}
          />
        </StickyFooter>
      }
    >
      <View style={styles.form}>
        <TextInput
          label="Title"
          placeholder="e.g. Ponedeljak"
          value={title}
          onChangeText={setTitle}
        />
        <TextInput
          label="Workout Date"
          placeholder="YYYY-MM-DD"
          hint="Format: 2026-03-15"
          value={workoutDate}
          onChangeText={setWorkoutDate}
        />
        <TextInput
          label="Description"
          placeholder="Describe the workout..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />
        <TextInput
          label="Raw Text (optional)"
          placeholder="Paste original workout text..."
          hint="OCR source or original text"
          value={rawText}
          onChangeText={setRawText}
          multiline
          numberOfLines={4}
        />
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.xl,
  },
});
