import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";

import { ScreenShell } from "@/components/ui/ScreenShell";
import { TextInput } from "@/components/ui/TextInput";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StickyFooter } from "@/components/ui/StickyFooter";
import { palette, fonts, spacing, radii } from "@/constants/theme";
import {
  createExercise,
  updateExercise,
  fetchAdminExerciseDetail,
} from "@/features/exercises/admin-exercise-data";

export function AdminExerciseFormScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const isEdit = Boolean(params.id);

  const [canonicalName, setCanonicalName] = useState("");
  const [description, setDescription] = useState("");
  const [tutorialUrl, setTutorialUrl] = useState("");
  const [aliases, setAliases] = useState<string[]>([]);
  const [newAlias, setNewAlias] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingData, setLoadingData] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadExercise = useCallback(async () => {
    if (!isEdit || !params.id) {
      return;
    }
    const exerciseId = params.id;

    setLoadingData(true);
    setLoadError(null);

    try {
      const data = await fetchAdminExerciseDetail(exerciseId);
      if (!data) return;
      setCanonicalName(data.name);
      setDescription(data.description ?? "");
      setTutorialUrl(data.tutorialUrl ?? "");
      setAliases(data.aliases ?? []);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Failed to load exercise.",
      );
    } finally {
      setLoadingData(false);
    }
  }, [isEdit, params.id]);

  useEffect(() => {
    if (!isEdit || !params.id) return;
    let cancelled = false;

    async function loadExerciseForEffect() {
      const exerciseId = params.id;
      if (!exerciseId) return;

      setLoadingData(true);
      setLoadError(null);

      try {
        const data = await fetchAdminExerciseDetail(exerciseId);
        if (cancelled || !data) return;
        setCanonicalName(data.name);
        setDescription(data.description ?? "");
        setTutorialUrl(data.tutorialUrl ?? "");
        setAliases(data.aliases ?? []);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load exercise.",
          );
        }
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }

    void loadExerciseForEffect();
    return () => {
      cancelled = true;
    };
  }, [isEdit, params.id]);

  useFocusEffect(
    useCallback(() => {
      if (isEdit && params.id) {
        void loadExercise();
      }
      return undefined;
    }, [isEdit, params.id, loadExercise]),
  );

  async function handleSave() {
    if (!canonicalName.trim()) {
      Alert.alert(
        "Missing Name",
        "Please enter a canonical name for this exercise.",
      );
      return;
    }

    setSaving(true);
    try {
      if (isEdit && params.id) {
        await updateExercise({
          exerciseId: params.id,
          canonicalName: canonicalName.trim(),
          description: description.trim() || null,
          tutorialUrl: tutorialUrl.trim() || null,
          aliases,
        });
        Alert.alert("Saved", "Exercise updated successfully.", [
          { text: "OK", onPress: () => router.back() },
        ]);
      } else {
        const exerciseId = await createExercise({
          canonicalName: canonicalName.trim(),
          description: description.trim() || null,
          tutorialUrl: tutorialUrl.trim() || null,
          aliases,
        });
        Alert.alert("Created", "Exercise created successfully.", [
          {
            text: "View Exercise",
            onPress: () =>
              router.replace(`/admin/exercises/${exerciseId}` as any),
          },
        ]);
      }
    } catch (err) {
      Alert.alert(
        "Error",
        err instanceof Error ? err.message : "Failed to save exercise.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loadingData) {
    return <LoadingState label="Loading exercise..." />;
  }

  if (loadError) {
    return (
      <ErrorState
        message={loadError}
        onRetry={() => {
          void loadExercise();
        }}
      />
    );
  }

  return (
    <ScreenShell
      title={isEdit ? "Edit Exercise" : "Create Exercise"}
      subtitle="Exercise catalog"
      keyboardAware
      stickyFooter={
        <StickyFooter>
          <Button
            label={isEdit ? "Save Changes" : "Create Exercise"}
            onPress={() => void handleSave()}
            loading={saving}
          />
        </StickyFooter>
      }
    >
      <View style={styles.form}>
        <TextInput
          label="Canonical Name"
          placeholder="e.g. Wall Ball Shots"
          value={canonicalName}
          onChangeText={setCanonicalName}
        />
        <TextInput
          label="Description"
          placeholder="Technique cues and coaching notes..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />
        <TextInput
          label="Tutorial URL"
          placeholder="https://youtube.com/..."
          value={tutorialUrl}
          onChangeText={setTutorialUrl}
          keyboardType="url"
          autoCapitalize="none"
        />

        {/* Aliases */}
        <View style={styles.aliasSection}>
          <Text style={styles.fieldLabel}>Aliases</Text>
          {aliases.length > 0 ? (
            <View style={styles.aliasWrap}>
              {aliases.map((alias, idx) => (
                <View key={idx} style={styles.aliasChip}>
                  <Text style={styles.aliasChipText}>{alias}</Text>
                  <Pressable
                    onPress={() => {
                      setAliases((prev) =>
                        prev.filter((_, i) => i !== idx),
                      );
                    }}
                  >
                    <Text style={styles.aliasRemove}>x</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.aliasHint}>No aliases added yet</Text>
          )}
          <View style={styles.aliasAddRow}>
            <View style={styles.aliasInputWrap}>
              <RNTextInput
                style={styles.aliasInput}
                placeholder="Add alias..."
                placeholderTextColor={palette.muted}
                value={newAlias}
                onChangeText={setNewAlias}
                onSubmitEditing={() => {
                  if (newAlias.trim()) {
                    setAliases((prev) => [...prev, newAlias.trim()]);
                    setNewAlias("");
                  }
                }}
                returnKeyType="done"
              />
            </View>
            <Button
              label="Add"
              variant="outline"
              fullWidth={false}
              disabled={!newAlias.trim()}
              onPress={() => {
                if (newAlias.trim()) {
                  setAliases((prev) => [...prev, newAlias.trim()]);
                  setNewAlias("");
                }
              }}
            />
          </View>
        </View>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.xl,
  },
  aliasSection: {
    gap: spacing.sm,
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  aliasWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  aliasChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: palette.accentSoft,
    borderRadius: radii.full,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    paddingVertical: 6,
    gap: spacing.xs,
  },
  aliasChipText: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: palette.accent,
  },
  aliasRemove: {
    fontSize: 14,
    fontFamily: fonts.bold,
    color: palette.accent,
    paddingHorizontal: 4,
  },
  aliasHint: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  aliasAddRow: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "center",
  },
  aliasInputWrap: {
    flex: 1,
  },
  aliasInput: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: fonts.regular,
    color: palette.ink,
  },
});
