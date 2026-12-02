export type ExerciseCatalogEntry = {
  canonicalName: string;
  aliases: string[];
};

export type ExerciseMatch = {
  canonicalName: string;
  firstMatchPos: number;
  bestMatchLength: number;
};

export function normalizeWorkoutText(inputText: string) {
  return inputText.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function findExerciseMatches(
  sourceText: string,
  exercises: ExerciseCatalogEntry[],
): ExerciseMatch[] {
  const normalizedSource = ` ${normalizeWorkoutText(sourceText)} `;

  return exercises
    .map((exercise) => {
      const candidates = [exercise.canonicalName, ...exercise.aliases]
        .map(normalizeWorkoutText)
        .filter(Boolean);

      const positions = candidates
        .map((candidate) => ({
          position: normalizedSource.indexOf(` ${candidate} `),
          length: candidate.length,
        }))
        .filter((candidate) => candidate.position >= 0);

      if (positions.length === 0) {
        return null;
      }

      return {
        canonicalName: exercise.canonicalName,
        firstMatchPos: Math.min(...positions.map((candidate) => candidate.position)),
        bestMatchLength: Math.max(...positions.map((candidate) => candidate.length)),
      } satisfies ExerciseMatch;
    })
    .filter((entry): entry is ExerciseMatch => Boolean(entry))
    .sort((left, right) => {
      if (left.firstMatchPos !== right.firstMatchPos) {
        return left.firstMatchPos - right.firstMatchPos;
      }

      if (left.bestMatchLength !== right.bestMatchLength) {
        return right.bestMatchLength - left.bestMatchLength;
      }

      return left.canonicalName.localeCompare(right.canonicalName);
    });
}
