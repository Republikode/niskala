// app/api/me/password/route.ts
import { ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/errors";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";
import { changePasswordSchema } from "@/lib/validation/me";

export async function PATCH(request: Request) {
  try {
    assertNoQuery(request);
    const currentUser = await requireAuth(request);
    const { currentPassword, newPassword } = await parseJsonBody(
      request,
      changePasswordSchema
    );

    const user = await prisma.user.findUnique({
      where: { id: currentUser.id },
      select: { passwordHash: true },
    });

    if (!user?.passwordHash) {
      throw new AppError(
        "BAD_REQUEST",
        "Akun ini belum memiliki password",
        400
      );
    }

    const currentPasswordMatches = await verifyPassword(
      user.passwordHash,
      currentPassword
    );

    if (!currentPasswordMatches) {
      throw new AppError(
        "INVALID_CREDENTIALS",
        "Password saat ini salah",
        401
      );
    }

    const newPasswordHash = await hashPassword(newPassword);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: currentUser.id },
        data: { passwordHash: newPasswordHash },
      });

      await tx.refreshToken.updateMany({
        where: {
          userId: currentUser.id,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
    });

    const response = ok({ updated: true });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
