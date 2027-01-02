import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST as acceptInvitationPOST } from "@/app/api/team-invitations/accept/route";
import { POST as pusherAuthPOST } from "@/app/api/pusher/auth/route";
import { GET as dashboardGET } from "@/app/api/dashboard/route";
import { GET as listConversationsGET, POST as createConversationPOST } from "@/app/api/conversations/route";
import { GET as conversationGET } from "@/app/api/conversations/[conversationId]/route";
import { GET as listMessagesGET, POST as sendMessagePOST } from "@/app/api/conversations/[conversationId]/messages/route";
import { GET as listNotificationsGET, } from "@/app/api/notifications/route";
import { GET as unreadCountGET } from "@/app/api/notifications/unread-count/route";
import { PATCH as markReadPATCH } from "@/app/api/notifications/[notificationId]/read/route";
import { PATCH as readAllPATCH } from "@/app/api/notifications/read-all/route";
import { POST as createProjectPOST } from "@/app/api/projects/route";
import { GET as projectGET, PATCH as projectPATCH, DELETE as projectDELETE } from "@/app/api/projects/[projectId]/route";
import { GET as projectMembersGET } from "@/app/api/projects/[projectId]/members/route";
import { POST as createTaskPOST } from "@/app/api/projects/[projectId]/tasks/route";
import { GET as taskGET, PATCH as taskPATCH, DELETE as taskDELETE } from "@/app/api/tasks/[taskId]/route";
import { POST as createCommentPOST } from "@/app/api/projects/[projectId]/tasks/[taskId]/comments/route";
import { DELETE as removeTeamMemberDELETE, PATCH as updateTeamMemberPATCH } from "@/app/api/teams/[teamId]/members/[userId]/route";
import { POST as createInvitationPOST } from "@/app/api/teams/[teamId]/invitations/route";
import { createLoginSession } from "@/lib/auth-tokens";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { assertTestDatabase, integrationEnabled } from "./helpers/test-db";

type ApiJson = {
  success: boolean;
  data?: unknown;
  error?: { code: string; message: string };
  meta?: unknown;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value as Record<string, unknown>;
}

function makeRequest(
  path: string,
  options?: {
    method?: string;
    token?: string;
    body?: unknown;
    headers?: Record<string, string>;
  }
): Request {
  const headers: Record<string, string> = {
    ...(options?.token ? { authorization: `Bearer ${options.token}` } : {}),
    ...(options?.headers ?? {}),
  };
  let body: string | URLSearchParams | undefined;
  if (options?.body instanceof URLSearchParams) {
    body = options.body;
  } else if (options?.body !== undefined) {
    headers["content-type"] ??= "application/json";
    body = JSON.stringify(options.body);
  }
  return new Request(`http://localhost${path}`, {
    method: options?.method ?? (body ? "POST" : "GET"),
    headers,
    body,
  });
}

async function readJson(response: Response): Promise<ApiJson> {
  return (await response.json()) as ApiJson;
}

function context<T extends Record<string, string>>(params: T) {
  return { params: Promise.resolve(params) };
}

const runId = randomUUID().replace(/-/g, "").slice(0, 8);
const emailSuffix = `${runId}@example.test`;

type TestUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  token: string;
};

let owner: TestUser;
let admin: TestUser;
let member: TestUser;
let member2: TestUser;
let outsider: TestUser;
let teamId = "";
let mainProjectId = "";

const createdProjectIds: string[] = [];
const createdConversationIds: string[] = [];

async function createUser(
  key: string,
  name: string,
  passwordHash: string
): Promise<TestUser> {
  const user = await prisma.user.create({
    data: {
      name,
      username: `it27_${runId}_${key}`.slice(0, 30),
      email: `it27_${key}_${emailSuffix}`,
      passwordHash,
    },
  });
  const session = await createLoginSession(user.id);
  return {
    id: user.id,
    name,
    username: user.username ?? "",
    email: user.email ?? "",
    token: session.accessToken,
  };
}

