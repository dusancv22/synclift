import { beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();

vi.mock("react-native", () => ({
  Platform: { OS: "ios" },
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    rpc: rpcMock,
  },
}));

describe("active group data helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("fetches the primary group id through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: [{ group_id: "group-1" }],
      error: null,
    });

    const { fetchPrimaryGroupId } = await import("./active-group-data");

    await expect(fetchPrimaryGroupId()).resolves.toBe("group-1");
    expect(rpcMock).toHaveBeenCalledWith("get_primary_group_id_for_profile");
  });

  it("returns null when no primary group row exists", async () => {
    rpcMock.mockResolvedValue({
      data: [],
      error: null,
    });

    const { fetchPrimaryGroupId } = await import("./active-group-data");

    await expect(fetchPrimaryGroupId()).resolves.toBeNull();
  });

  it("throws when a primary group is required but missing", async () => {
    rpcMock.mockResolvedValue({
      data: [],
      error: null,
    });

    const { requirePrimaryGroupId } = await import("./active-group-data");

    await expect(requirePrimaryGroupId()).rejects.toThrow(
      "No active group was found for this profile.",
    );
  });
});
