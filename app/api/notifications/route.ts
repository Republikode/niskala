import type { Prisma } from "@/app/generated/prisma/client";
import { requireAuth } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/errors";
import { notificationSelect } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { notificationsQuerySchema } from "@/lib/validation/notification";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const query = notificationsQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams)
    );

    const where: Prisma.NotificationWhereInput = {
      userId: user.id,
      ...(query.isRead !== undefined ? { isRead: query.isRead } : {}),
    };

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: notificationSelect,
      }),
      prisma.notification.count({ where }),
    ]);

    return ok(notifications, 200, {
      page: query.page,
      limit: query.limit,
      total,
      hasMore: query.page * query.limit < total,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
