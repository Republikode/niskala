import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  conversationFindMany: vi.fn(),
  conversationCount: vi.fn(),
  conversationFindFirst: vi.fn(),
  conversationFindUnique: vi.fn(),
  conversationCreate: vi.fn(),
  conversationMemberCreate: vi.fn(),
  conversationMemberDelete: vi.fn(),
  userFindUnique: vi.fn(),
  userFindMany: vi.fn(),
  messageFindMany: vi.fn(),
  messageCount: vi.fn(),
  messageCreate: vi.fn(),
  triggerMessageCreated: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: mocks.requireAuth,
}));

vi.mock("@/lib/pusher", () => ({
  triggerMessageCreated: mocks.triggerMessageCreated,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    conversation: {
      findMany: mocks.conversationFindMany,
      count: mocks.conversationCount,
      findFirst: mocks.conversationFindFirst,
      findUnique: mocks.conversationFindUnique,
      create: mocks.conversationCreate,
    },
    conversationMember: {
      create: mocks.conversationMemberCreate,
      delete: mocks.conversationMemberDelete,
    },
    user: {
      findUnique: mocks.userFindUnique,
      findMany: mocks.userFindMany,
    },
    message: {
      findMany: mocks.messageFindMany,
      count: mocks.messageCount,
      create: mocks.messageCreate,
    },
  },
}));

import {
  GET as listConversationsGET,
  POST as createConversationPOST,
} from "@/app/api/conversations/route";
import { GET as conversationDetailGET } from "@/app/api/conversations/[conversationId]/route";
import { POST as addMemberPOST } from "@/app/api/conversations/[conversationId]/members/route";
import { DELETE as removeMemberDELETE } from "@/app/api/conversations/[conversationId]/members/[userId]/route";
import {
  GET as listMessagesGET,
  POST as sendMessagePOST,
} from "@/app/api/conversations/[conversationId]/messages/route";

const BASE_URL = "http://localhost/api/conversations";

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

const now = new Date("2027-01-03T10:00:00.000Z");

const groupConversation = {
  id: "conv-1",
  type: "GROUP" as const,
  name: "Tim",
  image: null,
  description: null,
  createdById: activeUser.id,
  createdAt: now,
  updatedAt: now,
};

const directConversation = {
  id: "conv-direct",
  type: "DIRECT" as const,
  name: null,
  image: null,
  description: null,
  createdById: activeUser.id,
  createdAt: now,
  updatedAt: now,
};

function authRequest(url: string, init?: RequestInit): Request {
  return new Request(url, {
    ...init,
    headers: {
      authorization: "Bearer test-token",
      ...(init?.headers ?? {}),
    },
  });
}

