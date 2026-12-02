import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";
import type { Database, Json } from "@/types/db";
import { titleCase } from "@/utils/format";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

type AdminActivityRow =
  Database["public"]["Functions"]["list_admin_activity_events"]["Returns"][number];

type EntityAdminActivityRow =
  Database["public"]["Functions"]["list_entity_admin_activity"]["Returns"][number];

export type AdminActivityEvent = {
  id: string;
  groupId: string;
  actorProfileId: string | null;
  actorDisplayName: string;
  actorEmail: string | null;
  eventType: string;
  eventLabel: string;
  entityType: string;
  entityLabel: string;
  entityId: string | null;
  payload: Json;
  createdAt: string;
};

const devActivityFixtures: AdminActivityEvent[] = [
  {
    id: "activity-1",
    groupId: "dev-group-1",
    actorProfileId: "dev-admin",
    actorDisplayName: "Dev Admin",
    actorEmail: "dev-admin@synclift.local",
    eventType: "draft_published",
    eventLabel: "Draft Published",
    entityType: "workout_draft",
    entityLabel: "Workout Draft",
    entityId: "draft-1",
    payload: {
      published_workout_id: "workout-1",
      import_run_id: "import-1",
      linked_exercise_count: 4,
    },
    createdAt: "2026-03-14T10:15:00.000Z",
  },
  {
    id: "activity-2",
    groupId: "dev-group-1",
    actorProfileId: "dev-admin",
    actorDisplayName: "Dev Admin",
    actorEmail: "dev-admin@synclift.local",
    eventType: "member_role_updated",
    eventLabel: "Member Role Updated",
    entityType: "group_member",
    entityLabel: "Group Member",
    entityId: "member-2",
    payload: {
      previous_role: "member",
      next_role: "admin",
      previous_status: "active",
    },
    createdAt: "2026-03-14T09:40:00.000Z",
  },
];

function formatAdminActivityEvent(
  row: AdminActivityRow | EntityAdminActivityRow,
): AdminActivityEvent {
  return {
    id: row.event_id,
    groupId: row.group_id,
    actorProfileId: row.actor_profile_id,
    actorDisplayName:
      row.actor_display_name ?? row.actor_email ?? "Unknown admin",
    actorEmail: row.actor_email,
    eventType: row.event_type,
    eventLabel: titleCase(row.event_type),
    entityType: row.entity_type,
    entityLabel: titleCase(row.entity_type),
    entityId: row.entity_id,
    payload: row.payload,
    createdAt: row.created_at,
  };
}

export async function fetchAdminActivity(
  groupId: string,
  limit = 50,
  before?: string | null,
) {
  if (devBypassEnabled) {
    return devActivityFixtures.filter(
      (event) => !before || event.createdAt < before,
    ).slice(0, limit);
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("list_admin_activity_events", {
    p_group_id: groupId,
    p_limit: limit,
    p_before: before ?? null,
  });

  if (error) {
    throw error;
  }

  return ((data ?? []) as AdminActivityRow[]).map(formatAdminActivityEvent);
}

export async function fetchEntityAdminActivity(
  groupId: string,
  entityType: string,
  entityId: string,
  limit = 20,
) {
  if (devBypassEnabled) {
    return devActivityFixtures
      .filter(
        (event) =>
          event.groupId === groupId &&
          event.entityType === entityType &&
          event.entityId === entityId,
      )
      .slice(0, limit);
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("list_entity_admin_activity", {
    p_group_id: groupId,
    p_entity_type: entityType,
    p_entity_id: entityId,
    p_limit: limit,
  });

  if (error) {
    throw error;
  }

  return ((data ?? []) as EntityAdminActivityRow[]).map(
    formatAdminActivityEvent,
  );
}
