import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  notificationFindMany: vi.fn(),
  notificationCount: vi.fn(),
  notificationFindUnique: vi.fn(),
  notificationUpdate: vi.fn(),
  notificationUpdateMany: vi.fn(),
  notificationCreate: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: mocks.requireAuth,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    notification: {
      findMany: mocks.notificationFindMany,
      count: mocks.notificationCount,
      findUnique: mocks.notificationFindUnique,
      update: mocks.notificationUpdate,
      updateMany: mocks.notificationUpdateMany,
      create: mocks.notificationCreate,
    },
  },
}));

import { GET as listNotificationsGET } from "@/app/api/notifications/route";
import { GET as unreadCountGET } from "@/app/api/notifications/unread-count/route";
import { PATCH as markReadPATCH } from "@/app/api/notifications/[notificationId]/read/route";
import { PATCH as readAllPATCH } from "@/app/api/notifications/read-all/route";
import { createNotification } from "@/lib/notifications";

const BASE_URL = "http://localhost/api/notifications";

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
const readAt = new Date("2027-01-03T11:00:00.000Z");

const notification = {
  id: "notif-1",
  type: "TASK_ASSIGNED" as const,
  title: "Task baru",
  message: "Anda mendapat task",
  link: "/tasks/task-1",
  isRead: false,
  readAt: null,
  createdAt: now,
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

function patchRequest(url: string, body: unknown = {}): Request {
  return authRequest(url, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function notificationParams(notificationId: string) {
  return { params: Promise.resolve({ notificationId }) };
}

async function json(response: Response) {
  return response.json() as Promise<Record<string, unknown>>;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAuth.mockResolvedValue(activeUser);
  mocks.notificationFindMany.mockResolvedValue([]);
  mocks.notificationCount.mockResolvedValue(0);
  mocks.notificationFindUnique.mockResolvedValue(null);
  mocks.notificationUpdateMany.mockResolvedValue({ count: 0 });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("notification routes", () => {
  it("mengembalikan 401 tanpa autentikasi", async () => {
    mocks.requireAuth.mockRejectedValueOnce(
      new AppError("UNAUTHORIZED", "Autentikasi diperlukan", 401)
    );

    const response = await listNotificationsGET(new Request(BASE_URL));
    expect(response.status).toBe(401);
  });

  it("mendaftar notifikasi milik pengguna dengan filter dan paginasi", async () => {
    mocks.notificationFindMany.mockResolvedValueOnce([notification]);
    mocks.notificationCount.mockResolvedValueOnce(3);

    const response = await listNotificationsGET(
      authRequest(`${BASE_URL}?page=2&limit=1&isRead=false`)
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: [{ id: "notif-1", type: "TASK_ASSIGNED", isRead: false }],
      meta: { page: 2, limit: 1, total: 3, hasMore: true },
    });
    expect(mocks.notificationFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: activeUser.id, isRead: false },
        skip: 1,
        take: 1,
      })
    );
  });

  it("menolak query tidak dikenal atau isRead tidak valid dengan 422", async () => {
    const unknownResponse = await listNotificationsGET(
      authRequest(`${BASE_URL}?unknown=1`)
    );
    expect(unknownResponse.status).toBe(422);

    const invalidReadResponse = await listNotificationsGET(
      authRequest(`${BASE_URL}?isRead=ya`)
    );
    expect(invalidReadResponse.status).toBe(422);
  });

  it("menghitung notifikasi belum dibaca milik pengguna", async () => {
    mocks.notificationCount.mockResolvedValueOnce(4);

    const response = await unreadCountGET(
      authRequest(`${BASE_URL}/unread-count`)
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ success: true, data: { count: 4 } });
    expect(mocks.notificationCount).toHaveBeenCalledWith({
      where: { userId: activeUser.id, isRead: false },
    });
  });

  it("menolak query pada unread-count dengan 422", async () => {
    const response = await unreadCountGET(
      authRequest(`${BASE_URL}/unread-count?userId=user-2`)
    );
    expect(response.status).toBe(422);
  });

  it("menandai notifikasi milik sendiri sebagai sudah dibaca", async () => {
    mocks.notificationFindUnique.mockResolvedValueOnce({
      id: "notif-1",
      userId: activeUser.id,
      isRead: false,
      readAt: null,
    });
    mocks.notificationUpdate.mockResolvedValueOnce({
      id: "notif-1",
      isRead: true,
      readAt,
    });

    const response = await markReadPATCH(
      patchRequest(`${BASE_URL}/notif-1/read`),
      notificationParams("notif-1")
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: { id: "notif-1", isRead: true, readAt: readAt.toISOString() },
    });
    expect(mocks.notificationUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "notif-1" },
        data: { isRead: true, readAt: expect.any(Date) },
      })
    );
  });

  it("idempotent saat notifikasi sudah dibaca", async () => {
    mocks.notificationFindUnique.mockResolvedValueOnce({
      id: "notif-1",
      userId: activeUser.id,
      isRead: true,
      readAt,
    });

    const response = await markReadPATCH(
      patchRequest(`${BASE_URL}/notif-1/read`),
      notificationParams("notif-1")
    );

    expect(response.status).toBe(200);
    expect(mocks.notificationUpdate).not.toHaveBeenCalled();
  });

  it("menolak akses notifikasi milik pengguna lain dengan 403", async () => {
    mocks.notificationFindUnique.mockResolvedValueOnce({
      id: "notif-1",
      userId: "user-2",
      isRead: false,
      readAt: null,
    });

    const response = await markReadPATCH(
      patchRequest(`${BASE_URL}/notif-1/read`),
      notificationParams("notif-1")
    );

    expect(response.status).toBe(403);
    expect(mocks.notificationUpdate).not.toHaveBeenCalled();
  });

  it("mengembalikan 404 bila notifikasi tidak ditemukan", async () => {
    const response = await markReadPATCH(
      patchRequest(`${BASE_URL}/missing/read`),
      notificationParams("missing")
    );

    expect(response.status).toBe(404);
  });

  it("menolak body asing atau query pada mark-read dengan 422", async () => {
    const badBodyResponse = await markReadPATCH(
      patchRequest(`${BASE_URL}/notif-1/read`, { isRead: false }),
      notificationParams("notif-1")
    );
    expect(badBodyResponse.status).toBe(422);

    const badQueryResponse = await markReadPATCH(
      patchRequest(`${BASE_URL}/notif-1/read?force=true`),
      notificationParams("notif-1")
    );
    expect(badQueryResponse.status).toBe(422);
  });

  it("menandai semua notifikasi milik pengguna sebagai sudah dibaca", async () => {
    mocks.notificationUpdateMany.mockResolvedValueOnce({ count: 2 });

    const response = await readAllPATCH(patchRequest(`${BASE_URL}/read-all`));
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ success: true, data: { updatedCount: 2 } });
    expect(mocks.notificationUpdateMany).toHaveBeenCalledWith({
      where: { userId: activeUser.id, isRead: false },
      data: { isRead: true, readAt: expect.any(Date) },
    });
  });

  it("menolak read-all tanpa body JSON yang valid", async () => {
    const response = await readAllPATCH(
      authRequest(`${BASE_URL}/read-all`, { method: "PATCH" })
    );
    expect(response.status).toBe(400);
  });
});

describe("createNotification", () => {
  it("membuat notifikasi dengan field yang dibatasi panjangnya", async () => {
    mocks.notificationCreate.mockResolvedValueOnce(notification);

    const result = await createNotification({
      userId: activeUser.id,
      type: "SYSTEM",
      title: `  ${"A".repeat(200)}  `,
      message: "  Pesan sistem  ",
      link: "/dashboard",
    });

    expect(result).toEqual(notification);
    expect(mocks.notificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: activeUser.id,
          type: "SYSTEM",
          title: "A".repeat(150),
          message: "Pesan sistem",
          link: "/dashboard",
        }),
      })
    );
  });

  it("tidak melempar error saat pembuatan notifikasi gagal", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.notificationCreate.mockRejectedValueOnce(new Error("database down"));

    await expect(
      createNotification({
        userId: activeUser.id,
        type: "NEW_MESSAGE",
        title: "Pesan baru",
        message: "Halo",
      })
    ).resolves.toBeNull();
    expect(warn).toHaveBeenCalled();
  });
});
