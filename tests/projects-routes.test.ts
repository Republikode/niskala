import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  requireMembership: vi.fn(),
  projectFindMany: vi.fn(),
  projectCount: vi.fn(),
  projectFindFirst: vi.fn(),
  projectCreate: vi.fn(),
  projectUpdate: vi.fn(),
  projectUpdateMany: vi.fn(),
  projectMemberFindMany: vi.fn(),
  projectMemberCount: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: mocks.requireAuth,
  requireMembership: mocks.requireMembership,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    project: {
      findMany: mocks.projectFindMany,
      count: mocks.projectCount,
      findFirst: mocks.projectFindFirst,
      create: mocks.projectCreate,
      update: mocks.projectUpdate,
      updateMany: mocks.projectUpdateMany,
    },
    projectMember: {
      findMany: mocks.projectMemberFindMany,
      count: mocks.projectMemberCount,
    },
  },
}));

import {
  GET as listProjectsGET,
  POST as createProjectPOST,
} from "@/app/api/projects/route";
import {
  DELETE as deleteProjectDELETE,
  GET as projectDetailGET,
  PATCH as projectDetailPATCH,
} from "@/app/api/projects/[projectId]/route";
import { GET as projectMembersGET } from "@/app/api/projects/[projectId]/members/route";

const BASE_URL = "http://localhost/api/projects";
const NOW = new Date("2027-01-03T10:00:00.000Z");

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

const project = {
  id: "project-1",
  name: "Niskala",
  slug: "niskala",
  description: null,
  createdById: activeUser.id,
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
  mocks.projectFindMany.mockResolvedValue([project]);
  mocks.projectCount.mockResolvedValue(1);
  mocks.projectFindFirst.mockResolvedValue(project);
  mocks.projectCreate.mockResolvedValue(project);
  mocks.projectUpdate.mockResolvedValue(project);
  mocks.projectUpdateMany.mockResolvedValue({ count: 1 });
  mocks.projectMemberFindMany.mockResolvedValue([
    {
      userId: activeUser.id,
      role: "OWNER",
      joinedAt: NOW,
      user: { name: "Ayu", username: "ayu", image: null },
    },
  ]);
  mocks.projectMemberCount.mockResolvedValue(1);
});

