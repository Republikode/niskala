import { z } from "zod";
import type { Prisma } from "@/app/generated/prisma/client";
import { requireAuth, requireMembership } from "@/lib/auth";
import { created, ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/errors";
import { createNotification } from "@/lib/notifications";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";
import { prisma } from "@/lib/prisma";
import {
  assertAssigneeIsProjectMember,
  requireActiveProject,
  taskSelect,
} from "@/lib/task-access";
import {
  createTaskSchema,
  projectTasksQuerySchema,
} from "@/lib/validation/task";

const paramsSchema = z
  .object({ projectId: z.string().min(1).max(191) })
  .strict();

export async function GET(
  request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { projectId } = paramsSchema.parse(await context.params);
    const query = projectTasksQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams)
    );
    await requireActiveProject(projectId);
    await requireMembership(user.id, "project", projectId);

    const where: Prisma.TaskWhereInput = {
      projectId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.assigneeId ? { assigneeId: query.assigneeId } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search } },
              { description: { contains: query.search } },
            ],
          }
        : {}),
    };
    const orderBy = {
      [query.sortBy]: query.sortOrder,
    } as Prisma.TaskOrderByWithRelationInput;

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        orderBy,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: taskSelect,
      }),
      prisma.task.count({ where }),
    ]);

    return ok(tasks, 200, {
      page: query.page,
      limit: query.limit,
      total,
      hasMore: query.page * query.limit < total,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { projectId } = paramsSchema.parse(await context.params);
    assertNoQuery(request);
    await requireActiveProject(projectId);
    await requireMembership(user.id, "project", projectId);

    const body = await parseJsonBody(request, createTaskSchema);
    await assertAssigneeIsProjectMember(projectId, body.assigneeId);

    const task = await prisma.task.create({
      data: {
        projectId,
        createdById: user.id,
        title: body.title,
        ...(body.description !== undefined
          ? { description: body.description }
          : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.priority !== undefined ? { priority: body.priority } : {}),
        ...(body.assigneeId !== undefined
          ? { assigneeId: body.assigneeId }
          : {}),
        ...(body.dueDate !== undefined ? { dueDate: body.dueDate } : {}),
        ...(body.position !== undefined ? { position: body.position } : {}),
        ...(body.status === "DONE" ? { completedAt: new Date() } : {}),
      },
      select: taskSelect,
    });

    if (task.assigneeId && task.assigneeId !== user.id) {
      await createNotification({
        userId: task.assigneeId,
        type: "TASK_ASSIGNED",
        title: "Task baru ditugaskan",
        message: `Anda ditugaskan pada task "${task.title}"`,
        link: `/tasks/${task.id}`,
      });
    }

    return created(task);
  } catch (error) {
    return handleApiError(error);
  }
}
