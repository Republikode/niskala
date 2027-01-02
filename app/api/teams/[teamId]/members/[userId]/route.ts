import { z } from "zod";
import { AppError, handleApiError } from "@/lib/errors";
import { requireAuth, requireMembership } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

const paramsSchema = z.object({ teamId: z.string().min(1), userId: z.string().min(1) }).strict();
const roleSchema = z.object({ role: z.enum(["OWNER", "ADMIN", "MEMBER"]) }).strict();

export async function GET(request: Request, context: { params: Promise<{ teamId: string; userId: string }> }) {
  try {
    const actor = await requireAuth(request);
    const { teamId, userId } = paramsSchema.parse(await context.params);
    await requireMembership(actor.id, "team", teamId);
    const member = await prisma.teamMember.findUnique({ where: { teamId_userId: { teamId, userId } }, select: { userId: true, role: true, joinedAt: true, user: { select: { name: true, username: true, email: true, image: true } } } });
    if (!member) throw new AppError("NOT_FOUND", "Anggota tidak ditemukan", 404);
    return ok({ userId: member.userId, ...member.user, role: member.role, joinedAt: member.joinedAt });
  } catch (error) { return handleApiError(error); }
}

export async function PATCH(request: Request, context: { params: Promise<{ teamId: string; userId: string }> }) {
  try {
    const actor = await requireAuth(request);
    const { teamId, userId } = paramsSchema.parse(await context.params);
    const { role } = roleSchema.parse(await request.json());
    const actingMembership = await requireMembership(actor.id, "team", teamId, ["OWNER", "ADMIN"]);
    const target = await prisma.teamMember.findUnique({ where: { teamId_userId: { teamId, userId } }, select: { role: true } });
    if (!target) throw new AppError("NOT_FOUND", "Anggota tidak ditemukan", 404);
    if ((role === "OWNER" || target.role === "OWNER") && actingMembership.role !== "OWNER") throw new AppError("FORBIDDEN", "Hanya OWNER yang dapat menetapkan atau mengubah OWNER", 403);
    const updated = await prisma.teamMember.update({ where: { teamId_userId: { teamId, userId } }, data: { role }, select: { userId: true, role: true } });
    return ok(updated);
  } catch (error) { return handleApiError(error); }
}

export async function DELETE(request: Request, context: { params: Promise<{ teamId: string; userId: string }> }) {
  try {
    const actor = await requireAuth(request);
    const { teamId, userId } = paramsSchema.parse(await context.params);
    const actingMembership = await requireMembership(actor.id, "team", teamId, ["OWNER", "ADMIN"]);
    const target = await prisma.teamMember.findUnique({ where: { teamId_userId: { teamId, userId } }, select: { role: true } });
    if (!target) throw new AppError("NOT_FOUND", "Anggota tidak ditemukan", 404);
    if (target.role === "OWNER") {
      if (actingMembership.role !== "OWNER") throw new AppError("FORBIDDEN", "Hanya OWNER yang dapat menghapus OWNER", 403);
      const ownerCount = await prisma.teamMember.count({ where: { teamId, role: "OWNER" } });
      if (ownerCount <= 1) throw new AppError("BAD_REQUEST", "OWNER terakhir tidak dapat dihapus", 400);
    }
    await prisma.teamMember.delete({ where: { teamId_userId: { teamId, userId } } });
    return ok({ removed: true });
  } catch (error) { return handleApiError(error); }
}
