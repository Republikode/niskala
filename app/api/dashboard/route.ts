import type { Prisma, TaskStatus } from "@/app/generated/prisma/client";
import { requireAuth } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { assertNoQuery } from "@/lib/request-validation";
import { taskSelect } from "@/lib/task-access";

const RECENT_ACTIVITY_LIMIT = 5;

const TASK_STATUSES = [
  "TODO",
  "IN_PROGRESS",
  "REVIEW",
  "DONE",
  "BLOCKED",
] as const satisfies readonly TaskStatus[];

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    assertNoQuery(request);

    const accessibleTaskWhere: Prisma.TaskWhereInput = {
      project: {
        deletedAt: null,
        members: { some: { userId: user.id } },
      },
    };

    const [projectCount, taskGroups, unreadNotifications, recentActivity] =
      await Promise.all([
        prisma.project.count({
          where: {
            deletedAt: null,
            members: { some: { userId: user.id } },
          },
        }),
        prisma.task.groupBy({
          by: ["status"],
          where: accessibleTaskWhere,
          _count: { _all: true },
        }),
        prisma.notification.count({
          where: { userId: user.id, isRead: false },
        }),
        prisma.task.findMany({
          where: accessibleTaskWhere,
          orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
          take: RECENT_ACTIVITY_LIMIT,
          select: taskSelect,
        }),
      ]);

    const tasksByStatus: Record<TaskStatus, number> = Object.fromEntries(
      TASK_STATUSES.map((status) => [status, 0])
    ) as Record<TaskStatus, number>;

    for (const group of taskGroups) {
      tasksByStatus[group.status] = group._count._all;
    }

    return ok({
      projectCount,
      tasksByStatus,
      recentActivity,
      unreadNotifications,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