describe.skipIf(!integrationEnabled)("integrasi inti #16-#25 pada niskala_test", () => {
  beforeAll(async () => {
    assertTestDatabase();
    const passwordHash = await hashPassword("integration-password-123");
    owner = await createUser("owner", "Owner Utama", passwordHash);
    admin = await createUser("admin", "Admin Tim", passwordHash);
    member = await createUser("member", "Anggota Tim", passwordHash);
    member2 = await createUser("member2", "Anggota Dua", passwordHash);
    outsider = await createUser("outsider", "Orang Luar", passwordHash);

    const team = await prisma.team.create({
      data: {
        name: `Tim IT27 ${runId}`,
        slug: `it27-team-${runId}`,
        createdById: owner.id,
        members: {
          create: [
            { userId: owner.id, role: "OWNER" },
            { userId: admin.id, role: "ADMIN" },
            { userId: member.id, role: "MEMBER" },
          ],
        },
      },
    });
    teamId = team.id;

    const project = await prisma.project.create({
      data: {
        name: `Proyek Utama IT27 ${runId}`,
        slug: `it27-main-${runId}`,
        createdById: owner.id,
        members: {
          create: [
            { userId: owner.id, role: "OWNER" },
            { userId: admin.id, role: "ADMIN" },
            { userId: member.id, role: "MEMBER" },
            { userId: member2.id, role: "MEMBER" },
          ],
        },
      },
    });
    mainProjectId = project.id;
    createdProjectIds.push(project.id);
  });

  afterAll(async () => {
    if (!integrationEnabled) return;
    assertTestDatabase();

    await prisma.conversation.deleteMany({
      where: { id: { in: createdConversationIds } },
    });
    await prisma.project.deleteMany({
      where: { id: { in: createdProjectIds } },
    });
    await prisma.team.deleteMany({ where: { id: teamId } });
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [owner, admin, member, member2, outsider]
            .filter(Boolean)
            .map((user) => user.email),
        },
      },
    });
  });

  it("menegakkan aturan OWNER/ADMIN tim dan alur undangan", async () => {
    const adminCannotTouchOwner = await updateTeamMemberPATCH(
      makeRequest(`/api/teams/${teamId}/members/${owner.id}`, {
        method: "PATCH",
        token: admin.token,
        body: { role: "MEMBER" },
      }),
      context({ teamId, userId: owner.id })
    );
    expect(adminCannotTouchOwner.status).toBe(403);

    const adminCannotRemoveOwner = await removeTeamMemberDELETE(
      makeRequest(`/api/teams/${teamId}/members/${owner.id}`, {
        method: "DELETE",
        token: admin.token,
      }),
      context({ teamId, userId: owner.id })
    );
    expect(adminCannotRemoveOwner.status).toBe(403);

    const lastOwnerCannotLeave = await removeTeamMemberDELETE(
      makeRequest(`/api/teams/${teamId}/members/${owner.id}`, {
        method: "DELETE",
        token: owner.token,
      }),
      context({ teamId, userId: owner.id })
    );
    expect(lastOwnerCannotLeave.status).toBe(400);

    const adminInviteOwner = await createInvitationPOST(
      makeRequest(`/api/teams/${teamId}/invitations`, {
        method: "POST",
        token: admin.token,
        body: { email: member2.email, role: "OWNER" },
      }),
      context({ teamId })
    );
    expect(adminInviteOwner.status).toBe(403);

    const invitationResponse = await createInvitationPOST(
      makeRequest(`/api/teams/${teamId}/invitations`, {
        method: "POST",
        token: owner.token,
        body: { email: member2.email, role: "MEMBER" },
      }),
      context({ teamId })
    );
    expect(invitationResponse.status).toBe(201);
    const invitationData = asRecord((await readJson(invitationResponse)).data);
    expect(invitationData.token).toEqual(expect.any(String));
    const invitationToken = invitationData.token as string;

    const wrongEmailAccept = await acceptInvitationPOST(
      makeRequest("/api/team-invitations/accept", {
        method: "POST",
        token: member.token,
        body: { token: invitationToken },
      })
    );
    expect(wrongEmailAccept.status).toBe(403);

    const acceptResponse = await acceptInvitationPOST(
      makeRequest("/api/team-invitations/accept", {
        method: "POST",
        token: member2.token,
        body: { token: invitationToken },
      })
    );
    expect(acceptResponse.status).toBe(200);
    await expect(readJson(acceptResponse)).resolves.toMatchObject({
      success: true,
      data: { teamId, role: "MEMBER" },
    });

    const membership = await prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId, userId: member2.id } },
    });
    expect(membership?.role).toBe("MEMBER");

    const replayAccept = await acceptInvitationPOST(
      makeRequest("/api/team-invitations/accept", {
        method: "POST",
        token: member2.token,
        body: { token: invitationToken },
      })
    );
    expect(replayAccept.status).toBe(404);
  });

  it("membatasi akses proyek dan soft delete hanya OWNER", async () => {
    const createResponse = await createProjectPOST(
      makeRequest("/api/projects", {
        method: "POST",
        token: owner.token,
        body: {
          name: `Proyek Buat ${runId}`,
          slug: `it27-create-${runId}`,
        },
      })
    );
    expect(createResponse.status).toBe(201);
    const createdProject = asRecord((await readJson(createResponse)).data);
    const projectId = createdProject.id as string;
    createdProjectIds.push(projectId);

    const outsiderDetail = await projectGET(
      makeRequest(`/api/projects/${projectId}`, { token: outsider.token }),
      context({ projectId })
    );
    expect(outsiderDetail.status).toBe(403);

    const outsiderList = await listProjects();
    expect(
      (outsiderList.data as Array<{ id: string }>).some(
        (project) => project.id === projectId
      )
    ).toBe(false);

    await prisma.projectMember.create({
      data: { projectId, userId: member.id, role: "MEMBER" },
    });

    const memberDetail = await projectGET(
      makeRequest(`/api/projects/${projectId}`, { token: member.token }),
      context({ projectId })
    );
    expect(memberDetail.status).toBe(200);

    const memberPatch = await projectPATCH(
      makeRequest(`/api/projects/${projectId}`, {
        method: "PATCH",
        token: member.token,
        body: { name: "Tidak boleh" },
      }),
      context({ projectId })
    );
    expect(memberPatch.status).toBe(403);

    const ownerPatch = await projectPATCH(
      makeRequest(`/api/projects/${projectId}`, {
        method: "PATCH",
        token: owner.token,
        body: { name: `Proyek Diubah ${runId}` },
      }),
      context({ projectId })
    );
    expect(ownerPatch.status).toBe(200);

    const membersResponse = await projectMembersGET(
      makeRequest(`/api/projects/${projectId}/members`, {
        token: member.token,
      }),
      context({ projectId })
    );
    expect(membersResponse.status).toBe(200);
    await expect(readJson(membersResponse)).resolves.toMatchObject({
      success: true,
      meta: { total: 2 },
    });

    const memberDelete = await projectDELETE(
      makeRequest(`/api/projects/${projectId}`, {
        method: "DELETE",
        token: member.token,
      }),
      context({ projectId })
    );
    expect(memberDelete.status).toBe(403);

    const ownerDelete = await projectDELETE(
      makeRequest(`/api/projects/${projectId}`, {
        method: "DELETE",
        token: owner.token,
      }),
      context({ projectId })
    );
    expect(ownerDelete.status).toBe(200);

    const afterDelete = await projectGET(
      makeRequest(`/api/projects/${projectId}`, { token: owner.token }),
      context({ projectId })
    );
    expect(afterDelete.status).toBe(404);

    const ownerList = await listProjects(owner.token);
    expect(
      (ownerList.data as Array<{ id: string }>).some(
        (project) => project.id === projectId
      )
    ).toBe(false);
  });

  it("membatasi akses task, role edit/hapus, komentar, dan notifikasi assign", async () => {
    const invalidAssignee = await createTaskPOST(
      makeRequest(`/api/projects/${mainProjectId}/tasks`, {
        method: "POST",
        token: owner.token,
        body: { title: "Task invalid", assigneeId: outsider.id },
      }),
      context({ projectId: mainProjectId })
    );
    expect(invalidAssignee.status).toBe(422);

    const createResponse = await createTaskPOST(
      makeRequest(`/api/projects/${mainProjectId}/tasks`, {
        method: "POST",
        token: owner.token,
        body: {
          title: `Task IT27 ${runId}`,
          description: "Logbook progres",
          assigneeId: member.id,
          priority: "HIGH",
        },
      }),
      context({ projectId: mainProjectId })
    );
    expect(createResponse.status).toBe(201);
    const taskId = asRecord((await readJson(createResponse)).data).id as string;

    const assignNotification = await prisma.notification.findFirst({
      where: { userId: member.id, type: "TASK_ASSIGNED" },
    });
    expect(assignNotification).not.toBeNull();

    const assigneePatch = await taskPATCH(
      makeRequest(`/api/tasks/${taskId}`, {
        method: "PATCH",
        token: member.token,
        body: { status: "DONE" },
      }),
      context({ taskId })
    );
    expect(assigneePatch.status).toBe(200);
    const patchedTask = asRecord((await readJson(assigneePatch)).data);
    expect(patchedTask.status).toBe("DONE");
    expect(patchedTask.completedAt).toEqual(expect.any(String));

    const otherMemberPatch = await taskPATCH(
      makeRequest(`/api/tasks/${taskId}`, {
        method: "PATCH",
        token: member2.token,
        body: { title: "Tidak boleh" },
      }),
      context({ taskId })
    );
    expect(otherMemberPatch.status).toBe(403);

    const outsiderGet = await taskGET(
      makeRequest(`/api/tasks/${taskId}`, { token: outsider.token }),
      context({ taskId })
    );
    expect(outsiderGet.status).toBe(403);

    const filteredList = await listTasks(
      mainProjectId,
      member.token,
      `status=DONE&assigneeId=${member.id}&page=1&limit=10`
    );
    expect(filteredList.status).toBe(200);
    const listPayload = await readJson(filteredList.response);
    expect(listPayload.meta).toMatchObject({ page: 1, limit: 10 });
    expect(
      (listPayload.data as Array<{ id: string }>).some((task) => task.id === taskId)
    ).toBe(true);

    const invalidQueryList = await listTasks(
      mainProjectId,
      owner.token,
      "sortBy=passwordHash"
    );
    expect(invalidQueryList.status).toBe(422);

    const commentResponse = await createCommentPOST(
      makeRequest(`/api/projects/${mainProjectId}/tasks/${taskId}/comments`, {
        method: "POST",
        token: member.token,
        body: { content: "  Progres terkirim  " },
      }),
      context({ projectId: mainProjectId, taskId })
    );
    expect(commentResponse.status).toBe(201);
    await expect(readJson(commentResponse)).resolves.toMatchObject({
      success: true,
      data: { content: "Progres terkirim", userId: member.id },
    });

    const outsiderComment = await createCommentPOST(
      makeRequest(`/api/projects/${mainProjectId}/tasks/${taskId}/comments`, {
        method: "POST",
        token: outsider.token,
        body: { content: "Menyusup" },
      }),
      context({ projectId: mainProjectId, taskId })
    );
    expect(outsiderComment.status).toBe(403);

    const adminDelete = await taskDELETE(
      makeRequest(`/api/tasks/${taskId}`, {
        method: "DELETE",
        token: admin.token,
      }),
      context({ taskId })
    );
    expect(adminDelete.status).toBe(200);

    const deletedTask = await taskGET(
      makeRequest(`/api/tasks/${taskId}`, { token: owner.token }),
      context({ taskId })
    );
    expect(deletedTask.status).toBe(404);

    const flatQueryRejected = await taskGET(
      makeRequest(`/api/tasks/${taskId}?include=all`, { token: owner.token }),
      context({ taskId })
    );
    expect(flatQueryRejected.status).toBe(422);
  });

  it("menegakkan keanggotaan chat, pesan, notifikasi NEW_MESSAGE, dan auth channel Pusher privat", async () => {
    const createConversation = await createConversationPOST(
      makeRequest("/api/conversations", {
        method: "POST",
        token: owner.token,
        body: {
          type: "GROUP",
          name: `Grup IT27 ${runId}`,
          memberIds: [member.id],
        },
      })
    );
    expect(createConversation.status).toBe(201);
    const conversationId = asRecord(
      (await readJson(createConversation)).data
    ).id as string;
    createdConversationIds.push(conversationId);

    const listResponse = await listConversationsGET(
      makeRequest("/api/conversations", { token: owner.token })
    );
    expect(listResponse.status).toBe(200);

    const outsiderConversation = await conversationGET(
      makeRequest(`/api/conversations/${conversationId}`, {
        token: outsider.token,
      }),
      context({ conversationId })
    );
    expect(outsiderConversation.status).toBe(403);

    const outsiderMessage = await sendMessagePOST(
      makeRequest(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        token: outsider.token,
        body: { content: "Menyusup" },
      }),
      context({ conversationId })
    );
    expect(outsiderMessage.status).toBe(403);

    const memberMessage = await sendMessagePOST(
      makeRequest(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        token: member.token,
        body: { content: "  Halo dari integrasi  " },
      }),
      context({ conversationId })
    );
    expect(memberMessage.status).toBe(201);
    await expect(readJson(memberMessage)).resolves.toMatchObject({
      success: true,
      data: { content: "Halo dari integrasi", senderId: member.id },
    });

    const newMessageNotification = await prisma.notification.findFirst({
      where: { userId: owner.id, type: "NEW_MESSAGE" },
    });
    expect(newMessageNotification).not.toBeNull();

    const history = await listMessagesGET(
      makeRequest(
        `/api/conversations/${conversationId}/messages?page=1&limit=20`,
        { token: member.token }
      ),
      context({ conversationId })
    );
    expect(history.status).toBe(200);
    const historyData = (await readJson(history)).data as Array<{
      content: string;
    }>;
    expect(historyData.some((item) => item.content === "Halo dari integrasi")).toBe(
      true
    );

    const outsiderHistory = await listMessagesGET(
      makeRequest(`/api/conversations/${conversationId}/messages`, {
        token: outsider.token,
      }),
      context({ conversationId })
    );
    expect(outsiderHistory.status).toBe(403);

    const channelName = `private-conversation-${conversationId}`;
    const pusherForm = new URLSearchParams({
      socket_id: "123.456",
      channel_name: channelName,
    });

    const outsiderPusher = await pusherAuthPOST(
      makeRequest("/api/pusher/auth", {
        method: "POST",
        token: outsider.token,
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: pusherForm,
      })
    );
    expect(outsiderPusher.status).toBe(403);

    const publicChannel = await pusherAuthPOST(
      makeRequest("/api/pusher/auth", {
        method: "POST",
        token: member.token,
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          socket_id: "123.456",
          channel_name: `conversation-${conversationId}`,
        }),
      })
    );
    expect(publicChannel.status).toBe(422);

    const memberPusher = await pusherAuthPOST(
      makeRequest("/api/pusher/auth", {
        method: "POST",
        token: member.token,
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: pusherForm,
      })
    );
    expect([200, 503]).toContain(memberPusher.status);
  });

  it("menghitung dashboard akurat untuk pengguna yang login", async () => {
    const createResponse = await createProjectPOST(
      makeRequest("/api/projects", {
        method: "POST",
        token: outsider.token,
        body: {
          name: `Proyek Dashboard ${runId}`,
          slug: `it27-dashboard-${runId}`,
        },
      })
    );
    expect(createResponse.status).toBe(201);
    const projectId = asRecord((await readJson(createResponse)).data)
      .id as string;
    createdProjectIds.push(projectId);

    await prisma.task.createMany({
      data: [
        {
          projectId,
          createdById: outsider.id,
          title: "Task TODO dashboard",
          status: "TODO",
        },
        {
          projectId,
          createdById: outsider.id,
          title: "Task DONE dashboard",
          status: "DONE",
          completedAt: new Date(),
        },
      ],
    });
    await prisma.notification.createMany({
      data: [
        {
          userId: outsider.id,
          type: "SYSTEM",
          title: "Unread",
          message: "Belum dibaca",
          isRead: false,
        },
        {
          userId: outsider.id,
          type: "SYSTEM",
          title: "Read",
          message: "Sudah dibaca",
          isRead: true,
          readAt: new Date(),
        },
      ],
    });

    const response = await dashboardGET(
      makeRequest("/api/dashboard", { token: outsider.token })
    );
    expect(response.status).toBe(200);
    const body = await readJson(response);
    expect(body).toMatchObject({
      success: true,
      data: {
        projectCount: 1,
        tasksByStatus: {
          TODO: 1,
          IN_PROGRESS: 0,
          REVIEW: 0,
          DONE: 1,
          BLOCKED: 0,
        },
        unreadNotifications: 1,
      },
    });
    const activity = (asRecord(body.data).recentActivity as unknown[]).length;
    expect(activity).toBeGreaterThanOrEqual(2);
  });

  it("membatasi notifikasi hanya milik pengguna dan idempotent mark-read", async () => {
    const notification = await prisma.notification.create({
      data: {
        userId: owner.id,
        type: "SYSTEM",
        title: `Notif IT27 ${runId}`,
        message: "Milik owner",
      },
    });

    const memberList = await listNotificationsGET(
      makeRequest("/api/notifications?page=1&limit=100", {
        token: member.token,
      })
    );
    expect(memberList.status).toBe(200);
    const memberListData = (await readJson(memberList)).data as Array<{
      id: string;
    }>;
    expect(memberListData.some((item) => item.id === notification.id)).toBe(
      false
    );

    const memberMark = await markReadPATCH(
      makeRequest(`/api/notifications/${notification.id}/read`, {
        method: "PATCH",
        token: member.token,
        body: {},
      }),
      context({ notificationId: notification.id })
    );
    expect(memberMark.status).toBe(403);

    const unreadBeforeResponse = await unreadCountGET(
      makeRequest("/api/notifications/unread-count", { token: owner.token })
    );
    const unreadBefore = asRecord(
      (await readJson(unreadBeforeResponse)).data
    ).count as number;

    const ownerMark = await markReadPATCH(
      makeRequest(`/api/notifications/${notification.id}/read`, {
        method: "PATCH",
        token: owner.token,
        body: {},
      }),
      context({ notificationId: notification.id })
    );
    expect(ownerMark.status).toBe(200);
    const firstRead = asRecord((await readJson(ownerMark)).data);

    const idempotentMark = await markReadPATCH(
      makeRequest(`/api/notifications/${notification.id}/read`, {
        method: "PATCH",
        token: owner.token,
        body: {},
      }),
      context({ notificationId: notification.id })
    );
    expect(idempotentMark.status).toBe(200);
    const secondRead = asRecord((await readJson(idempotentMark)).data);
    expect(secondRead.readAt).toBe(firstRead.readAt);

    const unreadAfterResponse = await unreadCountGET(
      makeRequest("/api/notifications/unread-count", { token: owner.token })
    );
    expect(
      asRecord((await readJson(unreadAfterResponse)).data).count
    ).toBe(unreadBefore - 1);

    const readAll = await readAllPATCH(
      makeRequest("/api/notifications/read-all", {
        method: "PATCH",
        token: owner.token,
        body: {},
      })
    );
    expect(readAll.status).toBe(200);

    const unreadZero = await unreadCountGET(
      makeRequest("/api/notifications/unread-count", { token: owner.token })
    );
    expect(asRecord((await readJson(unreadZero)).data).count).toBe(0);
  });
});

async function listProjects(token = outsider.token) {
  const { GET } = await import("@/app/api/projects/route");
  const response = await GET(
    makeRequest("/api/projects", { token })
  );
  expect(response.status).toBe(200);
  return readJson(response);
}

async function listTasks(
  projectId: string,
  token: string,
  query: string
) {
  const { GET } = await import(
    "@/app/api/projects/[projectId]/tasks/route"
  );
  const response = await GET(
    makeRequest(`/api/projects/${projectId}/tasks?${query}`, { token }),
    context({ projectId })
  );
  return { status: response.status, response };
}
