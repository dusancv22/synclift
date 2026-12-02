import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";

import { ScreenShell, SectionCard, Pill } from "@/components/ui/ScreenShell";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { fonts, palette, spacing, radii, typography } from "@/constants/theme";
import {
  fetchAdminExercises,
  type AdminExerciseListItem,
} from "@/features/exercises/admin-exercise-data";

type StatusFilter = "all" | "published" | "draft";

const SEGMENTS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "draft", label: "Draft" },
];

const MAX_ALIAS_PREVIEW = 3;

export function AdminExercisesScreen() {
  const router = useRouter();

  const [exercises, setExercises] = useState<AdminExerciseListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<StatusFilter>("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminExercises();
      setExercises(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load exercises.",
      );
      setExercises([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      return undefined;
    }, [load]),
  );

  /* ── Derived counts ── */

  const publishedCount = useMemo(
    () => exercises.filter((e) => e.status === "published").length,
    [exercises],
  );

  const draftCount = useMemo(
    () => exercises.filter((e) => e.status === "draft").length,
    [exercises],
  );

  /* ── Filtered + searched list ── */

  const filteredExercises = useMemo(() => {
    let list = exercises;

    if (activeFilter !== "all") {
      list = list.filter((e) => e.status === activeFilter);
    }

    if (search.trim().length > 0) {
      const query = search.trim().toLocaleLowerCase();
      list = list.filter((e) => {
        if (e.name.toLocaleLowerCase().includes(query)) return true;
        return e.aliases.some((alias) =>
          alias.toLocaleLowerCase().includes(query),
        );
      });
    }

    return list;
  }, [exercises, activeFilter, search]);

  const isSearchActive = search.trim().length > 0;

  /* ── Loading / Error states ── */

  if (loading) {
    return <LoadingState label="Loading exercise library..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  return (
    <ScreenShell title="Exercise Library" subtitle="Manage canonical exercises">
      {/* Stats hero */}
      <SectionCard title="Library overview" tone="pine">
        <View style={styles.statsRow}>
          <Pill label={`${publishedCount} published`} tone="pine" />
          <Pill label={`${draftCount} draft`} tone="gold" />
        </View>
      </SectionCard>

      {/* Create button */}
      <Button
        label="Create Exercise"
        variant="secondary"
        onPress={() => router.push("/admin/exercises/new" as any)}
      />

      {/* Search bar */}
      <View style={styles.searchContainer}>
        <RNTextInput
          style={styles.searchInput}
          placeholder="Search by name or alias..."
          placeholderTextColor={palette.muted}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {isSearchActive ? (
          <Pressable
            style={styles.clearButton}
            onPress={() => setSearch("")}
            hitSlop={8}
          >
            <Text style={styles.clearButtonText}>Clear</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Filter segments */}
      <View style={styles.segmentRow}>
        {SEGMENTS.map((segment) => {
          const isActive = activeFilter === segment.key;
          return (
            <Pressable
              key={segment.key}
              style={[
                styles.segmentButton,
                isActive ? styles.segmentActive : styles.segmentInactive,
              ]}
              onPress={() => setActiveFilter(segment.key)}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  isActive
                    ? styles.segmentLabelActive
                    : styles.segmentLabelInactive,
                ]}
              >
                {segment.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Result count when filtering */}
      {isSearchActive ? (
        <Text style={styles.resultCount}>
          {filteredExercises.length}{" "}
          {filteredExercises.length === 1 ? "result" : "results"}
        </Text>
      ) : null}

      {/* Exercise list */}
      {filteredExercises.length === 0 ? (
        <EmptyState
          title={isSearchActive ? "No matches" : "No exercises yet"}
          message={
            isSearchActive
              ? "Try a different search term or filter."
              : "Create an exercise and it will appear here."
          }
        />
      ) : (
        <View style={styles.list}>
          {filteredExercises.map((exercise) => (
            <Pressable
              key={exercise.id}
              style={({ pressed }) => [
                styles.exerciseCard,
                pressed && styles.cardPressed,
              ]}
              onPress={() =>
                router.push(`/admin/exercises/${exercise.id}` as any)
              }
            >
              <View style={styles.cardHeader}>
                <Text style={styles.exerciseName} numberOfLines={1}>
                  {exercise.name}
                </Text>
                <Pill
                  label={exercise.statusLabel}
                  tone={exercise.status === "published" ? "pine" : "soft"}
                />
              </View>

              {exercise.aliases.length > 0 ? (
                <Text style={styles.aliasText} numberOfLines={1}>
                  {exercise.aliases.slice(0, MAX_ALIAS_PREVIEW).join(", ")}
                  {exercise.aliases.length > MAX_ALIAS_PREVIEW ? " ..." : ""}
                </Text>
              ) : null}

              {exercise.tutorialUrl ? (
                <View style={styles.tutorialRow}>
                  <Text style={styles.tutorialIcon}>▶</Text>
                  <Text style={styles.tutorialLabel}>Tutorial available</Text>
                </View>
              ) : null}
            </Pressable>
          ))}
        </View>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  /* Stats */
  statsRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },

  /* Search */
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: palette.ink,
    paddingVertical: spacing.md,
  },
  clearButton: {
    paddingLeft: spacing.sm,
  },
  clearButtonText: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: palette.accent,
  },

  /* Segments */
  segmentRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
    alignItems: "center",
  },
  segmentActive: {
    backgroundColor: palette.accent,
  },
  segmentInactive: {
    backgroundColor: palette.paper,
  },
  segmentLabel: {
    fontSize: 13,
    fontFamily: fonts.semibold,
  },
  segmentLabelActive: {
    color: "#FFFFFF",
  },
  segmentLabelInactive: {
    color: palette.muted,
  },

  /* Result count */
  resultCount: {
    ...typography.caption,
    color: palette.muted,
  },

  /* List */
  list: {
    gap: spacing.md,
  },

  /* Exercise card */
  exerciseCard: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardPressed: {
    opacity: 0.85,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  exerciseName: {
    flex: 1,
    fontSize: 16,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  aliasText: {
    ...typography.caption,
    color: palette.muted,
  },
  tutorialRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  tutorialIcon: {
    fontSize: 10,
    fontFamily: fonts.bold,
    color: palette.sky,
  },
  tutorialLabel: {
    fontSize: 12,
    fontFamily: fonts.medium,
    color: palette.sky,
  },
});
