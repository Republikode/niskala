// app/api/me/route.ts
import { ok } from "@/lib/api-response";
import { profileSelect, requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";
import { updateProfileSchema } from "@/lib/validation/me";

export async function GET(request: Request) {
  try {
    assertNoQuery(request);
    const user = await requireAuth(request);

    const response = ok(user);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertNoQuery(request);
    const currentUser = await requireAuth(request);
    const input = await parseJsonBody(request, updateProfileSchema);

    const user = await prisma.user.update({
      where: { id: currentUser.id },
      data: input,
      select: profileSelect,
    });

    const response = ok(user);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
