import { describe, expect, it } from "vitest";
import { requireAuth } from "@/lib/auth";

describe("requireAuth", () => {
  it("menolak request tanpa header Authorization", async () => {
    await expect(
      requireAuth(new Request("http://localhost/api/me"))
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      statusCode: 401,
    });
  });

  it("menolak skema Authorization selain Bearer", async () => {
    await expect(
      requireAuth(
        new Request("http://localhost/api/me", {
          headers: { authorization: "Basic dXNlcjpwYXNz" },
        })
      )
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      statusCode: 401,
    });
  });

  it("menolak Bearer token yang tidak valid", async () => {
    await expect(
      requireAuth(
        new Request("http://localhost/api/me", {
          headers: { authorization: "Bearer bukan-token-jwt" },
        })
      )
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      statusCode: 401,
    });
  });
});
