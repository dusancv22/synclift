import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import type { Database, Json } from "@/types/db";
import { titleCase } from "@/utils/format";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type ImportRunSummaryRow =
  Database["public"]["Functions"]["list_ocr_import_runs"]["Returns"][number];

type ImportRunDetailRow =
  Database["public"]["Functions"]["get_ocr_import_run_detail"]["Returns"][number];

type ImportRunCounts = {
  drafts: number;
  pending: number;
  approved: number;
  rejected: number;
  published: number;
  mappings: number;
  resolvedMappings: number;
  unresolvedMappings: number;
  ignoredMappings: number;
  unresolvedDrafts: number;
};

export type ImportRunListItem = {
  id: string;
  importModeLabel: string;
  sourceLabel: string;
  parserVersion: string;
  status: string;
  statusLabel: string;
  startedAt: string;
  completedAt: string | null;
  summary: string;
  counts: ImportRunCounts;
};

export type ImportRunDetail = {
  id: string;
  groupId: string;
  importModeLabel: string;
  sourceLabel: string;
  parserVersion: string;
  status: string;
  statusLabel: string;
  startedAt: string;
  completedAt: string | null;
  sourcePayload: Json;
  counts: ImportRunCounts;
};

const devImportFixtures: ImportRunListItem[] = [
  {
    id: "dev-import-1",
    importModeLabel: "Manual Upload Folder",
    sourceLabel: "uploads/story-screenshots/2026-03-09",
    parserVersion: "story-ocr-prototype@1",
    status: "pending_review",
    statusLabel: "Pending Review",
    startedAt: "2026-03-12T21:44:00.000Z",
    completedAt: null,
    summary: "6 drafts | 1 unresolved mapping | 0 published",
    counts: {
      drafts: 6,
      pending: 6,
      approved: 0,
      rejected: 0,
      published: 0,
      mappings: 21,
      resolvedMappings: 20,
      unresolvedMappings: 1,
      ignoredMappings: 0,
      unresolvedDrafts: 1,
    },
  },
  {
    id: "dev-import-2",
    importModeLabel: "Scheduled Automation",
    sourceLabel: "uploads/story-screenshots/2026-03-02",
    parserVersion: "story-ocr-prototype@1",
    status: "processed",
    statusLabel: "Processed",
    startedAt: "2026-03-05T21:40:00.000Z",
    completedAt: "2026-03-05T21:43:00.000Z",
    summary: "6 drafts | 0 unresolved mappings | 6 published",
    counts: {
      drafts: 6,
      pending: 0,
      approved: 6,
      rejected: 0,
      published: 6,
      mappings: 21,
      resolvedMappings: 21,
      unresolvedMappings: 0,
      ignoredMappings: 0,
      unresolvedDrafts: 0,
    },
  },
];

const devImportDetailFixture: ImportRunDetail = {
  id: "dev-import-1",
  groupId: "dev-group-1",
  importModeLabel: "Manual Upload Folder",
  sourceLabel: "uploads/story-screenshots/2026-03-09",
  parserVersion: "story-ocr-prototype@1",
  status: "pending_review",
  statusLabel: "Pending Review",
  startedAt: "2026-03-12T21:44:00.000Z",
  completedAt: null,
  sourcePayload: {
    batch_dir: "uploads/story-screenshots/2026-03-09",
    image_count: 6,
    recognition_mode: "manual_folder",
  },
  counts: {
    drafts: 6,
    pending: 6,
    approved: 0,
    rejected: 0,
    published: 0,
    mappings: 21,
    resolvedMappings: 20,
    unresolvedMappings: 1,
    ignoredMappings: 0,
    unresolvedDrafts: 1,
  },
};

function formatSummary(row: {
  draft_count: number;
  published_count: number;
  unresolved_mapping_count: number;
}) {
  const unresolvedLabel =
    row.unresolved_mapping_count === 1
      ? "1 unresolved mapping"
      : `${row.unresolved_mapping_count} unresolved mappings`;

  return `${row.draft_count} drafts | ${unresolvedLabel} | ${row.published_count} published`;
}

