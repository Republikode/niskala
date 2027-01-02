import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  requireMembership: vi.fn(),
  teamFindMany: vi.fn(),
  teamCount: vi.fn(),
  teamFindUnique: vi.fn(),
  teamMemberFindMany: vi.fn(),
  teamMemberCount: vi.fn(),
  teamMemberFindUnique: vi.fn(),
  teamMemberFindFirst: vi.fn(),
  teamMemberUpdate: vi.fn(),
  teamMemberDelete: vi.fn(),
  teamInvitationCreate: vi.fn(),
  teamInvitationFindUnique: vi.fn(),
  userFindFirst: vi.fn(),
  notificationCreate: vi.fn(),
  transaction: vi.fn(),
  txTeamMemberUpsert: vi.fn(),
  txTeamInvitationUpdate: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: mocks.requireAuth,
  requireMembership: mocks.requireMembership,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    team: {
      findMany: mocks.teamFindMany,
      count: mocks.teamCount,
      findUnique: mocks.teamFindUnique,
    },
    teamMember: {
      findMany: mocks.teamMemberFindMany,
      count: mocks.teamMemberCount,
      findUnique: mocks.teamMemberFindUnique,
      findFirst: mocks.teamMemberFindFirst,
      update: mocks.teamMemberUpdate,
      delete: mocks.teamMemberDelete,
    },
    teamInvitation: {
      create: mocks.teamInvitationCreate,
      findUnique: mocks.teamInvitationFindUnique,
    },
    user: { findFirst: mocks.userFindFirst },
    notification: { create: mocks.notificationCreate },
    $transaction: mocks.transaction,
  },
}));

import { GET as listTeamsGET } from "@/app/api/teams/route";
import { GET as listTeamMembersGET } from "@/app/api/teams/[teamId]/members/route";
import {
  DELETE as deleteTeamMemberDELETE,
  GET as teamMemberGET,
  PATCH as teamMemberPATCH,
} from "@/app/api/teams/[teamId]/members/[userId]/route";
import { POST as createInvitationPOST } from "@/app/api/teams/[teamId]/invitations/route";
import { POST as acceptInvitationPOST } from "@/app/api/team-invitations/accept/route";

const BASE_URL = "http://localhost/api";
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

function teamParams(teamId = "team-1") {
  return { params: Promise.resolve({ teamId }) };
}

function memberParams(teamId = "team-1", userId = "user-2") {
  return { params: Promise.resolve({ teamId, userId }) };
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
  mocks.teamFindMany.mockResolvedValue([
    { id: "team-1", name: "Tim Internal", slug: "tim-internal" },
  ]);
  mocks.teamCount.mockResolvedValue(1);
  mocks.teamFindUnique.mockResolvedValue({ name: "Tim Internal" });
  mocks.teamMemberFindMany.mockResolvedValue([
    {
      userId: activeUser.id,
      role: "OWNER",
      joinedAt: NOW,
      user: {
        name: "Ayu",
        username: "ayu",
        email: "ayu@example.test",
        image: null,
      },
    },
  ]);
  mocks.teamMemberCount.mockResolvedValue(1);
  mocks.teamMemberFindUnique.mockResolvedValue({
    userId: "user-2",
    role: "MEMBER",
    joinedAt: NOW,
    user: {
      name: "Bima",
      username: "bima",
      email: "bima@example.test",
      image: null,
    },
  });
  mocks.teamMemberFindFirst.mockResolvedValue(null);
  mocks.teamMemberUpdate.mockResolvedValue({
    userId: "user-2",
    role: "ADMIN",
  });
  mocks.teamMemberDelete.mockResolvedValue({});
  mocks.teamInvitationCreate.mockResolvedValue({
    id: "invite-1",
    email: "baru@example.test",
    role: "MEMBER",
    token: "token-undangan-abc",
    expiresAt: new Date("2027-01-10T10:00:00.000Z"),
  });
  mocks.teamInvitationFindUnique.mockResolvedValue(null);
  mocks.userFindFirst.mockResolvedValue({ id: "user-baru" });
  mocks.notificationCreate.mockResolvedValue({ id: "notification-1" });
  mocks.txTeamMemberUpsert.mockResolvedValue({});
  mocks.txTeamInvitationUpdate.mockResolvedValue({});
  mocks.transaction.mockImplementation(async (callback) =>
    callback({
      teamMember: { upsert: mocks.txTeamMemberUpsert },
      teamInvitation: { update: mocks.txTeamInvitationUpdate },
    })
  );
});

