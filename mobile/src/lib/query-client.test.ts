import { queryKeys } from "@/lib/query-client";

describe("queryKeys", () => {
  it("builds a stable result detail key", () => {
    expect(queryKeys.results.detail("result-123")).toEqual([
      "results",
      "detail",
      "result-123",
    ]);
  });

  it("builds leaderboard keys with group and range dimensions", () => {
    expect(
      queryKeys.leaderboard.weekly(
        "group-1",
        "2026-03-09",
        "2026-03-15",
      ),
    ).toEqual([
      "leaderboard",
      "weekly",
      "group-1",
      "2026-03-09",
      "2026-03-15",
    ]);

    expect(
      queryKeys.leaderboard.monthly(
        "group-1",
        "2026-03-01",
        "2026-03-31",
      ),
    ).toEqual([
      "leaderboard",
      "monthly",
      "group-1",
      "2026-03-01",
      "2026-03-31",
    ]);
  });

  it("builds profile stats keys with group and member dimensions", () => {
    expect(queryKeys.profile.stats()).toEqual([
      "profile",
      "stats",
      "__auto__",
    ]);

    expect(queryKeys.profile.stats("group-1")).toEqual([
      "profile",
      "stats",
      "group-1",
    ]);

    expect(queryKeys.profile.memberStats("group-1", "profile-1")).toEqual([
      "profile",
      "member-stats",
      "group-1",
      "profile-1",
    ]);
  });

  it("builds attention feed keys for admin and member views", () => {
    expect(queryKeys.attention.admin("group-1")).toEqual([
      "attention",
      "admin",
      "group-1",
    ]);

    expect(queryKeys.attention.member()).toEqual([
      "attention",
      "member",
      "__auto__",
    ]);

    expect(queryKeys.attention.member("group-1")).toEqual([
      "attention",
      "member",
      "group-1",
    ]);
  });
});
