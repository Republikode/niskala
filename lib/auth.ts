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

/** Global role is intentionally absent from User until its assignment policy is defined. */
export type GlobalRole = "ADMIN" | "MEMBER";
export type MembershipResource = "team" | "project";
export type MembershipRole = "OWNER" | "ADMIN" | "MEMBER";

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

/**
 * Require one of the supplied global roles. The current User schema has no
 * global role, so global-role authorization fails closed until one is modeled.
 */
export function requireRole(
  user: AuthenticatedUser & { role?: GlobalRole | null },
  allowedRoles: readonly GlobalRole[]
): void {
  if (!user.role || !allowedRoles.includes(user.role)) {
    throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
  }
}

/** Require membership in a team/project, optionally restricted to given roles. */
export async function requireMembership(
  userId: string,
  resource: MembershipResource,
  resourceId: string,
  allowedRoles?: readonly MembershipRole[]
): Promise<{ id: string; role: MembershipRole }> {
  const membership =
    resource === "team"
      ? await prisma.teamMember.findUnique({
          where: { teamId_userId: { teamId: resourceId, userId } },
          select: { id: true, role: true },
        })
      : await prisma.projectMember.findUnique({
          where: { projectId_userId: { projectId: resourceId, userId } },
          select: { id: true, role: true },
        });

  if (!membership || (allowedRoles && !allowedRoles.includes(membership.role))) {
    throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
  }

  return membership;
}
