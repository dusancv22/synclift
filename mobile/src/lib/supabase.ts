import { AppState, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, processLock } from "@supabase/supabase-js";
import "react-native-url-polyfill/auto";

import { env, hasSupabaseEnv } from "@/lib/env";
import type { Database } from "@/types/db";

const authOptions = {
  ...(Platform.OS !== "web" ? { storage: AsyncStorage } : {}),
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: false,
  lock: processLock
};

export const supabase = hasSupabaseEnv
  ? createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
      auth: authOptions
    })
  : null;

export const supabaseConfig = {
  url: env.supabaseUrl,
  anonKey: env.supabaseAnonKey,
  configured: hasSupabaseEnv
} as const;

if (supabase && Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
