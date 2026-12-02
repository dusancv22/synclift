import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/db";
import { titleCase } from "@/utils/format";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type DraftExerciseMappingRow =
  Database["public"]["Functions"]["list_draft_exercise_mappings"]["Returns"][number];

export type DraftExerciseMapping = {
  id: string;
  draftId: string;
  importRunId: string;
  groupId: string;
  segmentType: string | null;
  segmentHeading: string | null;
  segmentIndex: number;
  lineIndex: number;
  sourceText: string;
  normalizedText: string;
  mappingStatus: string;
  mappingStatusLabel: string;
  matchMethod: string | null;
  matchMethodLabel: string | null;
  matchScore: number | null;
  matchedText: string | null;
  exerciseId: string | null;
  exerciseName: string | null;
  exerciseAliases: string[];
  tutorialUrl: string | null;
  description: string | null;
  isResolved: boolean;
  isIgnored: boolean;
};

const devMappingFixtures: DraftExerciseMapping[] = [
  {
    id: "dev-map-1",
    draftId: "dev-ocr-mon",
    importRunId: "dev-import-1",
    groupId: "dev-group-1",
    segmentType: "for_time",
    segmentHeading: "3 Rounds for time:",
    segmentIndex: 1,
    lineIndex: 0,
    sourceText: "800m Team Run",
    normalizedText: "800m team run",
    mappingStatus: "resolved",
    mappingStatusLabel: "Resolved",
    matchMethod: "catalog_match",
    matchMethodLabel: "Catalog Match",
    matchScore: 1,
    matchedText: "Team Run",
    exerciseId: "exercise-run",
    exerciseName: "Running",
    exerciseAliases: ["Run", "Team Run"],
    tutorialUrl: null,
    description: null,
    isResolved: true,
    isIgnored: false,
  },
  {
    id: "dev-map-2",
    draftId: "dev-ocr-mon",
    importRunId: "dev-import-1",
    groupId: "dev-group-1",
    segmentType: "for_time",
    segmentHeading: "3 Rounds for time:",
    segmentIndex: 1,
    lineIndex: 1,
    sourceText: "50 Synchro Abmat Sit Ups",
    normalizedText: "50 synchro abmat sit ups",
    mappingStatus: "resolved",
    mappingStatusLabel: "Resolved",
    matchMethod: "catalog_match",
    matchMethodLabel: "Catalog Match",
    matchScore: 1,
    matchedText: "Synchro Abmat Sit Ups",
    exerciseId: "exercise-abmat",
    exerciseName: "Abmat Sit Ups",
    exerciseAliases: ["Sit Ups", "Synchro Abmat Sit Ups"],
    tutorialUrl: null,
    description: null,
    isResolved: true,
    isIgnored: false,
  },
  {
    id: "dev-map-3",
    draftId: "dev-ocr-thu",
    importRunId: "dev-import-1",
    groupId: "dev-group-1",
    segmentType: "for_time",
    segmentHeading: "21-18-15-12-9-6-3 reps for time:",
    segmentIndex: 2,
    lineIndex: 1,
    sourceText: "Lateral Burpees over the bar",
    normalizedText: "lateral burpees over the bar",
    mappingStatus: "unresolved",
    mappingStatusLabel: "Unresolved",
    matchMethod: "needs_review",
    matchMethodLabel: "Needs Review",
    matchScore: null,
    matchedText: null,
    exerciseId: null,
    exerciseName: null,
    exerciseAliases: [],
    tutorialUrl: null,
    description: null,
    isResolved: false,
    isIgnored: false,
  },
];

function formatMapping(row: DraftExerciseMappingRow): DraftExerciseMapping {
  return {
    id: row.mapping_id,
    draftId: row.draft_id,
    importRunId: row.import_run_id,
    groupId: row.group_id,
    segmentType: row.segment_type,
    segmentHeading: row.segment_heading,
    segmentIndex: Number(row.segment_index),
    lineIndex: Number(row.line_index),
    sourceText: row.source_text,
    normalizedText: row.normalized_text,
    mappingStatus: row.mapping_status,
    mappingStatusLabel: titleCase(row.mapping_status),
    matchMethod: row.match_method,
    matchMethodLabel: row.match_method ? titleCase(row.match_method) : null,
    matchScore: row.match_score === null ? null : Number(row.match_score),
    matchedText: row.matched_text,
    exerciseId: row.exercise_id,
    exerciseName: row.canonical_name,
    exerciseAliases: row.aliases ?? [],
    tutorialUrl: row.tutorial_url,
    description: row.description,
    isResolved: row.mapping_status === "resolved",
    isIgnored: row.mapping_status === "ignored",
  };
}

export async function fetchDraftExerciseMappings(draftId: string) {
  if (devBypassEnabled) {
    return devMappingFixtures.filter((entry) => entry.draftId === draftId);
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("list_draft_exercise_mappings", {
    p_draft_id: draftId,
  });

  if (error) {
    throw error;
  }

  return ((data ?? []) as DraftExerciseMappingRow[]).map(formatMapping);
}

export async function refreshDraftExerciseMappings(draftId: string) {
  if (devBypassEnabled) {
    return devMappingFixtures.filter((entry) => entry.draftId === draftId).length;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("refresh_draft_exercise_mappings", {
    p_draft_id: draftId,
  });

  if (error) {
    throw error;
  }

  return Number(data ?? 0);
}

export async function updateDraftExerciseMapping(
  mappingId: string,
  options: {
    status: "resolved" | "unresolved" | "ignored";
    exerciseId?: string | null;
  },
) {
  if (devBypassEnabled) {
    return mappingId;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("update_draft_exercise_mapping", {
    p_mapping_id: mappingId,
    p_mapping_status: options.status,
    p_exercise_id: options.exerciseId ?? null,
  });

  if (error) {
    throw error;
  }

  return data;
}
