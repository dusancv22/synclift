import { describe, expect, it } from "vitest";

import { getAuthCallbackError, hasAuthCallbackParams, resolveAuthCallbackState } from "./auth-callback";

const tokenUrl =
  "http://localhost:8081/auth/callback#access_token=abc&expires_in=3600&refresh_token=def&token_type=bearer&type=magiclink";
const errorUrl =
  "http://localhost:8081/auth/callback#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired";
const bareUrl = "http://localhost:8081/auth/callback";

describe("hasAuthCallbackParams", () => {
  it("detects tokens in the URL fragment", () => {
    expect(hasAuthCallbackParams(tokenUrl)).toBe(true);
  });

  it("detects an auth error and native deep links", () => {
    expect(hasAuthCallbackParams(errorUrl)).toBe(true);
    expect(hasAuthCallbackParams("synclift://auth/callback?access_token=abc&refresh_token=def")).toBe(true);
  });

  it("ignores URLs without sign-in parameters", () => {
    expect(hasAuthCallbackParams(bareUrl)).toBe(false);
    expect(hasAuthCallbackParams("http://localhost:8081/auth/callback?next=/this-week")).toBe(false);
  });
});

describe("getAuthCallbackError", () => {
  it("reads Supabase's error description from the fragment", () => {
    expect(getAuthCallbackError(errorUrl)).toBe("Email link is invalid or has expired");
  });

  it("falls back to the error code and handles query-string errors", () => {
    expect(getAuthCallbackError("http://localhost:8081/auth/callback?error=server_error&error_code=unexpected_failure")).toBe("unexpected_failure");
  });

  it("returns null for token URLs, bare URLs and unparseable input", () => {
    expect(getAuthCallbackError(tokenUrl)).toBeNull();
    expect(getAuthCallbackError(bareUrl)).toBeNull();
    expect(getAuthCallbackError("not a url")).toBeNull();
  });
});

describe("resolveAuthCallbackState", () => {
  const base = { initialized: true, hasSession: false, hasProfile: false, lastError: null, url: tokenUrl };

  it("continues into the app once the session and profile are loaded", () => {
    expect(resolveAuthCallbackState({ ...base, hasSession: true, hasProfile: true })).toBe("signed-in");
    expect(resolveAuthCallbackState({ ...base, hasSession: true, hasProfile: true, initialized: false })).toBe("signed-in");
  });

  it("waits for the profile after the session is created, so a named user skips onboarding", () => {
    expect(resolveAuthCallbackState({ ...base, hasSession: true, hasProfile: false })).toBe("pending");
  });

  it("waits while the session is restored or the tokens are exchanged", () => {
    expect(resolveAuthCallbackState({ ...base, initialized: false })).toBe("pending");
    expect(resolveAuthCallbackState({ ...base, url: null })).toBe("pending");
    expect(resolveAuthCallbackState(base)).toBe("pending");
  });

  it("reports a rejected link, from AuthProvider or from the URL itself", () => {
    expect(resolveAuthCallbackState({ ...base, url: errorUrl, lastError: "access_denied" })).toBe("failed");
    expect(resolveAuthCallbackState({ ...base, url: errorUrl })).toBe("failed");
  });

  it("sends visitors without a link back to sign-in", () => {
    expect(resolveAuthCallbackState({ ...base, url: bareUrl })).toBe("no-link");
  });
});
