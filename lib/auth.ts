// lib/auth.ts
import type { Prisma } from "@/app/generated/prisma/client";
import { AppError } from "./errors";
import { prisma } from "./prisma";
import { verifyAccessToken } from "./auth-tokens";

export const profileSelect = {
  id: true,
  name: true,
  username: true,
  email: true,
  image: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export type AuthenticatedUser = Prisma.UserGetPayload<{
  select: typeof profileSelect;
}>;

export async function requireAuth(
  request: Request
): Promise<AuthenticatedUser> {
  const authorization = request.headers.get("authorization");
  const match = authorization
    ? /^Bearer\s+([^\s]+)$/i.exec(authorization.trim())
    : null;

  if (!match) {
    throw new AppError(
      "UNAUTHORIZED",
      "Autentikasi diperlukan",
      401
    );
  }

  const userId = await verifyAccessToken(match[1]);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: profileSelect,
  });

  if (!user || user.status !== "ACTIVE") {
    throw new AppError(
      "UNAUTHORIZED",
      "Akun tidak ditemukan atau tidak aktif",
      401
    );
  }

  return user;
}
