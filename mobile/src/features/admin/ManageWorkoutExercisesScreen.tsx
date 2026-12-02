import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { ScreenShell, SectionCard } from "@/components/ui/ScreenShell";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { StickyFooter } from "@/components/ui/StickyFooter";
import { fonts, palette, radii, spacing, typography } from "@/constants/theme";
import {
  fetchAdminWorkoutDetail,
  replaceWorkoutExercises,
} from "@/features/workouts/admin-workout-data";
import {
  fetchAdminExercises,
  type AdminExerciseListItem,
} from "@/features/exercises/admin-exercise-data";

/* ─── Local types ─── */

type EditableLink = {
  exerciseId: string;
  name: string;
  aliases: string[];
  notes: string;
};

/* ─── Screen ─── */

export function ManageWorkoutExercisesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  /* Workout metadata (title for header) */
  const [workoutTitle, setWorkoutTitle] = useState("");

  /* Editable link list — order = array index */
  const [links, setLinks] = useState<EditableLink[]>([]);
  const [initialSnapshot, setInitialSnapshot] = useState("");

  /* Screen states */
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  /* Inline notes editing */
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);

  /* Exercise picker */
  const [pickerOpen, setPickerOpen] = useState(false);
  const [exercises, setExercises] = useState<AdminExerciseListItem[]>([]);
  const [exerciseSearch, setExerciseSearch] = useState("");
  const [loadingExercises, setLoadingExercises] = useState(false);

  /* Dirty tracking */
  const isDirty = useMemo(
    () => JSON.stringify(links) !== initialSnapshot,
    [links, initialSnapshot],
  );

  /* ─── Load workout detail ─── */

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const detail = await fetchAdminWorkoutDetail(id);
        if (cancelled || !detail) {
          if (!cancelled && !detail) setError("Workout not found.");
          return;
        }

        setWorkoutTitle(detail.title);

        const sorted = [...detail.linkedExercises].sort(
          (a, b) => a.sortOrder - b.sortOrder,
        );
        const editable: EditableLink[] = sorted.map((ex) => ({
          exerciseId: ex.exerciseId,
          name: ex.canonicalName,
          aliases: ex.aliases,
          notes: ex.notes ?? "",
        }));

        setLinks(editable);
        setInitialSnapshot(JSON.stringify(editable));
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load workout.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  /* ─── Exercise catalog (lazy loaded) ─── */

  const loadExerciseCatalog = useCallback(async () => {
    if (exercises.length > 0) return;
    setLoadingExercises(true);
    try {
      setExercises(await fetchAdminExercises());
    } catch {
      setExercises([]);
    } finally {
      setLoadingExercises(false);
    }
  }, [exercises.length]);

  /* ─── Mutations ─── */

  function moveUp(index: number) {
    if (index === 0) return;
    setLinks((prev) => {
      const next = [...prev];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }

  function moveDown(index: number) {
    setLinks((prev) => {
      if (index >= prev.length - 1) return prev;
      const next = [...prev];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      return next;
    });
  }

  function removeLink(index: number) {
    const link = links[index];
    Alert.alert(
      "Remove Exercise",
      `Remove "${link.name}" from this workout?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            setLinks((prev) => prev.filter((_, i) => i !== index));
            if (editingNotesId === link.exerciseId) {
              setEditingNotesId(null);
            }
          },
        },
      ],
    );
  }

  function updateNotes(exerciseId: string, notes: string) {
    setLinks((prev) =>
      prev.map((link) =>
        link.exerciseId === exerciseId ? { ...link, notes } : link,
      ),
    );
  }

  function addExercise(exercise: AdminExerciseListItem) {
    const alreadyLinked = links.some((l) => l.exerciseId === exercise.id);
    if (alreadyLinked) {
      Alert.alert("Already Linked", `"${exercise.name}" is already in this workout.`);
      return;
    }

    setLinks((prev) => [
      ...prev,
      {
        exerciseId: exercise.id,
        name: exercise.name,
        aliases: exercise.aliases,
        notes: "",
      },
    ]);

    setPickerOpen(false);
    setExerciseSearch("");
  }

  /* ─── Save ─── */

  async function handleSave() {
    setSaving(true);
    try {
      await replaceWorkoutExercises(
        id,
        links.map((link) => ({
          exerciseId: link.exerciseId,
          notes: link.notes.trim() || null,
        })),
      );

      setInitialSnapshot(JSON.stringify(links));
      Alert.alert(
        "Saved",
        `${links.length} exercise${links.length === 1 ? "" : "s"} linked.`,
        [{ text: "OK", onPress: () => router.back() }],
      );
    } catch (err) {
      Alert.alert(
        "Save Failed",
        err instanceof Error ? err.message : "Could not save exercise links.",
      );
    } finally {
      setSaving(false);
    }
  }

  /* ─── Picker filtering ─── */

  const filteredExercises = useMemo(() => {
    const search = exerciseSearch.trim().toLowerCase();
    if (!search) return exercises;
    return exercises.filter(
      (ex) =>
        ex.name.toLowerCase().includes(search) ||
        ex.aliases.some((a) => a.toLowerCase().includes(search)),
    );
  }, [exercises, exerciseSearch]);

  const linkedIds = useMemo(
    () => new Set(links.map((l) => l.exerciseId)),
    [links],
  );

  /* ─── Render states ─── */

  if (loading) {
    return <LoadingState label="Loading workout exercises..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => router.back()} />;
  }

  return (
    <ScreenShell
      title="Manage Exercises"
      subtitle={workoutTitle}
      stickyFooter={
        isDirty ? (
          <StickyFooter>
            <Button
              label={`Save ${links.length} Exercise${links.length === 1 ? "" : "s"}`}
              onPress={() => void handleSave()}
              loading={saving}
            />
          </StickyFooter>
        ) : undefined
      }
    >
      {/* Current count */}
      <SectionCard title={`Linked Exercises (${links.length})`}>
        <Text style={styles.hintText}>
          Drag exercises into the right order. Tap a row to edit notes.
        </Text>
      </SectionCard>

      {/* Exercise list */}
      {links.length === 0 ? (
        <EmptyState
          title="No exercises linked"
          message="Add exercises below to build this workout."
        />
      ) : (
        <View style={styles.linkList}>
          {links.map((link, index) => (
            <LinkRow
              key={link.exerciseId}
              link={link}
              index={index}
              total={links.length}
              isEditingNotes={editingNotesId === link.exerciseId}
              onMoveUp={() => moveUp(index)}
              onMoveDown={() => moveDown(index)}
              onRemove={() => removeLink(index)}
              onToggleNotes={() =>
                setEditingNotesId(
                  editingNotesId === link.exerciseId ? null : link.exerciseId,
                )
              }
              onUpdateNotes={(notes) => updateNotes(link.exerciseId, notes)}
            />
          ))}
        </View>
      )}

      {/* Add exercise section */}
      {pickerOpen ? (
        <SectionCard title="Add Exercise">
          <RNTextInput
            style={styles.searchInput}
            placeholder="Search exercises..."
            placeholderTextColor={palette.muted}
            value={exerciseSearch}
            onChangeText={setExerciseSearch}
            autoCapitalize="none"
            autoCorrect={false}
          />

          {loadingExercises ? (
            <Text style={styles.pickerHint}>Loading exercises...</Text>
          ) : filteredExercises.length === 0 ? (
            <Text style={styles.pickerHint}>
              {exerciseSearch.trim()
                ? "No matching exercises"
                : "No exercises in catalog"}
            </Text>
          ) : (
            <View style={styles.pickerList}>
              {filteredExercises.slice(0, 10).map((ex) => {
                const alreadyLinked = linkedIds.has(ex.id);
                return (
                  <Pressable
                    key={ex.id}
                    style={[
                      styles.pickerOption,
                      alreadyLinked && styles.pickerOptionLinked,
                    ]}
                    onPress={() => addExercise(ex)}
                    disabled={alreadyLinked}
                  >
                    <View style={styles.pickerOptionInfo}>
                      <Text
                        style={[
                          styles.pickerOptionName,
                          alreadyLinked && styles.pickerOptionNameLinked,
                        ]}
                        numberOfLines={1}
                      >
                        {ex.name}
                      </Text>
                      {ex.aliases.length > 0 ? (
                        <Text style={styles.pickerOptionAliases} numberOfLines={1}>
                          {ex.aliases.join(", ")}
                        </Text>
                      ) : null}
                    </View>
                    {alreadyLinked ? (
                      <Text style={styles.linkedBadge}>linked</Text>
                    ) : (
                      <Text style={styles.addBadge}>+ add</Text>
                    )}
                  </Pressable>
                );
              })}
              {filteredExercises.length > 10 ? (
                <Text style={styles.pickerHint}>
                  {filteredExercises.length - 10} more -- refine your search
                </Text>
              ) : null}
            </View>
          )}

          <Button
            label="Cancel"
            variant="ghost"
            onPress={() => {
              setPickerOpen(false);
              setExerciseSearch("");
            }}
          />
        </SectionCard>
      ) : (
        <Button
          label="Add Exercise"
          variant="outline"
          onPress={() => {
            setPickerOpen(true);
            void loadExerciseCatalog();
          }}
        />
      )}
    </ScreenShell>
  );
}

/* ─── Link Row ─── */

function LinkRow({
  link,
  index,
  total,
  isEditingNotes,
  onMoveUp,
  onMoveDown,
  onRemove,
  onToggleNotes,
  onUpdateNotes,
}: {
  link: EditableLink;
  index: number;
  total: number;
  isEditingNotes: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  onToggleNotes: () => void;
  onUpdateNotes: (notes: string) => void;
}) {
  const isFirst = index === 0;
  const isLast = index === total - 1;

  return (
    <View style={styles.linkCard}>
      {/* Main row */}
      <Pressable style={styles.linkMainRow} onPress={onToggleNotes}>
        {/* Position badge */}
        <View style={styles.positionBadge}>
          <Text style={styles.positionText}>{index + 1}</Text>
        </View>

        {/* Exercise info */}
        <View style={styles.linkInfo}>
          <Text style={styles.linkName} numberOfLines={1}>
            {link.name}
          </Text>
          {link.notes ? (
            <Text style={styles.linkNotesPreview} numberOfLines={1}>
              {link.notes}
            </Text>
          ) : (
            <Text style={styles.linkNotesHint}>Tap to add notes</Text>
          )}
        </View>

        {/* Reorder controls */}
        <View style={styles.reorderControls}>
          <Pressable
            style={[styles.reorderBtn, isFirst && styles.reorderBtnDisabled]}
            onPress={onMoveUp}
            disabled={isFirst}
          >
            <Text
              style={[
                styles.reorderIcon,
                isFirst && styles.reorderIconDisabled,
              ]}
            >
              {"\u25B2"}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.reorderBtn, isLast && styles.reorderBtnDisabled]}
            onPress={onMoveDown}
            disabled={isLast}
          >
            <Text
              style={[
                styles.reorderIcon,
                isLast && styles.reorderIconDisabled,
              ]}
            >
              {"\u25BC"}
            </Text>
          </Pressable>
        </View>

        {/* Remove */}
        <Pressable style={styles.removeBtn} onPress={onRemove}>
          <Text style={styles.removeIcon}>{"\u00D7"}</Text>
        </Pressable>
      </Pressable>

      {/* Expanded notes editor */}
      {isEditingNotes ? (
        <View style={styles.notesEditor}>
          <RNTextInput
            style={styles.notesInput}
            placeholder="e.g. 20/14 lb, 60/50 cm box..."
            placeholderTextColor={palette.muted}
            value={link.notes}
            onChangeText={onUpdateNotes}
            multiline
            textAlignVertical="top"
          />
        </View>
      ) : null}
    </View>
  );
}

/* ─── Styles ─── */

const styles = StyleSheet.create({
  hintText: {
    ...typography.caption,
    color: palette.muted,
  },

  /* Link list */
  linkList: {
    gap: spacing.sm,
  },
  linkCard: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    overflow: "hidden",
  },
  linkMainRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    gap: spacing.sm,
  },

  /* Position badge */
  positionBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: palette.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  positionText: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: palette.accent,
  },

  /* Exercise info */
  linkInfo: {
    flex: 1,
    gap: 2,
  },
  linkName: {
    fontSize: 15,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  linkNotesPreview: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  linkNotesHint: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: palette.line,
    fontStyle: "italic",
  },

  /* Reorder controls */
  reorderControls: {
    gap: 2,
    alignItems: "center",
  },
  reorderBtn: {
    width: 28,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
    backgroundColor: palette.canvas,
  },
  reorderBtnDisabled: {
    backgroundColor: "transparent",
  },
  reorderIcon: {
    fontSize: 10,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  reorderIconDisabled: {
    color: palette.line,
  },

  /* Remove button */
  removeBtn: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
  },
  removeIcon: {
    fontSize: 20,
    fontFamily: fonts.bold,
    color: palette.danger,
    lineHeight: 22,
  },

  /* Notes editor */
  notesEditor: {
    borderTopWidth: 1,
    borderTopColor: palette.line,
    padding: spacing.md,
    backgroundColor: palette.canvas,
  },
  notesInput: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: palette.ink,
    minHeight: 48,
    padding: 0,
  },

  /* Exercise picker */
  searchInput: {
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
  pickerHint: {
    ...typography.caption,
    color: palette.muted,
    textAlign: "center",
    paddingVertical: spacing.sm,
  },
  pickerList: {
    gap: 2,
  },
  pickerOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    gap: spacing.sm,
  },
  pickerOptionLinked: {
    opacity: 0.45,
  },
  pickerOptionInfo: {
    flex: 1,
    gap: 2,
  },
  pickerOptionName: {
    fontSize: 14,
    fontFamily: fonts.semibold,
    color: palette.ink,
  },
  pickerOptionNameLinked: {
    color: palette.muted,
  },
  pickerOptionAliases: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  linkedBadge: {
    fontSize: 11,
    fontFamily: fonts.bold,
    color: palette.pine,
  },
  addBadge: {
    fontSize: 12,
    fontFamily: fonts.bold,
    color: palette.accent,
  },
});
