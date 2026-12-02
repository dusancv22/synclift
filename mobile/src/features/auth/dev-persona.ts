import { Platform } from "react-native";

export type DevPersonaKey = "admin" | "member";

export type DevPersona = {
  key: DevPersonaKey;
  id: string;
  email: string;
  displayName: string;
  isAdmin: boolean;
  avatarUrl: string | null;
};

export const DEV_PERSONA_STORAGE_KEY = "synclift.devPersona";

export const DEV_PERSONAS: Record<DevPersonaKey, DevPersona> = {
  admin: {
    key: "admin",
    id: "11111111-1111-4111-8111-111111111111",
    email: "admin@synclift.local",
    displayName: "Dev Admin",
    isAdmin: true,
    avatarUrl: null,
  },
  member: {
    key: "member",
    id: "22222222-2222-4222-8222-222222222222",
    email: "member@synclift.local",
    displayName: "Dev Member",
    isAdmin: false,
    avatarUrl: null,
  },
};

export function resolveDevPersonaKey(
  queryValue: string | null | undefined,
  storedValue: string | null | undefined,
): DevPersonaKey {
  if (queryValue === "admin" || queryValue === "member") {
    return queryValue;
  }

  if (storedValue === "admin" || storedValue === "member") {
    return storedValue;
  }

  return "admin";
}

export function getInitialDevPersonaKey(): DevPersonaKey {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return "admin";
  }

  const params = new URLSearchParams(window.location.search);
  const queryValue = params.get("devUser");
  const storedValue = window.localStorage.getItem(DEV_PERSONA_STORAGE_KEY);
  const resolved = resolveDevPersonaKey(queryValue, storedValue);

  if (storedValue !== resolved) {
    window.localStorage.setItem(DEV_PERSONA_STORAGE_KEY, resolved);
  }

  return resolved;
}

export function persistDevPersonaKey(nextKey: DevPersonaKey) {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(DEV_PERSONA_STORAGE_KEY, nextKey);
}
