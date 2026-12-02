import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";

import { ScreenShell, Pill } from "@/components/ui/ScreenShell";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { fonts, palette, radii, spacing, typography } from "@/constants/theme";
import {
  fetchDraftExerciseMappings,
  refreshDraftExerciseMappings,
  updateDraftExerciseMapping,
  type DraftExerciseMapping,
} from "@/features/admin/draft-exercise-mapping-data";
import {
  fetchAdminExercises,
  type AdminExerciseListItem,
} from "@/features/exercises/admin-exercise-data";

/* ─── Helpers ─── */

type SegmentGroup = {
  heading: string;
  mappings: DraftExerciseMapping[];
};

function groupBySegment(mappings: DraftExerciseMapping[]): SegmentGroup[] {
  const order: string[] = [];
  const map = new Map<string, DraftExerciseMapping[]>();

  for (const m of mappings) {
    const key = m.segmentHeading ?? "Uncategorized";
    if (!map.has(key)) {
      order.push(key);
      map.set(key, []);
    }
    map.get(key)!.push(m);
  }

  return order.map((heading) => ({ heading, mappings: map.get(heading)! }));
}

/* ─── Card sub-components ─── */

function UnresolvedCard({
  mapping,
  isResolving,
  exercises,
  exerciseSearch,
  loadingExercises,
  actionLoading,
  onSearchChange,
  onStartResolve,
  onSelectExercise,
  onIgnore,
  onCancelResolve,
}: {
  mapping: DraftExerciseMapping;
  isResolving: boolean;
  exercises: AdminExerciseListItem[];
  exerciseSearch: string;
  loadingExercises: boolean;
  actionLoading: boolean;
  onSearchChange: (text: string) => void;
  onStartResolve: () => void;
  onSelectExercise: (exerciseId: string) => void;
  onIgnore: () => void;
  onCancelResolve: () => void;
}) {
  const filteredExercises = exerciseSearch.trim()
    ? exercises.filter(
        (ex) =>
          ex.name.toLowerCase().includes(exerciseSearch.toLowerCase()) ||
          ex.aliases.some((a) =>
            a.toLowerCase().includes(exerciseSearch.toLowerCase()),
          ),
      )
    : exercises;

  return (
    <View style={[styles.card, styles.cardUnresolved]}>
      <Text style={styles.sourceTextBold}>{mapping.sourceText}</Text>
      <Pill label="Unresolved" tone="accent" />
      {mapping.matchMethodLabel ? (
        <Text style={styles.caption}>{mapping.matchMethodLabel}</Text>
      ) : null}

      {isResolving ? (
        <View style={styles.pickerContainer}>
          <RNTextInput
            style={styles.searchInput}
            placeholder="Search exercises..."
            placeholderTextColor={palette.muted}
            value={exerciseSearch}
            onChangeText={onSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {loadingExercises ? (
            <Text style={styles.caption}>Loading exercises...</Text>
          ) : (
            <View style={styles.exerciseList}>
              {filteredExercises.slice(0, 8).map((ex) => (
                <Pressable
                  key={ex.id}
                  style={styles.exerciseOption}
                  onPress={() => onSelectExercise(ex.id)}
                  disabled={actionLoading}
                >
                  <Text style={styles.exerciseOptionName}>{ex.name}</Text>
                  {ex.aliases.length > 0 ? (
                    <Text style={styles.exerciseOptionAliases}>
                      {ex.aliases.join(", ")}
                    </Text>
                  ) : null}
                </Pressable>
              ))}
              {filteredExercises.length === 0 ? (
                <Text style={styles.caption}>No matching exercises</Text>
              ) : null}
            </View>
          )}
          <Button
            label="Cancel"
            variant="ghost"
            fullWidth={false}
            onPress={onCancelResolve}
          />
        </View>
      ) : (
        <View style={styles.actionRow}>
          <Button
            label="Resolve"
            variant="outline"
            fullWidth={false}
            loading={actionLoading}
            onPress={onStartResolve}
          />
          <Button
            label="Ignore"
            variant="outline"
            fullWidth={false}
            loading={actionLoading}
            onPress={onIgnore}
          />
        </View>
      )}
    </View>
  );
}

function ResolvedCard({ mapping }: { mapping: DraftExerciseMapping }) {
  const scoreLabel =
    mapping.matchScore !== null
      ? `${mapping.matchMethodLabel ?? "Match"} (${Math.round(mapping.matchScore * 100)}%)`
      : mapping.matchMethodLabel;

  return (
    <View style={[styles.card, styles.cardResolved]}>
      <Text style={styles.sourceText}>{mapping.sourceText}</Text>
      <View style={styles.arrowRow}>
        <Text style={styles.arrow}>{"\u2192"}</Text>
        <Text style={styles.exerciseName}>{mapping.exerciseName}</Text>
      </View>
      {scoreLabel ? <Text style={styles.caption}>{scoreLabel}</Text> : null}
      <Pill label="Resolved" tone="pine" />
    </View>
  );
}

function IgnoredCard({ mapping }: { mapping: DraftExerciseMapping }) {
  return (
    <View style={[styles.card, styles.cardIgnored]}>
      <Text style={styles.sourceTextIgnored}>{mapping.sourceText}</Text>
      <Pill label="Ignored" tone="muted" />
    </View>
  );
}

function MappingCard({
  mapping,
  isResolving,
  exercises,
  exerciseSearch,
  loadingExercises,
  actionLoading,
  onSearchChange,
  onStartResolve,
  onSelectExercise,
  onIgnore,
  onCancelResolve,
}: {
  mapping: DraftExerciseMapping;
  isResolving: boolean;
  exercises: AdminExerciseListItem[];
  exerciseSearch: string;
  loadingExercises: boolean;
  actionLoading: boolean;
  onSearchChange: (text: string) => void;
  onStartResolve: () => void;
  onSelectExercise: (exerciseId: string) => void;
  onIgnore: () => void;
  onCancelResolve: () => void;
}) {
  if (mapping.isIgnored) return <IgnoredCard mapping={mapping} />;
  if (mapping.isResolved) return <ResolvedCard mapping={mapping} />;
  return (
    <UnresolvedCard
      mapping={mapping}
      isResolving={isResolving}
      exercises={exercises}
      exerciseSearch={exerciseSearch}
      loadingExercises={loadingExercises}
      actionLoading={actionLoading}
      onSearchChange={onSearchChange}
      onStartResolve={onStartResolve}
      onSelectExercise={onSelectExercise}
      onIgnore={onIgnore}
      onCancelResolve={onCancelResolve}
    />
  );
}

/* ─── Screen ─── */

export function DraftExerciseMappingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [mappings, setMappings] = useState<DraftExerciseMapping[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [exercises, setExercises] = useState<AdminExerciseListItem[]>([]);
  const [exerciseSearch, setExerciseSearch] = useState("");
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      setMappings(await fetchDraftExerciseMappings(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load mappings.");
      setMappings([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  async function handleRefresh() {
    if (!id) return;
    setRefreshing(true);
    try {
      const count = await refreshDraftExerciseMappings(id);
      Alert.alert("Mappings refreshed", `${count} mapping${count === 1 ? "" : "s"} processed.`);
      await load();
    } catch (err) {
      Alert.alert("Refresh failed", err instanceof Error ? err.message : "Unable to refresh mappings.");
    } finally {
      setRefreshing(false);
    }
  }

  async function loadExercises() {
    setLoadingExercises(true);
    try {
      const data = await fetchAdminExercises();
      setExercises(data);
    } catch {
      setExercises([]);
    } finally {
      setLoadingExercises(false);
    }
  }

  async function handleResolve(mappingId: string, exerciseId: string) {
    setActionLoading(true);
    try {
      await updateDraftExerciseMapping(mappingId, { status: "resolved", exerciseId });
      setResolvingId(null);
      setExerciseSearch("");
      await load();
    } catch (err) {
      Alert.alert("Failed", err instanceof Error ? err.message : "Could not resolve mapping.");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleIgnore(mappingId: string, sourceText: string) {
    Alert.alert(
      "Ignore Mapping",
      `Ignore "${sourceText}"? This exercise line will be skipped.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Ignore",
          style: "destructive",
          onPress: async () => {
            setActionLoading(true);
            try {
              await updateDraftExerciseMapping(mappingId, { status: "ignored" });
              await load();
            } catch (err) {
              Alert.alert("Failed", err instanceof Error ? err.message : "Could not ignore mapping.");
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  }

  function startResolve(mappingId: string) {
    setResolvingId(mappingId);
    setExerciseSearch("");
    if (exercises.length === 0) {
      void loadExercises();
    }
  }

  const resolvedCount = useMemo(() => mappings.filter((m) => m.isResolved).length, [mappings]);
  const unresolvedCount = useMemo(
    () => mappings.filter((m) => !m.isResolved && !m.isIgnored).length,
    [mappings],
  );
  const ignoredCount = useMemo(() => mappings.filter((m) => m.isIgnored).length, [mappings]);
  const segments = useMemo(() => groupBySegment(mappings), [mappings]);

  if (loading) {
    return <LoadingState label="Loading exercise mappings..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  return (
    <ScreenShell title="Exercise Mappings" subtitle="Review matched exercises">
      {/* Summary pills */}
      <View style={styles.pillRow}>
        <Pill label={`${resolvedCount} resolved`} tone="pine" />
        <Pill label={`${unresolvedCount} unresolved`} tone="accent" />
        <Pill label={`${ignoredCount} ignored`} tone="muted" />
      </View>

      {/* Refresh button */}
      <Button
        label="Refresh Mappings"
        variant="outline"
        loading={refreshing}
        onPress={() => void handleRefresh()}
      />

      {/* Mapping cards grouped by segment */}
      {mappings.length === 0 ? (
        <EmptyState
          title="No mappings"
          message="This draft has no exercise mappings yet. Try refreshing to generate them."
        />
      ) : (
        segments.map((group) => (
          <View key={group.heading} style={styles.segmentGroup}>
            <Text style={styles.segmentHeading}>{group.heading.toUpperCase()}</Text>
            {group.mappings.map((mapping) => (
              <MappingCard
                key={mapping.id}
                mapping={mapping}
                isResolving={resolvingId === mapping.id}
                exercises={exercises}
                exerciseSearch={exerciseSearch}
                loadingExercises={loadingExercises}
                actionLoading={actionLoading}
                onSearchChange={setExerciseSearch}
                onStartResolve={() => startResolve(mapping.id)}
                onSelectExercise={(exerciseId) => void handleResolve(mapping.id, exerciseId)}
                onIgnore={() => void handleIgnore(mapping.id, mapping.sourceText)}
                onCancelResolve={() => {
                  setResolvingId(null);
                  setExerciseSearch("");
                }}
              />
            ))}
          </View>
        ))
      )}
    </ScreenShell>
  );
}

/* ─── Styles ─── */

const styles = StyleSheet.create({
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  segmentGroup: {
    gap: spacing.md,
  },
  segmentHeading: {
    fontSize: 11,
    fontFamily: fonts.bold,
    color: palette.muted,
    letterSpacing: 2,
  },
  card: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    padding: 16,
    gap: spacing.sm,
    borderLeftWidth: 4,
  },
  cardUnresolved: {
    borderLeftColor: palette.accent,
  },
  cardResolved: {
    borderLeftColor: palette.pine,
  },
  cardIgnored: {
    borderLeftColor: palette.line,
  },
  sourceTextBold: {
    ...typography.body,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  sourceText: {
    ...typography.body,
    color: palette.ink,
  },
  sourceTextIgnored: {
    ...typography.body,
    color: palette.muted,
    textDecorationLine: "line-through",
  },
  arrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  arrow: {
    fontSize: 16,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  exerciseName: {
    ...typography.body,
    fontFamily: fonts.bold,
    color: palette.pine,
  },
  caption: {
    ...typography.caption,
    color: palette.muted,
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  pickerContainer: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  searchInput: {
    backgroundColor: palette.canvas,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: fonts.regular,
    color: palette.ink,
  },
  exerciseList: {
    gap: 2,
  },
  exerciseOption: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    gap: 2,
  },
  exerciseOptionName: {
    fontSize: 14,
    fontFamily: fonts.semibold,
    color: palette.ink,
  },
  exerciseOptionAliases: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
});
