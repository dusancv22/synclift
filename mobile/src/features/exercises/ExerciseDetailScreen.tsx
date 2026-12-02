import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";

import { Pill, ScreenShell, SectionCard } from "@/components/ui/ScreenShell";
import { fonts, palette } from "@/constants/theme";
import { useExerciseDetail } from "@/features/exercises/exercise-data";
import { YouTubeEmbed } from "@/features/exercises/YouTubeEmbed";

function extractYoutubeId(url: string): string | null {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/))([a-zA-Z0-9_-]{11})/,
  );
  return match?.[1] ?? null;
}

/** On web we use a plain iframe; on native we lazy-load react-native-youtube-iframe. */
export function ExerciseDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const exerciseId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { error, exercise, loading, reload } = useExerciseDetail(exerciseId);

  if (loading) {
    return (
      <ScreenShell title="Loading exercise" subtitle="Fetching the canonical exercise record from Supabase.">
        <SectionCard title="Please wait">
          <Text style={styles.bodyText}>Exercise detail now reads the real exercise catalog instead of the mock dataset.</Text>
        </SectionCard>
      </ScreenShell>
    );
  }

  if (error) {
    return (
      <ScreenShell title="Exercise unavailable" subtitle="The requested exercise could not be loaded right now.">
        <SectionCard title="Fetch error">
          <Text style={styles.bodyText}>{error}</Text>
          <Pressable onPress={() => void reload()} style={styles.retryButton}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </SectionCard>
      </ScreenShell>
    );
  }

  if (!exercise) {
    return (
      <ScreenShell title="Exercise not found" subtitle="The requested exercise id is not visible in the current exercise catalog.">
        <SectionCard title="Catalog note">
          <Text style={styles.bodyText}>If this exercise should exist, try reopening the workout detail screen and refreshing your session.</Text>
        </SectionCard>
      </ScreenShell>
    );
  }

  const videoId = exercise.tutorialUrl
    ? extractYoutubeId(exercise.tutorialUrl)
    : null;

  return (
    <ScreenShell title={exercise.name} subtitle="Exercise tutorial & technique cues">
      {/* YouTube tutorial video */}
      {videoId ? (
        <YouTubeEmbed videoId={videoId} />
      ) : (
        <SectionCard title="Tutorial" tone="pine">
          <Text style={styles.heroText}>
            No video tutorial is linked to this exercise yet.
          </Text>
        </SectionCard>
      )}

      {/* Technique cues */}
      <SectionCard title="Technique cues">
        <Text style={styles.bodyText}>{exercise.description}</Text>
      </SectionCard>

      {/* Aliases */}
      {exercise.aliases.length > 0 ? (
        <SectionCard title="Known aliases">
          <View style={styles.aliasWrap}>
            {exercise.aliases.map((alias) => (
              <Pill key={alias} label={alias} tone="soft" />
            ))}
          </View>
        </SectionCard>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  heroText: {
    color: palette.paper,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: fonts.regular,
  },
  bodyText: {
    color: palette.ink,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: fonts.regular,
  },
  aliasWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  retryButton: {
    alignSelf: "flex-start",
    backgroundColor: palette.accent,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  retryButtonText: {
    color: palette.paper,
    fontSize: 14,
    fontFamily: fonts.extrabold,
  },
});
