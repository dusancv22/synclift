import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

const DEV_GROUP_ID = "dev-group-1";

export async function fetchPrimaryGroupId() {
  if (devBypassEnabled) {
    return DEV_GROUP_ID;
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("get_primary_group_id_for_profile");

  if (error) {
    throw error;
  }

  const row = Array.isArray(data) ? data[0] : null;
  const groupId =
    row && typeof row === "object" && row !== null && typeof row.group_id === "string"
      ? row.group_id
      : null;

  return groupId;
}

export async function requirePrimaryGroupId() {
  const groupId = await fetchPrimaryGroupId();

  if (!groupId) {
    throw new Error("No active group was found for this profile.");
  }

  return groupId;
}
