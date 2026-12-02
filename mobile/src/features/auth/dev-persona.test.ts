import { describe, expect, it, vi } from "vitest";

vi.mock("react-native", () => ({
  Platform: { OS: "web" },
}));

import { resolveDevPersonaKey } from "./dev-persona";

describe("dev persona resolution", () => {
  it("prefers a valid query param over stored state", () => {
    expect(resolveDevPersonaKey("member", "admin")).toBe("member");
  });

  it("falls back to stored state when the query param is absent", () => {
    expect(resolveDevPersonaKey(null, "member")).toBe("member");
  });

  it("defaults to admin when neither value is valid", () => {
    expect(resolveDevPersonaKey("unknown", "other")).toBe("admin");
  });
});
