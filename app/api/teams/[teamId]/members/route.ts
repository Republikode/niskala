import { z } from "zod";
import { requireAuth, requireMembership } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

const paramsSchema = z.object({ teamId: z.string().min(1) }).strict();
const querySchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20), search: z.string().trim().max(100).optional() }).strict();

export async function GET(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireAuth(request);
    const params = paramsSchema.parse(await context.params);
    const query = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    await requireMembership(user.id, "team", params.teamId);
    const where = { teamId: params.teamId, ...(query.search ? { user: { OR: [{ name: { contains: query.search } }, { email: { contains: query.search } }, { username: { contains: query.search } }] } } : {}) };
    const [members, total] = await Promise.all([
      prisma.teamMember.findMany({ where, select: { userId: true, role: true, user: { select: { name: true, username: true, email: true, image: true } } }, orderBy: { joinedAt: "asc" }, skip: (query.page - 1) * query.limit, take: query.limit }),
      prisma.teamMember.count({ where }),
    ]);
    return ok(members.map(({ userId, role, user: profile }) => ({ userId, ...profile, role })), 200, { page: query.page, limit: query.limit, total, hasMore: query.page * query.limit < total });
  } catch (error) { return handleApiError(error); }
}
