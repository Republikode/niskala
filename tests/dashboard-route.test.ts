import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  projectCount: vi.fn(),
  taskGroupBy: vi.fn(),
  taskFindMany: vi.fn(),
  notificationCount: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: mocks.requireAuth,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    project: { count: mocks.projectCount },
    task: {
      groupBy: mocks.taskGroupBy,
      findMany: mocks.taskFindMany,
    },
    notification: { count: mocks.notificationCount },
  },
}));

import { GET as dashboardGET } from "@/app/api/dashboard/route";

const BASE_URL = "http://localhost/api/dashboard";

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

const recentTask = {
  id: "task-1",
  projectId: "project-1",
  title: "Tulis laporan",
  description: null,
  status: "IN_PROGRESS" as const,
  priority: "MEDIUM" as const,
  position: 0,
  createdById: "user-1",
  assigneeId: "user-1",
  dueDate: null,
  completedAt: null,
  createdAt: now,
  updatedAt: now,
};

function authRequest(url: string): Request {
  return new Request(url, {
    headers: { authorization: "Bearer test-token" },
  });
}

async function json(response: Response) {
  return response.json() as Promise<Record<string, unknown>>;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAuth.mockResolvedValue(activeUser);
  mocks.projectCount.mockResolvedValue(2);
  mocks.taskGroupBy.mockResolvedValue([
    { status: "TODO", _count: { _all: 1 } },
    { status: "IN_PROGRESS", _count: { _all: 2 } },
    { status: "DONE", _count: { _all: 3 } },
  ]);
  mocks.taskFindMany.mockResolvedValue([recentTask]);
  mocks.notificationCount.mockResolvedValue(1);
});

describe("GET /api/dashboard", () => {
  it("mengembalikan 401 tanpa autentikasi", async () => {
    mocks.requireAuth.mockRejectedValueOnce(
      new AppError("UNAUTHORIZED", "Autentikasi diperlukan", 401)
    );

    const response = await dashboardGET(new Request(BASE_URL));
    expect(response.status).toBe(401);
  });

  it("mengembalikan ringkasan dashboard untuk pengguna yang login", async () => {
    const response = await dashboardGET(authRequest(BASE_URL));
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: {
        projectCount: 2,
        tasksByStatus: {
          TODO: 1,
          IN_PROGRESS: 2,
          REVIEW: 0,
          DONE: 3,
          BLOCKED: 0,
        },
        recentActivity: [
          {
            id: "task-1",
            projectId: "project-1",
            status: "IN_PROGRESS",
            updatedAt: now.toISOString(),
          },
        ],
        unreadNotifications: 1,
      },
    });
  });

  it("membatasi data ke proyek aktif yang diikuti pengguna", async () => {
    await dashboardGET(authRequest(BASE_URL));

    const projectWhere = {
      deletedAt: null,
      members: { some: { userId: activeUser.id } },
    };
    const taskWhere = {
      project: {
        deletedAt: null,
        members: { some: { userId: activeUser.id } },
      },
    };

    expect(mocks.projectCount).toHaveBeenCalledWith({ where: projectWhere });
    expect(mocks.taskGroupBy).toHaveBeenCalledWith({
      by: ["status"],
      where: taskWhere,
      _count: { _all: true },
    });
    expect(mocks.taskFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: taskWhere, take: 5 })
    );
    expect(mocks.notificationCount).toHaveBeenCalledWith({
      where: { userId: activeUser.id, isRead: false },
    });
  });

  it("menolak query parameter apa pun dengan 422", async () => {
    const response = await dashboardGET(
      authRequest(`${BASE_URL}?limit=10`)
    );
    expect(response.status).toBe(422);
    expect(mocks.projectCount).not.toHaveBeenCalled();
  });
});