function formatCounts(row: {
  draft_count: number;
  pending_count: number;
  approved_count: number;
  rejected_count: number;
  published_count: number;
  mapping_count: number;
  resolved_mapping_count: number;
  unresolved_mapping_count: number;
  ignored_mapping_count: number;
  unresolved_draft_count: number;
}): ImportRunCounts {
  return {
    drafts: Number(row.draft_count),
    pending: Number(row.pending_count),
    approved: Number(row.approved_count),
    rejected: Number(row.rejected_count),
    published: Number(row.published_count),
    mappings: Number(row.mapping_count),
    resolvedMappings: Number(row.resolved_mapping_count),
    unresolvedMappings: Number(row.unresolved_mapping_count),
    ignoredMappings: Number(row.ignored_mapping_count),
    unresolvedDrafts: Number(row.unresolved_draft_count),
  };
}

function formatImportRunListItem(row: ImportRunSummaryRow): ImportRunListItem {
  const counts = formatCounts({
    draft_count: row.draft_count,
    pending_count: row.pending_count,
    approved_count: row.approved_count,
    rejected_count: row.rejected_count,
    published_count: row.published_count,
    mapping_count: row.mapping_count,
    resolved_mapping_count: row.resolved_mapping_count,
    unresolved_mapping_count: row.unresolved_mapping_count,
    ignored_mapping_count: row.ignored_mapping_count,
    unresolved_draft_count: row.unresolved_draft_count,
  });

  return {
    id: row.import_run_id,
    importModeLabel: titleCase(row.import_mode),
    sourceLabel: row.source_ref ?? "Source unavailable",
    parserVersion: row.parser_version,
    status: row.status,
    statusLabel: titleCase(row.status),
    startedAt: row.started_at,
    completedAt: row.completed_at,
    summary: formatSummary({
      draft_count: counts.drafts,
      published_count: counts.published,
      unresolved_mapping_count: counts.unresolvedMappings,
    }),
    counts,
  };
}

function formatImportRunDetail(row: ImportRunDetailRow): ImportRunDetail {
  return {
    id: row.import_run_id,
    groupId: row.group_id,
    importModeLabel: titleCase(row.import_mode),
    sourceLabel: row.source_ref ?? "Source unavailable",
    parserVersion: row.parser_version,
    status: row.status,
    statusLabel: titleCase(row.status),
    startedAt: row.started_at,
    completedAt: row.completed_at,
    sourcePayload: row.source_payload,
    counts: formatCounts({
      draft_count: row.draft_count,
      pending_count: row.pending_count,
      approved_count: row.approved_count,
      rejected_count: row.rejected_count,
      published_count: row.published_count,
      mapping_count: row.mapping_count,
      resolved_mapping_count: row.resolved_mapping_count,
      unresolved_mapping_count: row.unresolved_mapping_count,
      ignored_mapping_count: row.ignored_mapping_count,
      unresolved_draft_count: row.unresolved_draft_count,
    }),
  };
}

export async function fetchImportRuns(groupId: string) {
  if (devBypassEnabled) {
    return devImportFixtures;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("list_ocr_import_runs", {
    p_group_id: groupId,
  });

  if (error) {
    throw error;
  }

  return ((data ?? []) as ImportRunSummaryRow[]).map(formatImportRunListItem);
}

export async function fetchImportRunDetail(importRunId: string) {
  if (devBypassEnabled) {
    return devImportDetailFixture.id === importRunId
      ? devImportDetailFixture
      : null;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("get_ocr_import_run_detail", {
    p_import_run_id: importRunId,
  });

  if (error) {
    throw error;
  }

  const row = ((data ?? []) as ImportRunDetailRow[])[0];
  return row ? formatImportRunDetail(row) : null;
}
