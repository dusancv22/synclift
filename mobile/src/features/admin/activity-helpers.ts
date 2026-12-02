import { palette } from "@/constants/theme";
import type { AdminActivityEvent } from "@/features/admin/admin-activity-data";
import type { Json } from "@/types/db";

/** Safe accessor for Json payload fields. */
export function payloadStr(payload: Json, key: string): string | undefined {
  if (
    payload != null &&
    typeof payload === "object" &&
    !Array.isArray(payload)
  ) {
    const val = (payload as Record<string, Json | undefined>)[key];
    if (typeof val === "string") return val;
    if (typeof val === "number" || typeof val === "boolean") return String(val);
  }
  return undefined;
}

export const EVENT_DESCRIPTIONS: Record<string, string> = {
  draft_published: "Published OCR draft",
  draft_reviewed: "Reviewed OCR draft",
  draft_mapping_updated: "Updated draft mapping",
  draft_mappings_refreshed: "Refreshed mappings",
  workout_created: "Created workout",
  workout_updated: "Updated workout",
  workout_status_changed: "Changed workout status",
  exercise_created: "Created exercise",
  exercise_updated: "Updated exercise",
  exercise_status_changed: "Changed exercise status",
  member_role_updated: "Changed member role",
  member_status_updated: "Updated member status",
};

export function describeEvent(event: AdminActivityEvent): string {
  return EVENT_DESCRIPTIONS[event.eventType] ?? event.eventLabel;
}

export function summarizePayload(event: AdminActivityEvent): string | null {
  const p = event.payload;

  switch (event.eventType) {
    case "workout_created":
    case "workout_updated":
      return payloadStr(p, "title") ?? null;

    case "workout_status_changed": {
      const prev = payloadStr(p, "previous_status");
      const next = payloadStr(p, "status");
      if (prev && next) return `${prev} \u2192 ${next}`;
      return next ?? null;
    }

    case "exercise_created":
    case "exercise_updated":
      return payloadStr(p, "canonical_name") ?? null;

    case "exercise_status_changed": {
      const prev = payloadStr(p, "previous_status");
      const next = payloadStr(p, "status");
      if (prev && next) return `${prev} \u2192 ${next}`;
      return next ?? null;
    }

    case "draft_published":
      return "Published to workout";

    case "draft_reviewed":
      return payloadStr(p, "review_status") ?? null;

    case "draft_mappings_refreshed":
      return payloadStr(p, "refreshed_count")
        ? `${payloadStr(p, "refreshed_count")} mappings`
        : null;

    case "draft_mapping_updated": {
      const source = payloadStr(p, "source_text");
      const status = payloadStr(p, "mapping_status");
      if (source && status) return `${source} (${status})`;
      return source ?? null;
    }

    case "member_role_updated": {
      const prev = payloadStr(p, "previous_role");
      const next = payloadStr(p, "next_role");
      if (prev && next) return `${prev} \u2192 ${next}`;
      return null;
    }

    case "member_status_updated": {
      const prev = payloadStr(p, "previous_status");
      const next = payloadStr(p, "next_status");
      if (prev && next) return `${prev} \u2192 ${next}`;
      return null;
    }

    default:
      return null;
  }
}

export function indicatorColor(event: AdminActivityEvent): string {
  if (event.eventType === "member_status_updated") {
    const nextStatus = payloadStr(event.payload, "next_status");
    if (nextStatus === "inactive") return palette.danger;
  }
  if (event.eventType === "workout_status_changed") {
    const status = payloadStr(event.payload, "status");
    if (status === "archived") return palette.muted;
  }

  if (
    event.entityType === "workout" ||
    event.eventType.startsWith("workout_")
  ) {
    return palette.accent;
  }
  if (
    event.entityType === "exercise" ||
    event.eventType.startsWith("exercise_")
  ) {
    return palette.pine;
  }
  if (
    event.entityType === "workout_draft" ||
    event.eventType.startsWith("draft_")
  ) {
    return palette.gold;
  }
  if (
    event.entityType === "group_member" ||
    event.eventType.startsWith("member_")
  ) {
    return palette.sky;
  }

  return palette.muted;
}

export function formatRelativeTimestamp(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  const diffHrs = Math.floor(diffMs / 3_600_000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHrs < 24) return `${diffHrs}h ago`;

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate()
  ) {
    return "Yesterday";
  }

  const diffDays = Math.floor(diffMs / 86_400_000);
  if (diffDays < 7) {
    return date.toLocaleDateString("en-US", { weekday: "long" });
  }

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
