/**
 * What the magic-link callback screen (`app/auth/callback.tsx`) should show.
 * - "signed-in": a session exists and its profile is loaded, continue into the app
 * - "failed": the link was rejected (expired, already used, invalid), reported by AuthProvider or in the URL
 * - "no-link": the screen was opened without sign-in parameters, go to sign-in
 * - "pending": still restoring the session, exchanging the link's tokens or loading the profile
 */
export type AuthCallbackState = "pending" | "signed-in" | "failed" | "no-link";

type AuthCallbackInput = {
  initialized: boolean;
  hasSession: boolean;
  /** False until AuthProvider has loaded the signed-in user's profile (needed to pick onboarding or the feed). */
  hasProfile: boolean;
  lastError: string | null;
  /** The URL the app was opened with, or null while it is still being read. */
  url: string | null;
};

const CALLBACK_PARAM_PATTERN = /[?#&](access_token|refresh_token|error|error_code)=/;

/** True when a URL carries Supabase magic-link tokens or an auth error, in its query or fragment. */
export function hasAuthCallbackParams(url: string): boolean {
  return CALLBACK_PARAM_PATTERN.test(url);
}

/**
 * The error Supabase put in a callback URL (for example an expired or already used link), or null.
 * Supabase sends `error`, `error_code` and `error_description` in the fragment or the query.
 */
export function getAuthCallbackError(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const params = new URLSearchParams(parsed.search);
  new URLSearchParams(parsed.hash.replace(/^#/, "")).forEach((value, key) => params.set(key, value));

  if (!params.has("error") && !params.has("error_code")) {
    return null;
  }

  return params.get("error_description") || params.get("error_code") || params.get("error");
}

export function resolveAuthCallbackState({ initialized, hasSession, hasProfile, lastError, url }: AuthCallbackInput): AuthCallbackState {
  if (hasSession) {
    return hasProfile ? "signed-in" : "pending";
  }

  if (!initialized) {
    return "pending";
  }

  if (lastError || (url !== null && getAuthCallbackError(url))) {
    return "failed";
  }

  if (url === null) {
    return "pending";
  }

  return hasAuthCallbackParams(url) ? "pending" : "no-link";
}
