import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

export type UpdateCurrentProfilePayload = {
  displayName?: string | null;
};

export async function updateCurrentProfile(
  payload: UpdateCurrentProfilePayload,
) {
  if (devBypassEnabled) {
    return "dev-bypass-user";
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("update_current_profile", {
    p_display_name: payload.displayName ?? null,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function setCurrentProfileAvatar(avatarUrl: string | null) {
  if (devBypassEnabled) {
    return "dev-bypass-user";
  }

  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase.rpc("set_current_profile_avatar", {
    p_avatar_url: avatarUrl,
  });

  if (error) {
    throw error;
  }

  return data;
}
