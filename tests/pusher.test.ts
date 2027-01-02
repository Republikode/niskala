import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Message } from "@/app/generated/prisma/client";

const mocks = vi.hoisted(() => ({
  env: {
    PUSHER_APP_ID: "",
    PUSHER_KEY: "",
    PUSHER_SECRET: "",
    PUSHER_CLUSTER: "ap1",
  } as Record<string, string | undefined>,
  constructor: vi.fn(),
  trigger: vi.fn(),
  authorizeChannel: vi.fn(),
}));

vi.mock("@/lib/env", () => ({ env: mocks.env }));

vi.mock("pusher", () => {
  class MockPusher {
    constructor(options: unknown) {
      mocks.constructor(options);
    }

    trigger = mocks.trigger;
    authorizeChannel = mocks.authorizeChannel;
  }

  return { default: MockPusher };
});

const configuredEnv = {
  PUSHER_APP_ID: "test-app-id",
  PUSHER_KEY: "test-key",
  PUSHER_SECRET: "test-secret",
  PUSHER_CLUSTER: "ap1",
};

const message: Message = {
  id: "msg-1",
  conversationId: "conv-1",
  senderId: "user-1",
  type: "TEXT",
  content: "Halo",
  editedAt: null,
  deletedAt: null,
  createdAt: new Date("2027-01-03T10:00:00.000Z"),
  updatedAt: new Date("2027-01-03T10:00:00.000Z"),
};

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  for (const key of Object.keys(mocks.env)) delete mocks.env[key];
  Object.assign(mocks.env, configuredEnv);
  mocks.trigger.mockResolvedValue({});
});

describe("Pusher helper", () => {
  it("tidak melakukan apa pun saat Env Pusher belum lengkap", async () => {
    Object.assign(mocks.env, {
      PUSHER_APP_ID: "",
      PUSHER_KEY: "test-key",
      PUSHER_SECRET: "",
    });
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const { triggerMessageCreated } = await import("@/lib/pusher");

    await expect(triggerMessageCreated("conv-1", message)).resolves.toBe(false);
    await expect(triggerMessageCreated("conv-1", message)).resolves.toBe(false);

    expect(mocks.constructor).not.toHaveBeenCalled();
    expect(mocks.trigger).not.toHaveBeenCalled();
    expect(info).toHaveBeenCalledTimes(1);
    info.mockRestore();
  });

  it("memakai singleton dan mengirim message.created ke channel privat", async () => {
    const { getPusherClient, triggerMessageCreated } = await import(
      "@/lib/pusher"
    );

    const first = getPusherClient();
    const second = getPusherClient();

    expect(first).toBe(second);
    expect(mocks.constructor).toHaveBeenCalledTimes(1);
    expect(mocks.constructor).toHaveBeenCalledWith({
      appId: "test-app-id",
      key: "test-key",
      secret: "test-secret",
      cluster: "ap1",
      useTLS: true,
    });

    await expect(triggerMessageCreated("conv-1", message)).resolves.toBe(true);
    expect(mocks.trigger).toHaveBeenCalledWith(
      "private-conversation-conv-1",
      "message.created",
      message
    );
  });

  it("menangkap kegagalan SDK tanpa melempar error", async () => {
    mocks.trigger.mockRejectedValueOnce(new Error("Pusher down"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { triggerMessageCreated } = await import("@/lib/pusher");

    await expect(triggerMessageCreated("conv-1", message)).resolves.toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).not.toContain("test-secret");
    warn.mockRestore();
  });
});
