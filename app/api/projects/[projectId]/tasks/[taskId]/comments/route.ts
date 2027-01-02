import { requireAuth, requireMembership } from "@/lib/auth";
import { created, ok } from "@/lib/api-response";
import { AppError, handleApiError } from "@/lib/errors";
import { parseJsonBody } from "@/lib/request-validation";
import { prisma } from "@/lib/prisma";
import { taskCommentSelect } from "@/lib/task-access";
import {
  commentsQuerySchema,
  createCommentSchema,
  projectTaskParamsSchema,
} from "@/lib/validation/task";

export async function GET(
  request: Request,
  context: {
    params: Promise<{ projectId: string; taskId: string }>;
  }
) {
  try {
    const user = await requireAuth(request);
    const { projectId, taskId } = projectTaskParamsSchema.parse(
      await context.params
    );
    const query = commentsQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams)
    );
    await requireMembership(user.id, "project", projectId);

    const task = await prisma.task.findFirst({
      where: { id: taskId, projectId, project: { deletedAt: null } },
      select: { id: true },
    });
    if (!task) {
      throw new AppError("NOT_FOUND", "Task tidak ditemukan", 404);
    }

    const where = { taskId };
    const [comments, total] = await Promise.all([
      prisma.taskComment.findMany({
        where,
        orderBy: { createdAt: "asc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: taskCommentSelect,
      }),
      prisma.taskComment.count({ where }),
    ]);

    return ok(comments, 200, {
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
  context: {
    params: Promise<{ projectId: string; taskId: string }>;
  }
) {
  try {
    const user = await requireAuth(request);
    const { projectId, taskId } = projectTaskParamsSchema.parse(
      await context.params
    );
    await requireMembership(user.id, "project", projectId);

    const task = await prisma.task.findFirst({
      where: { id: taskId, projectId, project: { deletedAt: null } },
      select: { id: true },
    });
    if (!task) {
      throw new AppError("NOT_FOUND", "Task tidak ditemukan", 404);
    }

    const body = await parseJsonBody(request, createCommentSchema);
    const comment = await prisma.taskComment.create({
      data: {
        taskId: task.id,
        userId: user.id,
        content: body.content,
      },
      select: taskCommentSelect,
    });

    return created(comment);
  } catch (error) {
    return handleApiError(error);
  }
}
