// app/api/auth/logout/route.ts
import { ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { revokeRefreshSession } from "@/lib/auth-tokens";
import { handleApiError } from "@/lib/errors";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";
import { refreshTokenBodySchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
  try {
    assertNoQuery(request);
    const user = await requireAuth(request);
    const { refreshToken } = await parseJsonBody(
      request,
      refreshTokenBodySchema
    );

    await revokeRefreshSession(refreshToken, user.id);

    const response = ok({ loggedOut: true });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
