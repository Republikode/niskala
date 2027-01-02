import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifyAccessToken: vi.fn(),
  userFindUnique: vi.fn(),
  teamFindUnique: vi.fn(),
  projectFindUnique: vi.fn(),
}));

vi.mock("@/lib/auth-tokens", () => ({
  verifyAccessToken: mocks.verifyAccessToken,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    teamMember: { findUnique: mocks.teamFindUnique },
    projectMember: { findUnique: mocks.projectFindUnique },
  },
}));

import { requireAuth, requireMembership, requireRole } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/errors";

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

async function expectApiError(error: unknown, code: string, status: number) {
  const response = handleApiError(error);
  expect(response.status).toBe(status);
  await expect(response.json()).resolves.toMatchObject({
    success: false,
    error: { code, message: expect.any(String) },
  });
}

describe("RBAC guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("requireAuth / 401", () => {
    it.each([
      ["header Authorization tidak ada", undefined],
      ["skema Authorization bukan Bearer", "Basic dXNlcjpwYXNz"],
      ["Bearer tidak memiliki token", "Bearer   "],
    ])("menolak ketika %s", async (_case, authorization) => {
      const request = new Request("http://localhost/api/private", {
        headers: authorization ? { authorization } : undefined,
      });
      await expect(requireAuth(request)).rejects.toMatchObject({
        code: "UNAUTHORIZED",
        statusCode: 401,
      });
    });

    it("menolak token invalid/kedaluwarsa dengan envelope 401 seragam", async () => {
      mocks.verifyAccessToken.mockRejectedValueOnce(
        new AppError("UNAUTHORIZED", "Token tidak valid", 401)
      );
      try {
        await requireAuth(
          new Request("http://localhost/api/private", {
            headers: { authorization: "Bearer expired-token" },
          })
        );
        throw new Error("Seharusnya ditolak");
      } catch (error) {
        await expectApiError(error, "UNAUTHORIZED", 401);
      }
    });

    it.each([
      ["tidak ditemukan", null],
      ["tidak aktif", { ...activeUser, status: "SUSPENDED" }],
    ])("menolak akun %s", async (_case, user) => {
      mocks.verifyAccessToken.mockResolvedValue("user-1");
      mocks.userFindUnique.mockResolvedValue(user);
      await expect(
        requireAuth(
          new Request("http://localhost/api/private", {
            headers: { authorization: "Bearer valid-token" },
          })
        )
      ).rejects.toMatchObject({ code: "UNAUTHORIZED", statusCode: 401 });
    });
  });

  describe("requireRole / 403", () => {
    it("menolak role global yang tidak tersedia pada schema/user", async () => {
      try {
        requireRole(activeUser, ["ADMIN"]);
      } catch (error) {
        await expectApiError(error, "FORBIDDEN", 403);
      }
    });

    it("menolak role global yang tidak termasuk allowlist", async () => {
      try {
        requireRole({ ...activeUser, role: "MEMBER" }, ["ADMIN"]);
      } catch (error) {
        await expectApiError(error, "FORBIDDEN", 403);
      }
    });

    it("mengizinkan role global yang cocok", () => {
      expect(() => requireRole({ ...activeUser, role: "ADMIN" }, ["ADMIN"])).not.toThrow();
    });
  });

  describe("requireMembership / 403", () => {
    it("menolak user yang bukan anggota tim", async () => {
      mocks.teamFindUnique.mockResolvedValue(null);
      try {
        await requireMembership("user-1", "team", "team-1");
      } catch (error) {
        await expectApiError(error, "FORBIDDEN", 403);
      }
    });

    it("menolak anggota tim dengan role yang tidak diizinkan", async () => {
      mocks.teamFindUnique.mockResolvedValue({ id: "membership-1", role: "MEMBER" });
      try {
        await requireMembership("user-1", "team", "team-1", ["OWNER", "ADMIN"]);
      } catch (error) {
        await expectApiError(error, "FORBIDDEN", 403);
      }
    });

    it("menolak user yang bukan anggota proyek", async () => {
      mocks.projectFindUnique.mockResolvedValue(null);
      try {
        await requireMembership("user-1", "project", "project-1");
      } catch (error) {
        await expectApiError(error, "FORBIDDEN", 403);
      }
    });

    it("mengembalikan keanggotaan yang role-nya diizinkan", async () => {
      mocks.projectFindUnique.mockResolvedValue({ id: "membership-1", role: "ADMIN" });
      await expect(
        requireMembership("user-1", "project", "project-1", ["ADMIN"])
      ).resolves.toEqual({ id: "membership-1", role: "ADMIN" });
    });
  });
});
