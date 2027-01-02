// app/api/auth/login/route.ts
import { ok } from "@/lib/api-response";
import { createLoginSession } from "@/lib/auth-tokens";
import { AppError, handleApiError } from "@/lib/errors";
import {
  verifyPassword,
  verifyPasswordForMissingUser,
} from "@/lib/password";
import { prisma } from "@/lib/prisma";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";
import { loginSchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
  try {
    assertNoQuery(request);
    const { email, password } = await parseJsonBody(request, loginSchema);

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        passwordHash: true,
        status: true,
      },
    });

    if (!user?.passwordHash) {
      await verifyPasswordForMissingUser(password);
      throw new AppError(
        "INVALID_CREDENTIALS",
        "Email atau password salah",
        401
      );
    }

    const passwordMatches = await verifyPassword(
      user.passwordHash,
      password
    );

    if (!passwordMatches || user.status !== "ACTIVE") {
      throw new AppError(
        "INVALID_CREDENTIALS",
        "Email atau password salah",
        401
      );
    }

    const tokens = await createLoginSession(user.id);
    const response = ok(tokens);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
