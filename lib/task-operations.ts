// lib/task-operations.ts
import type { Prisma } from "@/app/generated/prisma/client";
import { requireAuth, requireMembership } from "./auth";
import { ok } from "./api-response";
import { AppError } from "./errors";
import { createNotification } from "./notifications";
import {
  assertNoQuery,
  parseJsonBody,
} from "./request-validation";
import { prisma } from "./prisma";
import {
  assertAssigneeIsProjectMember,
  taskSelect,
} from "./task-access";
import { updateTaskSchema } from "./validation/task";

async function findTaskForAccess(
  taskId: string,
  projectId?: string
) {
  const task = await prisma.task.findFirst({
    where: {
      id: taskId,
      ...(projectId ? { projectId } : {}),
      project: { deletedAt: null },
    },
    select: {
      id: true,
      projectId: true,
      createdById: true,
      assigneeId: true,
      status: true,
      completedAt: true,
    },
  });

  if (!task) {
    throw new AppError("NOT_FOUND", "Task tidak ditemukan", 404);
  }

  return task;
}

export async function getTaskDetail(
  request: Request,
  taskId: string,
  projectId?: string
) {
  const user = await requireAuth(request);
  assertNoQuery(request);
  const task = await findTaskForAccess(taskId, projectId);
  await requireMembership(user.id, "project", task.projectId);

  const detail = await prisma.task.findUnique({
    where: { id: task.id },
    select: taskSelect,
  });

  if (!detail) {
    throw new AppError("NOT_FOUND", "Task tidak ditemukan", 404);
  }

  return ok(detail);
}

export async function patchTask(
  request: Request,
  taskId: string,
  projectId?: string
) {
  const user = await requireAuth(request);
  assertNoQuery(request);
  const task = await findTaskForAccess(taskId, projectId);
  const membership = await requireMembership(user.id, "project", task.projectId);

  const isProjectAdmin =
    membership.role === "OWNER" || membership.role === "ADMIN";
  const isTaskOwner =
    task.createdById === user.id || task.assigneeId === user.id;

  if (!isProjectAdmin && !isTaskOwner) {
    throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
  }

  const body = await parseJsonBody(request, updateTaskSchema);

  if (body.assigneeId !== undefined) {
    await assertAssigneeIsProjectMember(task.projectId, body.assigneeId);
  }

  const data: Prisma.TaskUpdateInput = {};
  if (body.title !== undefined) data.title = body.title;
  if (body.description !== undefined) data.description = body.description;
  if (body.status !== undefined) {
    data.status = body.status;
    if (body.status === "DONE") {
      data.completedAt = task.completedAt ?? new Date();
    } else {
      data.completedAt = null;
    }
  }
  if (body.priority !== undefined) data.priority = body.priority;
  if (body.assigneeId !== undefined) {
    data.assignee = body.assigneeId
      ? { connect: { id: body.assigneeId } }
      : { disconnect: true };
  }
  if (body.dueDate !== undefined) data.dueDate = body.dueDate;
  if (body.position !== undefined) data.position = body.position;

  const updated = await prisma.task.update({
    where: { id: task.id },
    data,
    select: taskSelect,
  });

  if (
    body.assigneeId &&
    body.assigneeId !== task.assigneeId &&
    body.assigneeId !== user.id
  ) {
    await createNotification({
      userId: body.assigneeId,
      type: "TASK_ASSIGNED",
      title: "Task ditugaskan kepada Anda",
      message: `Anda ditugaskan pada task "${updated.title}"`,
      link: `/tasks/${updated.id}`,
    });
  }

  return ok(updated);
}

export async function removeTask(
  request: Request,
  taskId: string,
  projectId?: string
) {
  const user = await requireAuth(request);
  assertNoQuery(request);
  const task = await findTaskForAccess(taskId, projectId);
  const membership = await requireMembership(user.id, "project", task.projectId);

  const isProjectAdmin =
    membership.role === "OWNER" || membership.role === "ADMIN";
  const isCreator = task.createdById === user.id;

  if (!isProjectAdmin && !isCreator) {
    throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
  }

  await prisma.task.delete({ where: { id: task.id } });
  return ok({ deleted: true });
}
