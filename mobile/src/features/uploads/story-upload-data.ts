import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

const DEV_BATCHES_STORAGE_KEY = "synclift:dev-story-upload-batches";
const DEV_POLICY_STORAGE_KEY = "synclift:dev-story-upload-policy";

export type StoryUploadPolicy = "admins_only" | "members_can_upload";

export type StoryUploadFileInput = {
  storagePath: string;
  originalName: string;
  mimeType: string | null;
  byteSize: number | null;
  dayHint: string;
  sortOrder: number;
};

export type StoryUploadBatchSummary = {
  id: string;
  targetWeekStart: string;
  status: "draft" | "uploaded" | "processing" | "processed" | "failed";
  uploadCount: number;
  notes: string | null;
  linkedImportRunId: string | null;
  createdAt: string;
  uploaderLabel: string;
};

type StoryUploadBatchRow = {
  id: string;
  target_week_start: string;
  status: StoryUploadBatchSummary["status"];
  upload_count: number;
  notes: string | null;
  linked_import_run_id: string | null;
  created_at: string;
  uploaded_profile:
    | {
        display_name: string | null;
        email: string | null;
      }
    | null
    | Array<{
        display_name: string | null;
        email: string | null;
      }>;
};

type DevBatchRecord = StoryUploadBatchSummary;

const devBatchFixtures: DevBatchRecord[] = [
  {
    id: "dev-story-batch-processed",
    targetWeekStart: "2026-03-09",
    status: "processed",
    uploadCount: 6,
    notes: "Uploaded by a member for the weekly workout import.",
    linkedImportRunId: "import-run-processed",
    createdAt: "2026-03-13T18:30:00.000Z",
    uploaderLabel: "Dev Admin",
  },
  {
    id: "dev-story-batch-uploaded",
    targetWeekStart: "2026-03-16",
    status: "uploaded",
    uploadCount: 6,
    notes: "Ready for OCR processing.",
    linkedImportRunId: null,
    createdAt: "2026-03-15T08:10:00.000Z",
    uploaderLabel: "Dev Member",
  },
];

function readDevBatches() {
  if (!devBypassEnabled || typeof window === "undefined") {
    return [...devBatchFixtures];
  }

  const raw = window.localStorage.getItem(DEV_BATCHES_STORAGE_KEY);
  if (!raw) {
    window.localStorage.setItem(
      DEV_BATCHES_STORAGE_KEY,
      JSON.stringify(devBatchFixtures),
    );
    return [...devBatchFixtures];
  }

  try {
    return JSON.parse(raw) as DevBatchRecord[];
  } catch {
    window.localStorage.setItem(
      DEV_BATCHES_STORAGE_KEY,
      JSON.stringify(devBatchFixtures),
    );
    return [...devBatchFixtures];
  }
}

function writeDevBatches(next: DevBatchRecord[]) {
  if (!devBypassEnabled || typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(DEV_BATCHES_STORAGE_KEY, JSON.stringify(next));
}

function readDevPolicy(): StoryUploadPolicy {
  if (!devBypassEnabled || typeof window === "undefined") {
    return "members_can_upload";
  }

  const raw = window.localStorage.getItem(DEV_POLICY_STORAGE_KEY);
  if (raw === "admins_only" || raw === "members_can_upload") {
    return raw;
  }

  window.localStorage.setItem(DEV_POLICY_STORAGE_KEY, "members_can_upload");
  return "members_can_upload";
}

function writeDevPolicy(next: StoryUploadPolicy) {
  if (!devBypassEnabled || typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(DEV_POLICY_STORAGE_KEY, next);
}

function getUploaderLabel(value: StoryUploadBatchRow["uploaded_profile"]) {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate) {
    return "Unknown uploader";
  }

  return candidate.display_name ?? candidate.email ?? "Unknown uploader";
}

function formatBatch(row: StoryUploadBatchRow): StoryUploadBatchSummary {
  return {
    id: row.id,
    targetWeekStart: row.target_week_start,
    status: row.status,
    uploadCount: row.upload_count,
    notes: row.notes,
    linkedImportRunId: row.linked_import_run_id,
    createdAt: row.created_at,
    uploaderLabel: getUploaderLabel(row.uploaded_profile),
  };
}

export async function fetchStoryUploadPolicy(
  groupId: string,
): Promise<StoryUploadPolicy> {
  if (devBypassEnabled) {
    return readDevPolicy();
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase
    .from("groups")
    .select("story_upload_policy")
    .eq("id", groupId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data?.story_upload_policy as StoryUploadPolicy | undefined) ?? "members_can_upload";
}

export async function updateStoryUploadPolicy(
  groupId: string,
  nextPolicy: StoryUploadPolicy,
) {
  if (devBypassEnabled) {
    writeDevPolicy(nextPolicy);
    return nextPolicy;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("set_group_story_upload_policy", {
    p_group_id: groupId,
    p_policy: nextPolicy,
  });

  if (error) {
    throw error;
  }

  return data as StoryUploadPolicy;
}

export async function fetchStoryUploadBatches(
  groupId: string,
): Promise<StoryUploadBatchSummary[]> {
  if (devBypassEnabled) {
    return readDevBatches().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase
    .from("story_upload_batches")
    .select(
      `
        id,
        target_week_start,
        status,
        upload_count,
        notes,
        linked_import_run_id,
        created_at,
        uploaded_profile:profiles!story_upload_batches_uploaded_by_fkey (
          display_name,
          email
        )
      `,
    )
    .eq("group_id", groupId)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    throw error;
  }

  return ((data ?? []) as StoryUploadBatchRow[]).map(formatBatch);
}

export async function createStoryUploadBatch(
  groupId: string,
  targetWeekStart: string,
  notes?: string | null,
) {
  if (devBypassEnabled) {
    const nextBatch: DevBatchRecord = {
      id: `dev-story-batch-${Date.now()}`,
      targetWeekStart,
      status: "draft",
      uploadCount: 0,
      notes: notes?.trim() ? notes.trim() : null,
      linkedImportRunId: null,
      createdAt: new Date().toISOString(),
      uploaderLabel: "Dev User",
    };
    const next = [nextBatch, ...readDevBatches()];
    writeDevBatches(next);
    return nextBatch.id;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("create_story_upload_batch", {
    p_group_id: groupId,
    p_target_week_start: targetWeekStart,
    p_notes: notes?.trim() ? notes.trim() : null,
  });

  if (error) {
    throw error;
  }

  return data as string;
}

export async function finalizeStoryUploadBatch(
  batchId: string,
  files: StoryUploadFileInput[],
) {
  if (devBypassEnabled) {
    const next: StoryUploadBatchSummary[] = readDevBatches().map((batch) =>
      batch.id === batchId
        ? {
            ...batch,
            status: "uploaded" as const,
            uploadCount: files.length,
          }
        : batch,
    );
    writeDevBatches(next);
    return batchId;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const payload = files.map((file) => ({
    storage_path: file.storagePath,
    original_name: file.originalName,
    mime_type: file.mimeType,
    byte_size: file.byteSize,
    day_hint: file.dayHint,
    sort_order: file.sortOrder,
  }));

  const { data, error } = await supabase.rpc("finalize_story_upload_batch", {
    p_batch_id: batchId,
    p_files: payload,
  });

  if (error) {
    throw error;
  }

  return data as string;
}
