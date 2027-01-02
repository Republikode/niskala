import { requireAuth } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";
import { emptyNotificationBodySchema } from "@/lib/validation/notification";

export async function PATCH(request: Request) {
  try {
    const user = await requireAuth(request);
    assertNoQuery(request);
    await parseJsonBody(request, emptyNotificationBodySchema);

    const result = await prisma.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });

    return ok({ updatedCount: result.count });
  } catch (error) {
    return handleApiError(error);
  }
}
