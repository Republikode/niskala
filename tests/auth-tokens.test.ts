import { SignJWT } from "jose";
import { describe, expect, it } from "vitest";
import {
  parseDurationSeconds,
  verifyAccessToken,
  verifyRefreshToken,
} from "@/lib/auth-tokens";
import { env } from "@/lib/env";

const secret = new TextEncoder().encode(env.AUTH_SECRET);
const issuer = "niskala";
const audience = "niskala-api";

function signToken(
  tokenType: "access" | "refresh",
  options?: { expiresAt?: number; secret?: Uint8Array }
) {
  const now = Math.floor(Date.now() / 1000);
  const payload =
    tokenType === "refresh"
      ? { tokenType, familyId: "family-1" }
      : { tokenType };

  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject("user-1")
    .setJti("token-1")
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt(now)
    .setExpirationTime(options?.expiresAt ?? now + 900)
    .sign(options?.secret ?? secret);
}

describe("durasi token", () => {
  it("mengubah durasi env menjadi detik", () => {
    expect(parseDurationSeconds("15m")).toBe(900);
    expect(parseDurationSeconds("30d")).toBe(2_592_000);
    expect(parseDurationSeconds("45s")).toBe(45);
    expect(parseDurationSeconds("2h")).toBe(7_200);
  });

  it("menolak durasi yang tidak valid", () => {
    expect(() => parseDurationSeconds("15")).toThrow();
    expect(() => parseDurationSeconds("0m")).toThrow();
    expect(() => parseDurationSeconds("1w")).toThrow();
  });
});

describe("verifikasi JWT", () => {
  it("menerima access token yang valid", async () => {
    const token = await signToken("access");

    await expect(verifyAccessToken(token)).resolves.toBe("user-1");
  });

  it("menerima refresh token dan mengembalikan klaim rotasi", async () => {
    const token = await signToken("refresh");

    await expect(verifyRefreshToken(token)).resolves.toMatchObject({
      userId: "user-1",
      tokenId: "token-1",
      familyId: "family-1",
    });
  });

  it("menolak refresh token sebagai access token", async () => {
    const token = await signToken("refresh");

    await expect(verifyAccessToken(token)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      statusCode: 401,
    });
  });

  it("menolak access token sebagai refresh token", async () => {
    const token = await signToken("access");

    await expect(verifyRefreshToken(token)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      statusCode: 401,
    });
  });

  it("menolak token kedaluwarsa", async () => {
    const token = await signToken("access", {
      expiresAt: Math.floor(Date.now() / 1000) - 60,
    });

    await expect(verifyAccessToken(token)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("menolak token dengan signature berbeda", async () => {
    const token = await signToken("access", {
      secret: new TextEncoder().encode(
        "secret-lain-yang-juga-cukup-panjang-untuk-pengujian"
      ),
    });

    await expect(verifyAccessToken(token)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });
});
