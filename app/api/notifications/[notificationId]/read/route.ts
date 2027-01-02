import { requireAuth } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { AppError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";
import {
  emptyNotificationBodySchema,
  notificationIdParamsSchema,
} from "@/lib/validation/notification";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ notificationId: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { notificationId } = notificationIdParamsSchema.parse(
      await context.params
    );
    assertNoQuery(request);
    await parseJsonBody(request, emptyNotificationBodySchema);

    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      select: { id: true, userId: true, isRead: true, readAt: true },
    });

    if (!notification) {
      throw new AppError("NOT_FOUND", "Notifikasi tidak ditemukan", 404);
    }

    if (notification.userId !== user.id) {
      throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
    }

    if (notification.isRead) {
      return ok({
        id: notification.id,
        isRead: true,
        readAt: notification.readAt,
      });
    }

    const updated = await prisma.notification.update({
      where: { id: notification.id },
      data: { isRead: true, readAt: new Date() },
      select: { id: true, isRead: true, readAt: true },
    });

    return ok({
      id: updated.id,
      isRead: updated.isRead,
      readAt: updated.readAt,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