function jsonRequest(url: string, body: unknown): Request {
  return authRequest(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function conversationParams(conversationId: string) {
  return { params: Promise.resolve({ conversationId }) };
}

function memberParams(conversationId: string, userId: string) {
  return { params: Promise.resolve({ conversationId, userId }) };
}

async function json(response: Response) {
  return response.json() as Promise<Record<string, unknown>>;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAuth.mockResolvedValue(activeUser);
  mocks.conversationFindMany.mockResolvedValue([]);
  mocks.conversationCount.mockResolvedValue(0);
  mocks.conversationFindFirst.mockResolvedValue(null);
  mocks.userFindUnique.mockResolvedValue({ id: "user-2" });
  mocks.userFindMany.mockResolvedValue([{ id: "user-2" }]);
  mocks.messageFindMany.mockResolvedValue([]);
  mocks.messageCount.mockResolvedValue(0);
  mocks.triggerMessageCreated.mockResolvedValue(true);
});

describe("conversation routes", () => {
  it("mengembalikan 401 tanpa autentikasi", async () => {
    mocks.requireAuth.mockRejectedValueOnce(
      new AppError("UNAUTHORIZED", "Autentikasi diperlukan", 401)
    );

    const response = await listConversationsGET(new Request(BASE_URL));
    expect(response.status).toBe(401);
  });

  it("mendaftar percakapan milik pengguna dengan paginasi", async () => {
    mocks.conversationFindMany.mockResolvedValueOnce([groupConversation]);
    mocks.conversationCount.mockResolvedValueOnce(1);

    const response = await listConversationsGET(
      authRequest(`${BASE_URL}?page=1&limit=20`)
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: [{ id: "conv-1", type: "GROUP", name: "Tim" }],
      meta: { page: 1, limit: 20, total: 1, hasMore: false },
    });
    expect(mocks.conversationFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { members: { some: { userId: activeUser.id } } },
        skip: 0,
        take: 20,
      })
    );
  });

  it("menolak query asing dengan 422", async () => {
    const response = await listConversationsGET(
      authRequest(`${BASE_URL}?unknown=1`)
    );
    expect(response.status).toBe(422);
  });

  it("membuat room direct baru dengan dua anggota", async () => {
    mocks.conversationCreate.mockResolvedValueOnce(directConversation);

    const response = await createConversationPOST(
      jsonRequest(BASE_URL, { type: "DIRECT", userId: "user-2" })
    );
    const body = await json(response);

    expect(response.status).toBe(201);
    expect(body).toMatchObject({
      success: true,
      data: { id: "conv-direct", type: "DIRECT" },
    });
    expect(mocks.conversationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: "DIRECT",
          createdById: activeUser.id,
          members: {
            create: [{ userId: activeUser.id }, { userId: "user-2" }],
          },
        }),
      })
    );
  });

  it("mengembalikan room direct yang sudah ada tanpa duplikasi", async () => {
    mocks.conversationFindFirst.mockResolvedValueOnce(directConversation);

    const response = await createConversationPOST(
      jsonRequest(BASE_URL, { type: "DIRECT", memberIds: ["user-2"] })
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: { id: "conv-direct", type: "DIRECT" },
    });
    expect(mocks.conversationCreate).not.toHaveBeenCalled();
  });

  it("menolak direct chat dengan diri sendiri", async () => {
    const response = await createConversationPOST(
      jsonRequest(BASE_URL, { type: "DIRECT", userId: activeUser.id })
    );
    expect(response.status).toBe(400);
    expect(mocks.conversationCreate).not.toHaveBeenCalled();
  });

  it("membuat grup dengan pembuat sebagai ADMIN", async () => {
    mocks.conversationCreate.mockResolvedValueOnce(groupConversation);

    const response = await createConversationPOST(
      jsonRequest(BASE_URL, {
        type: "GROUP",
        name: "Tim",
        memberIds: ["user-2"],
      })
    );

    expect(response.status).toBe(201);
    expect(mocks.conversationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: "GROUP",
          name: "Tim",
          members: {
            create: [
              { userId: activeUser.id, role: "ADMIN" },
              { userId: "user-2", role: "MEMBER" },
            ],
          },
        }),
      })
    );
  });

  it("menolak grup dengan anggota yang tidak ditemukan", async () => {
    mocks.userFindMany.mockResolvedValueOnce([]);

    const response = await createConversationPOST(
      jsonRequest(BASE_URL, {
        type: "GROUP",
        name: "Tim",
        memberIds: ["user-2"],
      })
    );

    expect(response.status).toBe(404);
    expect(mocks.conversationCreate).not.toHaveBeenCalled();
  });

  it("menolak detail percakapan untuk non-anggota dengan 403", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      ...groupConversation,
      members: [{ userId: "user-2", role: "ADMIN", joinedAt: now, lastReadAt: null }],
    });

    const response = await conversationDetailGET(
      authRequest(`${BASE_URL}/conv-1`),
      conversationParams("conv-1")
    );

    expect(response.status).toBe(403);
  });

  it("mengembalikan detail percakapan beserta anggota untuk anggota", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      ...groupConversation,
      members: [
        { userId: activeUser.id, role: "ADMIN", joinedAt: now, lastReadAt: null },
        { userId: "user-2", role: "MEMBER", joinedAt: now, lastReadAt: null },
      ],
    });

    const response = await conversationDetailGET(
      authRequest(`${BASE_URL}/conv-1`),
      conversationParams("conv-1")
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: {
        id: "conv-1",
        members: [
          { userId: activeUser.id, role: "ADMIN" },
          { userId: "user-2", role: "MEMBER" },
        ],
      },
    });
  });

  it("mengizinkan admin grup menambah anggota", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [{ userId: activeUser.id, role: "ADMIN" }],
    });
    mocks.conversationMemberCreate.mockResolvedValueOnce({
      userId: "user-2",
      role: "MEMBER",
    });

    const response = await addMemberPOST(
      jsonRequest(`${BASE_URL}/conv-1/members`, { userId: "user-2" }),
      conversationParams("conv-1")
    );

    expect(response.status).toBe(201);
    await expect(json(response)).resolves.toMatchObject({
      success: true,
      data: { userId: "user-2", role: "MEMBER" },
    });
  });

  it("menolak anggota biasa menambah anggota grup dengan 403", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [{ userId: activeUser.id, role: "MEMBER" }],
    });

    const response = await addMemberPOST(
      jsonRequest(`${BASE_URL}/conv-1/members`, { userId: "user-2" }),
      conversationParams("conv-1")
    );

    expect(response.status).toBe(403);
    expect(mocks.conversationMemberCreate).not.toHaveBeenCalled();
  });

  it("menolak menambah anggota yang sudah ada dengan 409", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [
        { userId: activeUser.id, role: "ADMIN" },
        { userId: "user-2", role: "MEMBER" },
      ],
    });

    const response = await addMemberPOST(
      jsonRequest(`${BASE_URL}/conv-1/members`, { userId: "user-2" }),
      conversationParams("conv-1")
    );

    expect(response.status).toBe(409);
  });

  it("menolak penambahan anggota pada direct chat dengan 400", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-direct",
      type: "DIRECT",
      members: [{ userId: activeUser.id, role: "MEMBER" }],
    });

    const response = await addMemberPOST(
      jsonRequest(`${BASE_URL}/conv-direct/members`, { userId: "user-2" }),
      conversationParams("conv-direct")
    );

    expect(response.status).toBe(400);
  });

  it("mengizinkan anggota keluar sendiri dari grup", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [
        { userId: activeUser.id, role: "MEMBER" },
        { userId: "user-2", role: "ADMIN" },
      ],
    });
    mocks.conversationMemberDelete.mockResolvedValueOnce({});

    const response = await removeMemberDELETE(
      authRequest(`${BASE_URL}/conv-1/members/${activeUser.id}`, {
        method: "DELETE",
      }),
      memberParams("conv-1", activeUser.id)
    );

    expect(response.status).toBe(200);
    await expect(json(response)).resolves.toMatchObject({
      success: true,
      data: { removed: true },
    });
  });

  it("menolak anggota biasa menghapus anggota lain dengan 403", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [
        { userId: activeUser.id, role: "MEMBER" },
        { userId: "user-2", role: "MEMBER" },
      ],
    });

    const response = await removeMemberDELETE(
      authRequest(`${BASE_URL}/conv-1/members/user-2`, { method: "DELETE" }),
      memberParams("conv-1", "user-2")
    );

    expect(response.status).toBe(403);
    expect(mocks.conversationMemberDelete).not.toHaveBeenCalled();
  });

  it("menolak admin terakhir keluar dari grup dengan 400", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [{ userId: activeUser.id, role: "ADMIN" }],
    });

    const response = await removeMemberDELETE(
      authRequest(`${BASE_URL}/conv-1/members/${activeUser.id}`, {
        method: "DELETE",
      }),
      memberParams("conv-1", activeUser.id)
    );

    expect(response.status).toBe(400);
    expect(mocks.conversationMemberDelete).not.toHaveBeenCalled();
  });

  it("menolak riwayat pesan untuk non-anggota dengan 403", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [{ userId: "user-2", role: "MEMBER" }],
    });

    const response = await listMessagesGET(
      authRequest(`${BASE_URL}/conv-1/messages`),
      conversationParams("conv-1")
    );

    expect(response.status).toBe(403);
    expect(mocks.messageFindMany).not.toHaveBeenCalled();
  });

  it("mengembalikan riwayat pesan dengan paginasi", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [{ userId: activeUser.id, role: "MEMBER" }],
    });
    mocks.messageFindMany.mockResolvedValueOnce([
      {
        id: "msg-1",
        conversationId: "conv-1",
        senderId: activeUser.id,
        type: "TEXT",
        content: "Halo",
        editedAt: null,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    mocks.messageCount.mockResolvedValueOnce(1);

    const response = await listMessagesGET(
      authRequest(`${BASE_URL}/conv-1/messages?page=1&limit=20`),
      conversationParams("conv-1")
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: [{ id: "msg-1", content: "Halo", type: "TEXT" }],
      meta: { page: 1, limit: 20, total: 1, hasMore: false },
    });
    expect(mocks.messageFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { conversationId: "conv-1" },
        skip: 0,
        take: 20,
      })
    );
  });

  it("mengirim pesan teks ke percakapan", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [{ userId: activeUser.id, role: "MEMBER" }],
    });
    mocks.messageCreate.mockResolvedValueOnce({
      id: "msg-1",
      conversationId: "conv-1",
      senderId: activeUser.id,
      type: "TEXT",
      content: "Halo",
      editedAt: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    const response = await sendMessagePOST(
      jsonRequest(`${BASE_URL}/conv-1/messages`, {
        type: "TEXT",
        content: "  Halo  ",
      }),
      conversationParams("conv-1")
    );
    const body = await json(response);

    expect(response.status).toBe(201);
    expect(body).toMatchObject({
      success: true,
      data: {
        id: "msg-1",
        conversationId: "conv-1",
        senderId: activeUser.id,
        type: "TEXT",
        content: "Halo",
      },
    });
    expect(mocks.messageCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          conversationId: "conv-1",
          senderId: activeUser.id,
          type: "TEXT",
          content: "Halo",
        },
      })
    );
    expect(mocks.triggerMessageCreated).toHaveBeenCalledWith(
      "conv-1",
      expect.objectContaining({
        id: "msg-1",
        conversationId: "conv-1",
        senderId: activeUser.id,
        type: "TEXT",
        content: "Halo",
        editedAt: null,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      })
    );
  });

  it("menolak tipe pesan selain TEXT dengan 422", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [{ userId: activeUser.id, role: "MEMBER" }],
    });

    const response = await sendMessagePOST(
      jsonRequest(`${BASE_URL}/conv-1/messages`, {
        type: "SYSTEM",
        content: "Sistem",
      }),
      conversationParams("conv-1")
    );

    expect(response.status).toBe(422);
    expect(mocks.messageCreate).not.toHaveBeenCalled();
  });

  it("menolak pengiriman pesan oleh non-anggota dengan 403", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [{ userId: "user-2", role: "MEMBER" }],
    });

    const response = await sendMessagePOST(
      jsonRequest(`${BASE_URL}/conv-1/messages`, {
        type: "TEXT",
        content: "Halo",
      }),
      conversationParams("conv-1")
    );

    expect(response.status).toBe(403);
    expect(mocks.messageCreate).not.toHaveBeenCalled();
    expect(mocks.triggerMessageCreated).not.toHaveBeenCalled();
  });

  it("tetap menyimpan pesan saat event Pusher gagal dipicu", async () => {
    mocks.conversationFindUnique.mockResolvedValueOnce({
      id: "conv-1",
      type: "GROUP",
      members: [{ userId: activeUser.id, role: "MEMBER" }],
    });
    mocks.messageCreate.mockResolvedValueOnce({
      id: "msg-1",
      conversationId: "conv-1",
      senderId: activeUser.id,
      type: "TEXT",
      content: "Halo",
      editedAt: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });
    mocks.triggerMessageCreated.mockRejectedValueOnce(new Error("Pusher down"));

    const response = await sendMessagePOST(
      jsonRequest(`${BASE_URL}/conv-1/messages`, {
        type: "TEXT",
        content: "Halo",
      }),
      conversationParams("conv-1")
    );

    expect(response.status).toBe(201);
    expect(mocks.messageCreate).toHaveBeenCalledTimes(1);
  });
});
