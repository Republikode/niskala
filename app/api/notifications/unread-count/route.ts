import { requireAuth } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { assertNoQuery } from "@/lib/request-validation";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    assertNoQuery(request);

    const count = await prisma.notification.count({
      where: { userId: user.id, isRead: false },
    });

    return ok({ count });
  } catch (error) {
    return handleApiError(error);
  }
}
