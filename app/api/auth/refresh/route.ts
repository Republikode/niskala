// app/api/auth/refresh/route.ts
import { ok } from "@/lib/api-response";
import { rotateRefreshToken } from "@/lib/auth-tokens";
import { handleApiError } from "@/lib/errors";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";
import { refreshTokenBodySchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
  try {
    assertNoQuery(request);
    const { refreshToken } = await parseJsonBody(
      request,
      refreshTokenBodySchema
    );

    const tokens = await rotateRefreshToken(refreshToken);
    const response = ok(tokens);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