describe("project routes", () => {
  it("mengembalikan 401 tanpa autentikasi", async () => {
    mocks.requireAuth.mockRejectedValueOnce(unauthorized());

    const response = await listProjectsGET(new Request(BASE_URL));

    expect(response.status).toBe(401);
    await expect(json(response)).resolves.toMatchObject({
      success: false,
      error: { code: "UNAUTHORIZED" },
    });
  });

  it("mendaftar proyek aktif yang diikuti dengan paginasi dan search", async () => {
    const response = await listProjectsGET(
      authRequest(`${BASE_URL}?page=2&limit=5&search=nisk`)
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: [{ id: "project-1", name: "Niskala" }],
      meta: { page: 2, limit: 5, total: 1, hasMore: false },
    });
    expect(mocks.projectFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          deletedAt: null,
          members: { some: { userId: activeUser.id } },
          name: { contains: "nisk" },
        },
        skip: 5,
        take: 5,
      })
    );
  });

  it("menolak query asing pada daftar proyek dengan 422", async () => {
    const response = await listProjectsGET(
      authRequest(`${BASE_URL}?status=ACTIVE`)
    );
    expect(response.status).toBe(422);
  });

  it("membuat proyek dan menjadikan pembuat OWNER", async () => {
    const response = await createProjectPOST(
      jsonRequest(BASE_URL, "POST", {
        name: "Niskala",
        slug: "niskala",
        description: "Proyek internal",
      })
    );

    expect(response.status).toBe(201);
    expect(mocks.projectCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          createdById: activeUser.id,
          members: { create: { userId: activeUser.id, role: "OWNER" } },
        }),
      })
    );
  });

  it("menolak pembuatan proyek dengan query, Content-Type salah, atau field asing", async () => {
    const queryResponse = await createProjectPOST(
      jsonRequest(`${BASE_URL}?force=true`, "POST", {
        name: "Niskala",
        slug: "niskala",
      })
    );
    expect(queryResponse.status).toBe(422);

    const contentTypeResponse = await createProjectPOST(
      authRequest(BASE_URL, {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: JSON.stringify({ name: "Niskala", slug: "niskala" }),
      })
    );
    expect(contentTypeResponse.status).toBe(400);

    const foreignFieldResponse = await createProjectPOST(
      jsonRequest(BASE_URL, "POST", {
        name: "Niskala",
        slug: "niskala",
        createdById: "user-lain",
      })
    );
    expect(foreignFieldResponse.status).toBe(422);
    expect(mocks.projectCreate).not.toHaveBeenCalled();
  });

  it("mengembalikan 404 proyek tidak ditemukan sebelum cek membership", async () => {
    mocks.projectFindFirst.mockResolvedValueOnce(null);

    const response = await projectDetailGET(
      authRequest(`${BASE_URL}/missing`),
      projectParams("missing")
    );

    expect(response.status).toBe(404);
    expect(mocks.requireMembership).not.toHaveBeenCalled();
  });

  it("menolak detail proyek untuk non-anggota dengan 403", async () => {
    mocks.requireMembership.mockRejectedValueOnce(forbidden());

    const response = await projectDetailGET(
      authRequest(`${BASE_URL}/project-1`),
      projectParams()
    );

    expect(response.status).toBe(403);
  });

  it("mengembalikan detail proyek untuk anggota", async () => {
    const response = await projectDetailGET(
      authRequest(`${BASE_URL}/project-1`),
      projectParams()
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: { id: "project-1", slug: "niskala" },
    });
  });

  it("menolak query asing pada detail proyek dengan 422", async () => {
    const response = await projectDetailGET(
      authRequest(`${BASE_URL}/project-1?include=tasks`),
      projectParams()
    );
    expect(response.status).toBe(422);
  });

  it("menolak PATCH proyek oleh anggota biasa dengan 403", async () => {
    mocks.requireMembership.mockRejectedValueOnce(forbidden());

    const response = await projectDetailPATCH(
      jsonRequest(`${BASE_URL}/project-1`, "PATCH", { name: "Baru" }),
      projectParams()
    );

    expect(response.status).toBe(403);
    expect(mocks.projectUpdate).not.toHaveBeenCalled();
  });

  it("mengizinkan OWNER/ADMIN memperbarui proyek", async () => {
    mocks.requireMembership.mockResolvedValueOnce({
      id: "membership-1",
      role: "ADMIN",
    });
    mocks.projectUpdate.mockResolvedValueOnce({
      ...project,
      name: "Niskala Baru",
    });

    const response = await projectDetailPATCH(
      jsonRequest(`${BASE_URL}/project-1`, "PATCH", {
        name: "Niskala Baru",
        description: null,
      }),
      projectParams()
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: { name: "Niskala Baru" },
    });
    expect(mocks.projectUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "project-1" },
        data: { name: "Niskala Baru", description: null },
      })
    );
  });

  it("menolak PATCH proyek dengan body kosong atau query asing", async () => {
    mocks.requireMembership.mockResolvedValue({
      id: "membership-1",
      role: "OWNER",
    });

    const emptyBody = await projectDetailPATCH(
      jsonRequest(`${BASE_URL}/project-1`, "PATCH", {}),
      projectParams()
    );
    expect(emptyBody.status).toBe(422);

    const queryResponse = await projectDetailPATCH(
      jsonRequest(`${BASE_URL}/project-1?force=1`, "PATCH", {
        name: "Baru",
      }),
      projectParams()
    );
    expect(queryResponse.status).toBe(422);
  });

  it("menolak DELETE proyek oleh non-OWNER dengan 403", async () => {
    mocks.requireMembership.mockRejectedValueOnce(forbidden());

    const response = await deleteProjectDELETE(
      authRequest(`${BASE_URL}/project-1`, { method: "DELETE" }),
      projectParams()
    );

    expect(response.status).toBe(403);
    expect(mocks.projectUpdateMany).not.toHaveBeenCalled();
  });

  it("melakukan soft delete proyek hanya oleh OWNER", async () => {
    mocks.requireMembership.mockResolvedValueOnce({
      id: "membership-1",
      role: "OWNER",
    });

    const response = await deleteProjectDELETE(
      authRequest(`${BASE_URL}/project-1`, { method: "DELETE" }),
      projectParams()
    );

    expect(response.status).toBe(200);
    await expect(json(response)).resolves.toMatchObject({
      success: true,
      data: { deleted: true },
    });
    expect(mocks.requireMembership).toHaveBeenCalledWith(
      activeUser.id,
      "project",
      "project-1",
      ["OWNER"]
    );
    expect(mocks.projectUpdateMany).toHaveBeenCalledWith({
      where: { id: "project-1", deletedAt: null },
      data: { deletedAt: expect.any(Date) },
    });
  });

  it("menolak DELETE proyek dengan query asing", async () => {
    const response = await deleteProjectDELETE(
      authRequest(`${BASE_URL}/project-1?hard=true`, {
        method: "DELETE",
      }),
      projectParams()
    );
    expect(response.status).toBe(422);
  });

  it("mengembalikan daftar anggota proyek untuk anggota", async () => {
    const response = await projectMembersGET(
      authRequest(`${BASE_URL}/project-1/members?page=1&limit=20`),
      projectParams()
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: [
        {
          userId: activeUser.id,
          name: "Ayu",
          username: "ayu",
          role: "OWNER",
        },
      ],
      meta: { page: 1, limit: 20, total: 1, hasMore: false },
    });
  });

  it("menolak daftar anggota untuk non-anggota dengan 403", async () => {
    mocks.requireMembership.mockRejectedValueOnce(forbidden());

    const response = await projectMembersGET(
      authRequest(`${BASE_URL}/project-1/members`),
      projectParams()
    );

    expect(response.status).toBe(403);
    expect(mocks.projectMemberFindMany).not.toHaveBeenCalled();
  });

  it("menolak query tidak valid pada daftar anggota proyek", async () => {
    const response = await projectMembersGET(
      authRequest(`${BASE_URL}/project-1/members?role=OWNER`),
      projectParams()
    );
    expect(response.status).toBe(422);
  });
});
