import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  requireMembership: vi.fn(),
  projectFindFirst: vi.fn(),
  projectMemberFindUnique: vi.fn(),
  taskFindFirst: vi.fn(),
  taskFindUnique: vi.fn(),
  taskFindMany: vi.fn(),
  taskCount: vi.fn(),
  taskCreate: vi.fn(),
  taskUpdate: vi.fn(),
  taskDelete: vi.fn(),
  taskCommentFindMany: vi.fn(),
  taskCommentCount: vi.fn(),
  taskCommentCreate: vi.fn(),
  notificationCreate: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: mocks.requireAuth,
  requireMembership: mocks.requireMembership,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    project: { findFirst: mocks.projectFindFirst },
    projectMember: { findUnique: mocks.projectMemberFindUnique },
    task: {
      findFirst: mocks.taskFindFirst,
      findUnique: mocks.taskFindUnique,
      findMany: mocks.taskFindMany,
      count: mocks.taskCount,
      create: mocks.taskCreate,
      update: mocks.taskUpdate,
      delete: mocks.taskDelete,
    },
    taskComment: {
      findMany: mocks.taskCommentFindMany,
      count: mocks.taskCommentCount,
      create: mocks.taskCommentCreate,
    },
    notification: { create: mocks.notificationCreate },
  },
}));

import {
  GET as listTasksGET,
  POST as createTaskPOST,
} from "@/app/api/projects/[projectId]/tasks/route";
import {
  DELETE as taskDetailDELETE,
  GET as taskDetailGET,
  PATCH as taskDetailPATCH,
} from "@/app/api/projects/[projectId]/tasks/[taskId]/route";
import {
  DELETE as flatDeleteTaskDELETE,
  GET as flatTaskDetailGET,
  PATCH as flatTaskDetailPATCH,
} from "@/app/api/tasks/[taskId]/route";
import {
  GET as listCommentsGET,
  POST as createCommentPOST,
} from "@/app/api/projects/[projectId]/tasks/[taskId]/comments/route";

const BASE_URL = "http://localhost/api";
const NOW = new Date("2027-01-03T10:00:00.000Z");
const LATER = new Date("2027-01-03T11:00:00.000Z");

const activeUser = {
  id: "user-1",
  name: "Ayu",
  username: "ayu",
  email: "ayu@example.test",
  image: null,
  status: "ACTIVE" as const,
  createdAt: NOW,
  updatedAt: NOW,
};

const taskAccess = {
  id: "task-1",
  projectId: "project-1",
  createdById: "user-2",
  assigneeId: "user-1",
  status: "TODO" as const,
  completedAt: null,
};

const taskDetail = {
  id: "task-1",
  projectId: "project-1",
  title: "Tulis laporan",
  description: null,
  status: "IN_PROGRESS" as const,
  priority: "HIGH" as const,
  position: 0,
  createdById: "user-2",
  assigneeId: "user-1",
  dueDate: null,
  completedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
};