describe("team routes", () => {
  it("mengembalikan 401 tanpa autentikasi pada daftar tim", async () => {
    mocks.requireAuth.mockRejectedValueOnce(unauthorized());

    const response = await listTeamsGET(new Request(`${BASE_URL}/teams`));
    expect(response.status).toBe(401);
  });

  it("mendaftar tim yang diikuti pengguna dengan paginasi", async () => {
    const response = await listTeamsGET(
      authRequest(`${BASE_URL}/teams?page=1&limit=20`)
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: [{ id: "team-1", slug: "tim-internal" }],
      meta: { page: 1, limit: 20, total: 1, hasMore: false },
    });
    expect(mocks.teamFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { members: { some: { userId: activeUser.id } } },
        skip: 0,
        take: 20,
      })
    );
  });

  it("menolak daftar anggota tim untuk non-anggota dengan 403", async () => {
    mocks.requireMembership.mockRejectedValueOnce(forbidden());

    const response = await listTeamMembersGET(
      authRequest(`${BASE_URL}/teams/team-1/members`),
      teamParams()
    );

    expect(response.status).toBe(403);
    expect(mocks.teamMemberFindMany).not.toHaveBeenCalled();
  });

  it("mengembalikan daftar anggota tim untuk anggota", async () => {
    const response = await listTeamMembersGET(
      authRequest(`${BASE_URL}/teams/team-1/members?search=ayu`),
      teamParams()
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: [
        {
          userId: activeUser.id,
          name: "Ayu",
          role: "OWNER",
        },
      ],
      meta: { page: 1, limit: 20, total: 1, hasMore: false },
    });
  });

  it("menolak detail anggota untuk non-anggota dengan 403", async () => {
    mocks.requireMembership.mockRejectedValueOnce(forbidden());

    const response = await teamMemberGET(
      authRequest(`${BASE_URL}/teams/team-1/members/user-2`),
      memberParams()
    );

    expect(response.status).toBe(403);
  });

  it("mengembalikan 404 detail anggota yang tidak ditemukan", async () => {
    mocks.teamMemberFindUnique.mockResolvedValueOnce(null);

    const response = await teamMemberGET(
      authRequest(`${BASE_URL}/teams/team-1/members/missing`),
      memberParams("team-1", "missing")
    );

    expect(response.status).toBe(404);
  });

  it("menolak perubahan role oleh non-admin tim dengan 403", async () => {
    mocks.requireMembership.mockRejectedValueOnce(forbidden());

    const response = await teamMemberPATCH(
      jsonRequest(`${BASE_URL}/teams/team-1/members/user-2`, "PATCH", {
        role: "ADMIN",
      }),
      memberParams()
    );

    expect(response.status).toBe(403);
    expect(mocks.teamMemberUpdate).not.toHaveBeenCalled();
  });

  it("menolak ADMIN menetapkan atau mengubah OWNER dengan 403", async () => {
    mocks.requireMembership.mockResolvedValue({
      id: "membership-1",
      role: "ADMIN",
    });

    const promoteOwner = await teamMemberPATCH(
      jsonRequest(`${BASE_URL}/teams/team-1/members/user-2`, "PATCH", {
        role: "OWNER",
      }),
      memberParams()
    );
    expect(promoteOwner.status).toBe(403);

    mocks.teamMemberFindUnique.mockResolvedValueOnce({ role: "OWNER" });
    const demoteOwner = await teamMemberPATCH(
      jsonRequest(`${BASE_URL}/teams/team-1/members/user-2`, "PATCH", {
        role: "MEMBER",
      }),
      memberParams()
    );
    expect(demoteOwner.status).toBe(403);
    expect(mocks.teamMemberUpdate).not.toHaveBeenCalled();
  });

  it("menolak OWNER terakhir diturunkan/dihapus dari OWNER", async () => {
    mocks.requireMembership.mockResolvedValue({
      id: "membership-1",
      role: "OWNER",
    });
    mocks.teamMemberFindUnique.mockResolvedValue({ role: "OWNER" });
    mocks.teamMemberCount.mockResolvedValue(1);

    const demote = await teamMemberPATCH(
      jsonRequest(`${BASE_URL}/teams/team-1/members/user-1`, "PATCH", {
        role: "ADMIN",
      }),
      memberParams("team-1", "user-1")
    );
    expect(demote.status).toBe(400);
    expect(mocks.teamMemberUpdate).not.toHaveBeenCalled();

    const remove = await deleteTeamMemberDELETE(
      authRequest(`${BASE_URL}/teams/team-1/members/user-1`, {
        method: "DELETE",
      }),
      memberParams("team-1", "user-1")
    );
    expect(remove.status).toBe(400);
    expect(mocks.teamMemberDelete).not.toHaveBeenCalled();
  });

  it("mengizinkan OWNER menurunkan OWNER lain selama masih ada OWNER tersisa", async () => {
    mocks.requireMembership.mockResolvedValueOnce({
      id: "membership-1",
      role: "OWNER",
    });
    mocks.teamMemberFindUnique.mockResolvedValueOnce({ role: "OWNER" });
    mocks.teamMemberCount.mockResolvedValueOnce(2);

    const response = await teamMemberPATCH(
      jsonRequest(`${BASE_URL}/teams/team-1/members/user-2`, "PATCH", {
        role: "ADMIN",
      }),
      memberParams()
    );

    expect(response.status).toBe(200);
    expect(mocks.teamMemberUpdate).toHaveBeenCalledWith({
      where: { teamId_userId: { teamId: "team-1", userId: "user-2" } },
      data: { role: "ADMIN" },
      select: { userId: true, role: true },
    });
  });

  it("menolak PATCH anggota dengan Content-Type salah, field asing, atau query asing", async () => {
    mocks.requireMembership.mockResolvedValue({
      id: "membership-1",
      role: "OWNER",
    });

    const contentType = await teamMemberPATCH(
      authRequest(`${BASE_URL}/teams/team-1/members/user-2`, {
        method: "PATCH",
        headers: { "content-type": "text/plain" },
        body: JSON.stringify({ role: "ADMIN" }),
      }),
      memberParams()
    );
    expect(contentType.status).toBe(400);

    const foreignField = await teamMemberPATCH(
      jsonRequest(`${BASE_URL}/teams/team-1/members/user-2`, "PATCH", {
        role: "ADMIN",
        teamId: "team-lain",
      }),
      memberParams()
    );
    expect(foreignField.status).toBe(422);

    const query = await teamMemberPATCH(
      jsonRequest(`${BASE_URL}/teams/team-1/members/user-2?force=1`, "PATCH", {
        role: "ADMIN",
      }),
      memberParams()
    );
    expect(query.status).toBe(422);
  });

  it("menolak ADMIN menghapus OWNER dan mengizinkan OWNER menghapus anggota biasa", async () => {
    mocks.requireMembership.mockResolvedValueOnce({
      id: "membership-1",
      role: "ADMIN",
    });
    mocks.teamMemberFindUnique.mockResolvedValueOnce({ role: "OWNER" });

    const adminRemoveOwner = await deleteTeamMemberDELETE(
      authRequest(`${BASE_URL}/teams/team-1/members/user-2`, {
        method: "DELETE",
      }),
      memberParams()
    );
    expect(adminRemoveOwner.status).toBe(403);

    mocks.requireMembership.mockResolvedValueOnce({
      id: "membership-1",
      role: "OWNER",
    });
    mocks.teamMemberFindUnique.mockResolvedValueOnce({ role: "MEMBER" });

    const ownerRemoveMember = await deleteTeamMemberDELETE(
      authRequest(`${BASE_URL}/teams/team-1/members/user-2`, {
        method: "DELETE",
      }),
      memberParams()
    );
    expect(ownerRemoveMember.status).toBe(200);
    expect(mocks.teamMemberDelete).toHaveBeenCalledWith({
      where: { teamId_userId: { teamId: "team-1", userId: "user-2" } },
    });
  });

  it("menolak undangan OWNER oleh ADMIN dan mengembalikan token sekali saat OWNER membuat undangan", async () => {
    mocks.requireMembership.mockResolvedValueOnce({
      id: "membership-1",
      role: "ADMIN",
    });

    const adminInviteOwner = await createInvitationPOST(
      jsonRequest(`${BASE_URL}/teams/team-1/invitations`, "POST", {
        email: "baru@example.test",
        role: "OWNER",
      }),
      teamParams()
    );
    expect(adminInviteOwner.status).toBe(403);
    expect(mocks.teamInvitationCreate).not.toHaveBeenCalled();

    mocks.requireMembership.mockResolvedValueOnce({
      id: "membership-1",
      role: "OWNER",
    });

    const response = await createInvitationPOST(
      jsonRequest(`${BASE_URL}/teams/team-1/invitations`, "POST", {
        email: "  Baru@Example.Test ",
        role: "MEMBER",
      }),
      teamParams()
    );
    const body = await json(response);

    expect(response.status).toBe(201);
    expect(body).toMatchObject({
      success: true,
      data: {
        id: "invite-1",
        email: "baru@example.test",
        token: "token-undangan-abc",
      },
    });
    expect(mocks.teamInvitationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          teamId: "team-1",
          email: "baru@example.test",
          role: "MEMBER",
          invitedById: activeUser.id,
          token: expect.stringMatching(/^[0-9a-f]{64}$/),
          expiresAt: expect.any(Date),
        }),
        select: expect.objectContaining({ token: true }),
      })
    );
    expect(mocks.notificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-baru",
          type: "TEAM_INVITATION",
        }),
      })
    );
  });

  it("menolak undangan duplikat untuk anggota aktif dengan 409", async () => {
    mocks.requireMembership.mockResolvedValueOnce({
      id: "membership-1",
      role: "ADMIN",
    });
    mocks.teamMemberFindFirst.mockResolvedValueOnce({ id: "member-1" });

    const response = await createInvitationPOST(
      jsonRequest(`${BASE_URL}/teams/team-1/invitations`, "POST", {
        email: "baru@example.test",
        role: "MEMBER",
      }),
      teamParams()
    );

    expect(response.status).toBe(409);
    expect(mocks.teamInvitationCreate).not.toHaveBeenCalled();
  });

  it("menolak undangan dengan query asing atau Content-Type salah", async () => {
    mocks.requireMembership.mockResolvedValue({
      id: "membership-1",
      role: "ADMIN",
    });

    const query = await createInvitationPOST(
      jsonRequest(`${BASE_URL}/teams/team-1/invitations?sendEmail=1`, "POST", {
        email: "baru@example.test",
        role: "MEMBER",
      }),
      teamParams()
    );
    expect(query.status).toBe(422);

    const contentType = await createInvitationPOST(
      authRequest(`${BASE_URL}/teams/team-1/invitations`, {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: JSON.stringify({
          email: "baru@example.test",
          role: "MEMBER",
        }),
      }),
      teamParams()
    );
    expect(contentType.status).toBe(400);
  });

  it("menolak accept invitation dengan email tidak sesuai atau undangan kedaluwarsa", async () => {
    const invitation = {
      id: "invite-1",
      teamId: "team-1",
      email: "orang-lain@example.test",
      role: "MEMBER" as const,
      token: "token-1",
      invitedById: "user-2",
      acceptedAt: null,
      expiresAt: new Date("2027-01-10T10:00:00.000Z"),
    };
    mocks.teamInvitationFindUnique.mockResolvedValueOnce(invitation);

    const wrongEmail = await acceptInvitationPOST(
      jsonRequest(`${BASE_URL}/team-invitations/accept`, "POST", {
        token: "token-1",
      })
    );
    expect(wrongEmail.status).toBe(403);

    mocks.teamInvitationFindUnique.mockResolvedValueOnce({
      ...invitation,
      email: activeUser.email,
      expiresAt: new Date("2020-01-01T00:00:00.000Z"),
    });
    const expired = await acceptInvitationPOST(
      jsonRequest(`${BASE_URL}/team-invitations/accept`, "POST", {
        token: "token-1",
      })
    );
    expect(expired.status).toBe(404);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("menerima undangan tim dengan email cocok dan mencatat keanggotaan", async () => {
    const invitation = {
      id: "invite-1",
      teamId: "team-1",
      email: "AYU@EXAMPLE.TEST",
      role: "ADMIN" as const,
      token: "token-1",
      invitedById: "user-2",
      acceptedAt: null,
      expiresAt: new Date("2027-01-10T10:00:00.000Z"),
    };
    mocks.teamInvitationFindUnique.mockResolvedValueOnce(invitation);

    const response = await acceptInvitationPOST(
      jsonRequest(`${BASE_URL}/team-invitations/accept`, "POST", {
        token: "token-1",
      })
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: { teamId: "team-1", role: "ADMIN" },
    });
    expect(mocks.txTeamMemberUpsert).toHaveBeenCalledWith({
      where: {
        teamId_userId: { teamId: "team-1", userId: activeUser.id },
      },
      create: {
        teamId: "team-1",
        userId: activeUser.id,
        role: "ADMIN",
      },
      update: { role: "ADMIN" },
    });
    expect(mocks.txTeamInvitationUpdate).toHaveBeenCalledWith({
      where: { id: "invite-1" },
      data: { acceptedAt: expect.any(Date) },
    });
    expect(mocks.notificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-2",
          type: "TEAM_INVITATION",
        }),
      })
    );
  });

  it("menolak accept invitation dengan query asing, body invalid, atau tanpa autentikasi", async () => {
    const query = await acceptInvitationPOST(
      jsonRequest(`${BASE_URL}/team-invitations/accept?debug=1`, "POST", {
        token: "token-1",
      })
    );
    expect(query.status).toBe(422);

    const invalidBody = await acceptInvitationPOST(
      jsonRequest(`${BASE_URL}/team-invitations/accept`, "POST", {
        token: "",
      })
    );
    expect(invalidBody.status).toBe(422);

    mocks.requireAuth.mockRejectedValueOnce(unauthorized());
    const noAuth = await acceptInvitationPOST(
      jsonRequest(`${BASE_URL}/team-invitations/accept`, "POST", {
        token: "token-1",
      })
    );
    expect(noAuth.status).toBe(401);
  });
});
