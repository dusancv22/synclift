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

describe("profile/account RPC helpers", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("updates the current profile through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "profile-123",
      error: null,
    });

    const { updateCurrentProfile } = await import("./profile-data");

    await expect(
      updateCurrentProfile({
        displayName: "Sam W.",
      }),
    ).resolves.toBe("profile-123");

    expect(rpcMock).toHaveBeenCalledWith("update_current_profile", {
      p_display_name: "Sam W.",
    });
  });

  it("sets the current profile avatar through the expected RPC", async () => {
    rpcMock.mockResolvedValue({
      data: "profile-123",
      error: null,
    });

    const { setCurrentProfileAvatar } = await import("./profile-data");

    await expect(
      setCurrentProfileAvatar("https://cdn.example.com/avatar.png"),
    ).resolves.toBe("profile-123");

    expect(rpcMock).toHaveBeenCalledWith("set_current_profile_avatar", {
      p_avatar_url: "https://cdn.example.com/avatar.png",
    });
  });

  it("allows clearing the current profile avatar", async () => {
    rpcMock.mockResolvedValue({
      data: "profile-123",
      error: null,
    });

    const { setCurrentProfileAvatar } = await import("./profile-data");

    await expect(setCurrentProfileAvatar(null)).resolves.toBe("profile-123");

    expect(rpcMock).toHaveBeenCalledWith("set_current_profile_avatar", {
      p_avatar_url: null,
    });
  });
});