const comment = {
  id: "comment-1",
  taskId: "task-1",
  userId: activeUser.id,
  content: "Sedang dikerjakan",
  createdAt: NOW,
  updatedAt: NOW,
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

function jsonRequest(url: string, method: string, body: unknown): Request {
  return authRequest(url, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function projectParams(projectId = "project-1") {
  return { params: Promise.resolve({ projectId }) };
}

function taskParams(taskId = "task-1") {
  return { params: Promise.resolve({ taskId }) };
}

function projectTaskParams(projectId = "project-1", taskId = "task-1") {
  return { params: Promise.resolve({ projectId, taskId }) };
}

async function json(response: Response) {
  return response.json() as Promise<Record<string, unknown>>;
}

function unauthorized() {
  return new AppError("UNAUTHORIZED", "Autentikasi diperlukan", 401);
}

function forbidden() {
  return new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAuth.mockResolvedValue(activeUser);
  mocks.requireMembership.mockResolvedValue({
    id: "membership-1",
    role: "MEMBER",
  });
  mocks.projectFindFirst.mockResolvedValue({ id: "project-1" });
  mocks.projectMemberFindUnique.mockResolvedValue({ id: "member-1" });
  mocks.taskFindFirst.mockResolvedValue(taskAccess);
  mocks.taskFindUnique.mockResolvedValue(taskDetail);
  mocks.taskFindMany.mockResolvedValue([]);
  mocks.taskCount.mockResolvedValue(0);
  mocks.taskCreate.mockResolvedValue(taskDetail);
  mocks.taskUpdate.mockResolvedValue(taskDetail);
  mocks.taskDelete.mockResolvedValue(taskDetail);
  mocks.taskCommentFindMany.mockResolvedValue([]);
  mocks.taskCommentCount.mockResolvedValue(0);
  mocks.taskCommentCreate.mockResolvedValue(comment);
  mocks.notificationCreate.mockResolvedValue({ id: "notification-1" });
});

describe("task routes", () => {
  it("mengembalikan 401 tanpa autentikasi pada daftar task", async () => {
    mocks.requireAuth.mockRejectedValueOnce(unauthorized());

    const response = await listTasksGET(
      new Request(`${BASE_URL}/projects/project-1/tasks`),
      projectParams()
    );

    expect(response.status).toBe(401);
  });

  it("mengembalikan 404 saat proyek tidak aktif/tidak ditemukan", async () => {
    mocks.projectFindFirst.mockResolvedValueOnce(null);

    const response = await listTasksGET(
      authRequest(`${BASE_URL}/projects/project-1/tasks`),
      projectParams()
    );

    expect(response.status).toBe(404);
    expect(mocks.requireMembership).not.toHaveBeenCalled();
  });

  it("menolak daftar task untuk non-anggota proyek dengan 403", async () => {
    mocks.requireMembership.mockRejectedValueOnce(forbidden());

    const response = await listTasksGET(
      authRequest(`${BASE_URL}/projects/project-1/tasks`),
      projectParams()
    );

    expect(response.status).toBe(403);
    expect(mocks.taskFindMany).not.toHaveBeenCalled();
  });

  it("mendaftar task dengan filter, sorting, dan paginasi", async () => {
    mocks.taskFindMany.mockResolvedValueOnce([taskDetail]);
    mocks.taskCount.mockResolvedValueOnce(25);

    const response = await listTasksGET(
      authRequest(
        `${BASE_URL}/projects/project-1/tasks?page=2&limit=10&status=IN_PROGRESS&priority=HIGH&assigneeId=user-1&search=lapor&sortBy=title&sortOrder=asc`
      ),
      projectParams()
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      meta: { page: 2, limit: 10, total: 25, hasMore: true },
    });
    expect(mocks.taskFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          projectId: "project-1",
          status: "IN_PROGRESS",
          priority: "HIGH",
          assigneeId: "user-1",
          OR: [
            { title: { contains: "lapor" } },
            { description: { contains: "lapor" } },
          ],
        },
        orderBy: { title: "asc" },
        skip: 10,
        take: 10,
      })
    );
  });

  it("menolak query tidak valid pada daftar task dengan 422", async () => {
    const invalidSort = await listTasksGET(
      authRequest(
        `${BASE_URL}/projects/project-1/tasks?sortBy=passwordHash`
      ),
      projectParams()
    );
    expect(invalidSort.status).toBe(422);

    const unknownQuery = await listTasksGET(
      authRequest(`${BASE_URL}/projects/project-1/tasks?ownerId=user-2`),
      projectParams()
    );
    expect(unknownQuery.status).toBe(422);
  });

  it("menolak pembuatan task dengan Content-Type salah atau query asing", async () => {
    const contentTypeResponse = await createTaskPOST(
      authRequest(`${BASE_URL}/projects/project-1/tasks`, {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: JSON.stringify({ title: "Tulis laporan" }),
      }),
      projectParams()
    );
    expect(contentTypeResponse.status).toBe(400);

    const queryResponse = await createTaskPOST(
      jsonRequest(
        `${BASE_URL}/projects/project-1/tasks?notify=false`,
        "POST",
        { title: "Tulis laporan" }
      ),
      projectParams()
    );
    expect(queryResponse.status).toBe(422);
    expect(mocks.taskCreate).not.toHaveBeenCalled();
  });

  it("menolak assignee yang bukan anggota proyek dengan 422", async () => {
    mocks.projectMemberFindUnique.mockResolvedValueOnce(null);

    const response = await createTaskPOST(
      jsonRequest(`${BASE_URL}/projects/project-1/tasks`, "POST", {
        title: "Tulis laporan",
        assigneeId: "user-luar",
      }),
      projectParams()
    );

    expect(response.status).toBe(422);
    expect(mocks.taskCreate).not.toHaveBeenCalled();
  });

  it("membuat task dan notifikasi untuk assignee lain", async () => {
    mocks.taskCreate.mockResolvedValueOnce({
      ...taskDetail,
      assigneeId: "user-2",
    });

    const response = await createTaskPOST(
      jsonRequest(`${BASE_URL}/projects/project-1/tasks`, "POST", {
        title: "Tulis laporan",
        description: "Detail",
        assigneeId: "user-2",
        priority: "HIGH",
      }),
      projectParams()
    );

    expect(response.status).toBe(201);
    expect(mocks.taskCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          projectId: "project-1",
          createdById: activeUser.id,
          title: "Tulis laporan",
          assigneeId: "user-2",
          priority: "HIGH",
        }),
      })
    );
    expect(mocks.notificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-2",
          type: "TASK_ASSIGNED",
        }),
      })
    );
  });

  it("mengembalikan 403 saat non-anggota membuа task", async () => {
    mocks.requireMembership.mockRejectedValueOnce(forbidden());

    const response = await createTaskPOST(
      jsonRequest(`${BASE_URL}/projects/project-1/tasks`, "POST", {
        title: "Tulis laporan",
      }),
      projectParams()
    );

    expect(response.status).toBe(403);
    expect(mocks.taskCreate).not.toHaveBeenCalled();
  });

  it("mengembalikan detail task untuk anggota lewat path datar dan bersarang", async () => {
    const flat = await flatTaskDetailGET(
      authRequest(`${BASE_URL}/tasks/task-1`),
      taskParams()
    );
    expect(flat.status).toBe(200);

    const nested = await taskDetailGET(
      authRequest(`${BASE_URL}/projects/project-1/tasks/task-1`),
      projectTaskParams()
    );
    expect(nested.status).toBe(200);
    expect(mocks.taskFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: "task-1",
          projectId: "project-1",
          project: { deletedAt: null },
        }),
      })
    );
  });

  it("menolak detail task untuk non-anggota dengan 403", async () => {
    mocks.requireMembership.mockRejectedValueOnce(forbidden());

    const response = await flatTaskDetailGET(
      authRequest(`${BASE_URL}/tasks/task-1`),
      taskParams()
    );

    expect(response.status).toBe(403);
  });

  it("mengembalikan 404 untuk task yang tidak ditemukan", async () => {
    mocks.taskFindFirst.mockResolvedValueOnce(null);

    const response = await flatTaskDetailGET(
      authRequest(`${BASE_URL}/tasks/missing`),
      taskParams("missing")
    );

    expect(response.status).toBe(404);
    expect(mocks.requireMembership).not.toHaveBeenCalled();
  });

  it("menolak query asing pada detail task dengan 422", async () => {
    const response = await flatTaskDetailGET(
      authRequest(`${BASE_URL}/tasks/task-1?include=comments`),
      taskParams()
    );
    expect(response.status).toBe(422);
  });

  it("menolak PATCH task oleh anggota yang bukan admin/pembuat/assignee dengan 403", async () => {
    mocks.taskFindFirst.mockResolvedValueOnce({
      ...taskAccess,
      createdById: "user-2",
      assigneeId: "user-2",
    });

    const response = await taskDetailPATCH(
      jsonRequest(
        `${BASE_URL}/projects/project-1/tasks/task-1`,
        "PATCH",
        { title: "Diubah" }
      ),
      projectTaskParams()
    );

    expect(response.status).toBe(403);
    expect(mocks.taskUpdate).not.toHaveBeenCalled();
  });

  it("mengizinkan assignee mengubah status DONE dan mengisi completedAt", async () => {
    mocks.taskUpdate.mockResolvedValueOnce({
      ...taskDetail,
      status: "DONE",
      completedAt: LATER,
    });

    const response = await flatTaskDetailPATCH(
      jsonRequest(`${BASE_URL}/tasks/task-1`, "PATCH", {
        status: "DONE",
      }),
      taskParams()
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: { status: "DONE", completedAt: LATER.toISOString() },
    });
    expect(mocks.taskUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "DONE",
          completedAt: expect.any(Date),
        }),
      })
    );
  });

  it("mengizinkan admin proyek mengubah task dan memberi notifikasi assign baru", async () => {
    mocks.requireMembership.mockResolvedValueOnce({
      id: "membership-1",
      role: "ADMIN",
    });
    mocks.taskFindFirst.mockResolvedValueOnce({
      ...taskAccess,
      createdById: "user-3",
      assigneeId: null,
    });
    mocks.taskUpdate.mockResolvedValueOnce({
      ...taskDetail,
      assigneeId: "user-2",
    });

    const response = await taskDetailPATCH(
      jsonRequest(
        `${BASE_URL}/projects/project-1/tasks/task-1`,
        "PATCH",
        { assigneeId: "user-2" }
      ),
      projectTaskParams()
    );

    expect(response.status).toBe(200);
    expect(mocks.notificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-2",
          type: "TASK_ASSIGNED",
        }),
      })
    );
  });

  it("menolak PATCH task dengan body kosong/asing atau Content-Type salah", async () => {
    const empty = await flatTaskDetailPATCH(
      jsonRequest(`${BASE_URL}/tasks/task-1`, "PATCH", {}),
      taskParams()
    );
    expect(empty.status).toBe(422);

    const contentType = await flatTaskDetailPATCH(
      authRequest(`${BASE_URL}/tasks/task-1`, {
        method: "PATCH",
        headers: { "content-type": "text/plain" },
        body: JSON.stringify({ title: "Baru" }),
      }),
      taskParams()
    );
    expect(contentType.status).toBe(400);
  });

  it("menolak DELETE task oleh assignee non-pembuat dan non-admin dengan 403", async () => {
    const response = await flatDeleteTaskDELETE(
      authRequest(`${BASE_URL}/tasks/task-1`, { method: "DELETE" }),
      taskParams()
    );

    expect(response.status).toBe(403);
    expect(mocks.taskDelete).not.toHaveBeenCalled();
  });

  it("mengizinkan pembuat task menghapus task", async () => {
    mocks.taskFindFirst.mockResolvedValueOnce({
      ...taskAccess,
      createdById: activeUser.id,
      assigneeId: "user-2",
    });

    const response = await taskDetailDELETE(
      authRequest(`${BASE_URL}/projects/project-1/tasks/task-1`, {
        method: "DELETE",
      }),
      projectTaskParams()
    );

    expect(response.status).toBe(200);
    await expect(json(response)).resolves.toMatchObject({
      success: true,
      data: { deleted: true },
    });
    expect(mocks.taskDelete).toHaveBeenCalledWith({
      where: { id: "task-1" },
    });
  });

  it("mengizinkan admin proyek menghapus task milik orang lain", async () => {
    mocks.requireMembership.mockResolvedValueOnce({
      id: "membership-1",
      role: "ADMIN",
    });

    const response = await flatDeleteTaskDELETE(
      authRequest(`${BASE_URL}/tasks/task-1`, { method: "DELETE" }),
      taskParams()
    );

    expect(response.status).toBe(200);
    expect(mocks.taskDelete).toHaveBeenCalledTimes(1);
  });

  it("menolak DELETE task dengan query asing", async () => {
    const response = await flatDeleteTaskDELETE(
      authRequest(`${BASE_URL}/tasks/task-1?cascade=true`, {
        method: "DELETE",
      }),
      taskParams()
    );
    expect(response.status).toBe(422);
    expect(mocks.taskDelete).not.toHaveBeenCalled();
  });

  it("mengembalikan 401 pada endpoint komentar tanpa autentikasi", async () => {
    mocks.requireAuth.mockRejectedValueOnce(unauthorized());

    const response = await listCommentsGET(
      new Request(`${BASE_URL}/projects/project-1/tasks/task-1/comments`),
      projectTaskParams()
    );

    expect(response.status).toBe(401);
  });

  it("menolak daftar komentar untuk non-anggota proyek dengan 403", async () => {
    mocks.requireMembership.mockRejectedValueOnce(forbidden());

    const response = await listCommentsGET(
      authRequest(
        `${BASE_URL}/projects/project-1/tasks/task-1/comments?page=1&limit=20`
      ),
      projectTaskParams()
    );

    expect(response.status).toBe(403);
    expect(mocks.taskCommentFindMany).not.toHaveBeenCalled();
  });

  it("mengembalikan 404 komentar bila task tidak ada di proyek", async () => {
    mocks.taskFindFirst.mockResolvedValueOnce(null);

    const response = await listCommentsGET(
      authRequest(`${BASE_URL}/projects/project-1/tasks/missing/comments`),
      projectTaskParams("project-1", "missing")
    );

    expect(response.status).toBe(404);
  });

  it("mendaftar komentar dengan paginasi untuk anggota proyek", async () => {
    mocks.taskCommentFindMany.mockResolvedValueOnce([comment]);
    mocks.taskCommentCount.mockResolvedValueOnce(1);

    const response = await listCommentsGET(
      authRequest(
        `${BASE_URL}/projects/project-1/tasks/task-1/comments?page=1&limit=20`
      ),
      projectTaskParams()
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: [{ id: "comment-1", content: "Sedang dikerjakan" }],
      meta: { page: 1, limit: 20, total: 1, hasMore: false },
    });
  });

  it("membuat komentar log progres untuk anggota proyek", async () => {
    const response = await createCommentPOST(
      jsonRequest(
        `${BASE_URL}/projects/project-1/tasks/task-1/comments`,
        "POST",
        { content: "  Sedang dikerjakan  " }
      ),
      projectTaskParams()
    );

    expect(response.status).toBe(201);
    expect(mocks.taskCommentCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          taskId: "task-1",
          userId: activeUser.id,
          content: "Sedang dikerjakan",
        },
      })
    );
  });

  it("menolak komentar dengan query asing, Content-Type salah, atau non-anggota", async () => {
    const queryResponse = await createCommentPOST(
      jsonRequest(
        `${BASE_URL}/projects/project-1/tasks/task-1/comments?notify=true`,
        "POST",
        { content: "Halo" }
      ),
      projectTaskParams()
    );
    expect(queryResponse.status).toBe(422);

    const contentTypeResponse = await createCommentPOST(
      authRequest(`${BASE_URL}/projects/project-1/tasks/task-1/comments`, {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: JSON.stringify({ content: "Halo" }),
      }),
      projectTaskParams()
    );
    expect(contentTypeResponse.status).toBe(400);

    mocks.requireMembership.mockRejectedValueOnce(forbidden());
    const forbiddenResponse = await createCommentPOST(
      jsonRequest(
        `${BASE_URL}/projects/project-1/tasks/task-1/comments`,
        "POST",
        { content: "Halo" }
      ),
      projectTaskParams()
    );
    expect(forbiddenResponse.status).toBe(403);
    expect(mocks.taskCommentCreate).not.toHaveBeenCalled();
  });
});
