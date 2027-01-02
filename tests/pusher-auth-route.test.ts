import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  conversationFindUnique: vi.fn(),
  getPusherClient: vi.fn(),
  authorizeChannel: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: mocks.requireAuth,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    conversation: {
      findUnique: mocks.conversationFindUnique,
    },
  },
}));

vi.mock("@/lib/pusher", () => ({
  getPusherClient: mocks.getPusherClient,
}));

import { POST as authenticateChannelPOST } from "@/app/api/pusher/auth/route";

const ENDPOINT = "http://localhost/api/pusher/auth";
const activeUser = {
  id: "user-1",
  name: "Ayu",
  username: "ayu",
  email: "ayu@example.test",
  image: null,
  status: "ACTIVE" as const,
  createdAt: new Date("2027-01-01T00:00:00.000Z"),
  updatedAt: new Date("2027-01-01T00:00:00.000Z"),
};

function formRequest(
  body: Record<string, string> | string,
  options?: {
    contentType?: string;
    url?: string;
    includeAuth?: boolean;
  }
): Request {
  const headers: Record<string, string> = {
    "content-type":
      options?.contentType ?? "application/x-www-form-urlencoded",
  };

  if (options?.includeAuth !== false) {
    headers.authorization = "Bearer test-token";
  }

  return new Request(options?.url ?? ENDPOINT, {
    method: "POST",
    headers,
    body:
      typeof body === "string" ? body : new URLSearchParams(body).toString(),
  });
}

const validForm = {
  socket_id: "123.456",
  channel_name: "private-conversation-conv-1",
};

async function json(response: Response) {
  return response.json() as Promise<Record<string, unknown>>;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAuth.mockResolvedValue(activeUser);
  mocks.conversationFindUnique.mockResolvedValue({
    id: "conv-1",
    type: "GROUP",
    members: [{ userId: activeUser.id, role: "MEMBER" }],
  });
  mocks.getPusherClient.mockReturnValue({
    authorizeChannel: mocks.authorizeChannel,
  });
  mocks.authorizeChannel.mockReturnValue({
    auth: "test-key:test-signature",
  });
});

describe("POST /api/pusher/auth", () => {
  it("mengembalikan 401 tanpa autentikasi", async () => {
    mocks.requireAuth.mockRejectedValueOnce(
      new AppError("UNAUTHORIZED", "Autentikasi diperlukan", 401)
    );

    const response = await authenticateChannelPOST(formRequest(validForm));

    expect(response.status).toBe(401);
    expect(mocks.conversationFindUnique).not.toHaveBeenCalled();
    expect(mocks.authorizeChannel).not.toHaveBeenCalled();
  });

  it("mengembalikan 400 untuk Content-Type yang salah", async () => {
    const response = await authenticateChannelPOST(
      formRequest(validForm, { contentType: "application/json" })
    );

    expect(response.status).toBe(400);
    expect(mocks.authorizeChannel).not.toHaveBeenCalled();
  });

  it("mengembalikan 422 untuk field asing, duplikat, atau query", async () => {
    const extra = await authenticateChannelPOST(
      formRequest({ ...validForm, extra: "1" })
    );
    const duplicate = await authenticateChannelPOST(
      formRequest(
        "socket_id=123.456&socket_id=789.012&channel_name=private-conversation-conv-1"
      )
    );
    const query = await authenticateChannelPOST(
      formRequest(validForm, { url: `${ENDPOINT}?debug=1` })
    );

    expect(extra.status).toBe(422);
    expect(duplicate.status).toBe(422);
    expect(query.status).toBe(422);
    expect(mocks.authorizeChannel).not.toHaveBeenCalled();
  });

  it("mengembalikan 422 untuk format channel atau socket_id tidak valid", async () => {
    const publicChannel = await authenticateChannelPOST(
      formRequest({ ...validForm, channel_name: "conversation-conv-1" })
    );
    const badSocket = await authenticateChannelPOST(
      formRequest({ ...validForm, socket_id: "bukan-socket" })
    );
    const badConversationId = await authenticateChannelPOST(
      formRequest({
        ...validForm,
        channel_name: "private-conversation-conv:1",
      })
    );

    expect(publicChannel.status).toBe(422);
    expect(badSocket.status).toBe(422);
    expect(badConversationId.status).toBe(422);
    expect(mocks.conversationFindUnique).not.toHaveBeenCalled();
  });

  it("mengembalikan 404 saat percakapan tidak ditemukan", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce(null);

    const response = await authenticateChannelPOST(formRequest(validForm));

    expect(response.status).toBe(404);
    expect(mocks.authorizeChannel).not.toHaveBeenCalled();
  });

  it("mengembalikan 403 untuk pengguna yang bukan anggota", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [{ userId: "user-2", role: "ADMIN" }],
    });

    const response = await authenticateChannelPOST(formRequest(validForm));

    expect(response.status).toBe(403);
    expect(mocks.authorizeChannel).not.toHaveBeenCalled();
  });

  it("mengembalikan 503 saat Pusher server belum dikonfigurasi", async () => {
    mocks.getPusherClient.mockReturnValueOnce(null);

    const response = await authenticateChannelPOST(formRequest(validForm));
    const body = await json(response);

    expect(response.status).toBe(503);
    expect(body).toMatchObject({
      success: false,
      error: { code: "PUSHER_NOT_CONFIGURED" },
    });
    expect(mocks.authorizeChannel).not.toHaveBeenCalled();
  });

  it("mengembalikan tanda tangan channel privat untuk anggota", async () => {
    const response = await authenticateChannelPOST(formRequest(validForm));

    expect(response.status).toBe(200);
    await expect(json(response)).resolves.toEqual({
      auth: "test-key:test-signature",
    });
    expect(mocks.conversationFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "conv-1" } })
    );
    expect(mocks.authorizeChannel).toHaveBeenCalledWith(
      "123.456",
      "private-conversation-conv-1"
    );
  });
});
