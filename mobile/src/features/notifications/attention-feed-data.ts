import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/db";
import { titleCase } from "@/utils/format";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type AdminAttentionRow =
  Database["public"]["Functions"]["get_admin_attention_feed"]["Returns"][number];

type MemberAttentionRow =
  Database["public"]["Functions"]["get_member_attention_feed"]["Returns"][number];

export type AttentionFeedItem = {
  key: string;
  severity: string;
  severityLabel: string;
  kind: string;
  kindLabel: string;
  title: string;
  message: string;
  href: string;
  entityType: string;
  entityLabel: string;
  entityId: string | null;
  createdAt: string;
};

const devAdminAttentionFixtures: AttentionFeedItem[] = [
  {
    key: "pending-drafts",
    severity: "warning",
    severityLabel: "Warning",
    kind: "ocr_review",
    kindLabel: "Ocr Review",
    title: "Draft review queue needs attention",
    message: "6 drafts still need review before they can be published.",
    href: "/admin/review-ocr/dev-draft-1",
    entityType: "workout_draft",
    entityLabel: "Workout Draft",
    entityId: "dev-draft-1",
    createdAt: "2026-03-14T09:15:00.000Z",
  },
  {
    key: "unresolved-mappings",
    severity: "danger",
    severityLabel: "Danger",
    kind: "exercise_mapping",
    kindLabel: "Exercise Mapping",
    title: "Exercise mappings need review",
    message: "1 unresolved mapping remains across 1 draft.",
    href: "/admin/mappings/dev-draft-4",
    entityType: "workout_draft",
    entityLabel: "Workout Draft",
    entityId: "dev-draft-4",
    createdAt: "2026-03-14T08:30:00.000Z",
  },
];

const devMemberAttentionFixtures: AttentionFeedItem[] = [
  {
    key: "workouts-live",
    severity: "success",
    severityLabel: "Success",
    kind: "workout_publish",
    kindLabel: "Workout Publish",
    title: "Ponedeljak",
    message: "There are 4 published workouts ready for you this week.",
    href: "/workout/dev-wod-mon",
    entityType: "workout",
    entityLabel: "Workout",
    entityId: "dev-wod-mon",
    createdAt: "2026-03-14T07:45:00.000Z",
  },
  {
    key: "weekly-progress",
    severity: "success",
    severityLabel: "Success",
    kind: "progress",
    kindLabel: "Progress",
    title: "Your weekly progress is moving",
    message: "You have logged 2 results this week.",
    href: "/result",
    entityType: "result_entry",
    entityLabel: "Result Entry",
    entityId: null,
    createdAt: "2026-03-14T07:00:00.000Z",
  },
];

function formatAttentionItem(
  row: AdminAttentionRow | MemberAttentionRow,
): AttentionFeedItem {
  return {
    key: row.item_key,
    severity: row.severity,
    severityLabel: titleCase(row.severity),
    kind: row.kind,
    kindLabel: titleCase(row.kind),
    title: row.title,
    message: row.message,
    href: row.href,
    entityType: row.entity_type,
    entityLabel: titleCase(row.entity_type),
    entityId: row.entity_id,
    createdAt: row.created_at,
  };
}

export async function fetchAdminAttentionFeed(groupId: string) {
  if (devBypassEnabled) {
    return devAdminAttentionFixtures;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("get_admin_attention_feed", {
    p_group_id: groupId,
  });

  if (error) {
    throw error;
  }

  return ((data ?? []) as AdminAttentionRow[]).map(formatAttentionItem);
}

export async function fetchMemberAttentionFeed(groupId?: string | null) {
  if (devBypassEnabled) {
    return devMemberAttentionFixtures;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("get_member_attention_feed", {
    p_group_id: groupId ?? null,
  });

  if (error) {
    throw error;
  }

  return ((data ?? []) as MemberAttentionRow[]).map(formatAttentionItem);
}
