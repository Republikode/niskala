// lib/auth-tokens.ts
import { createHash, randomUUID } from "node:crypto";
import { jwtVerify, SignJWT, type JWTPayload } from "jose";
import { env } from "./env";
import { AppError } from "./errors";
import { prisma } from "./prisma";

const TOKEN_ALGORITHM = "HS256";
const TOKEN_ISSUER = "niskala";
const TOKEN_AUDIENCE = "niskala-api";
const TOKEN_CLOCK_TOLERANCE_SECONDS = 5;
const secret = new TextEncoder().encode(env.AUTH_SECRET);

const DURATION_UNIT_SECONDS = {
  s: 1,
  m: 60,
  h: 60 * 60,
  d: 24 * 60 * 60,
} as const;

export function parseDurationSeconds(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value);

  if (!match) {
    throw new Error(`Durasi tidak valid: ${value}`);
  }

  const amount = Number(match[1]);
  const unit = match[2] as keyof typeof DURATION_UNIT_SECONDS;
  const seconds = amount * DURATION_UNIT_SECONDS[unit];

  if (!Number.isSafeInteger(seconds) || seconds <= 0) {
    throw new Error(`Durasi harus lebih dari 0 detik: ${value}`);
  }

  return seconds;
}

export const ACCESS_TOKEN_TTL_SECONDS = parseDurationSeconds(
  env.JWT_ACCESS_EXPIRES_IN
);
export const REFRESH_TOKEN_TTL_SECONDS = parseDurationSeconds(
  env.JWT_REFRESH_EXPIRES_IN
);

const MAX_ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const MAX_REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

if (ACCESS_TOKEN_TTL_SECONDS > MAX_ACCESS_TOKEN_TTL_SECONDS) {
  throw new Error("JWT_ACCESS_EXPIRES_IN tidak boleh melebihi 15m");
}

if (REFRESH_TOKEN_TTL_SECONDS > MAX_REFRESH_TOKEN_TTL_SECONDS) {
  throw new Error("JWT_REFRESH_EXPIRES_IN tidak boleh melebihi 30d");
}

if (ACCESS_TOKEN_TTL_SECONDS > REFRESH_TOKEN_TTL_SECONDS) {
  throw new Error(
    "JWT_ACCESS_EXPIRES_IN tidak boleh lebih lama dari JWT_REFRESH_EXPIRES_IN"
  );
}

export type AuthTokens = {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  refreshToken: string;
  refreshExpiresIn: number;
};

type RefreshTokenClaims = {
  userId: string;
  tokenId: string;
  familyId: string;
};

type RefreshTokenRecord = {
  id: string;
  userId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
};

type IssuedTokenPair = {
  tokens: AuthTokens;
  record: RefreshTokenRecord;
};

class RefreshTokenReuseError extends Error {}

function unauthorized(
  message = "Token tidak valid atau sudah kedaluwarsa"
): AppError {
  return new AppError("UNAUTHORIZED", message, 401);
}

function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function readTokenType(payload: JWTPayload): string | undefined {
  return typeof payload.tokenType === "string"
    ? payload.tokenType
    : undefined;
}

async function signAccessToken(userId: string): Promise<string> {
  const issuedAt = Math.floor(Date.now() / 1000);
  const tokenId = randomUUID();

  return new SignJWT({ tokenType: "access" })
    .setProtectedHeader({ alg: TOKEN_ALGORITHM, typ: "JWT" })
    .setSubject(userId)
    .setJti(tokenId)
    .setIssuer(TOKEN_ISSUER)
    .setAudience(TOKEN_AUDIENCE)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + ACCESS_TOKEN_TTL_SECONDS)
    .sign(secret);
}

async function signRefreshToken(
  userId: string,
  tokenId: string,
  familyId: string,
  issuedAt: number
): Promise<string> {
  return new SignJWT({ tokenType: "refresh", familyId })
    .setProtectedHeader({ alg: TOKEN_ALGORITHM, typ: "JWT" })
    .setSubject(userId)
    .setJti(tokenId)
    .setIssuer(TOKEN_ISSUER)
    .setAudience(TOKEN_AUDIENCE)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + REFRESH_TOKEN_TTL_SECONDS)
    .sign(secret);
}

async function buildTokenPair(
  userId: string,
  familyId: string
): Promise<IssuedTokenPair> {
  const now = Date.now();
  const issuedAt = Math.floor(now / 1000);
  const tokenId = randomUUID();

  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken(userId),
    signRefreshToken(userId, tokenId, familyId, issuedAt),
  ]);

  return {
    tokens: {
      accessToken,
      tokenType: "Bearer",
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      refreshToken,
      refreshExpiresIn: REFRESH_TOKEN_TTL_SECONDS,
    },
    record: {
      id: tokenId,
      userId,
      tokenHash: hashRefreshToken(refreshToken),
      familyId,
      expiresAt: new Date(now + REFRESH_TOKEN_TTL_SECONDS * 1000),
    },
  };
}

async function revokeFamily(familyId: string, userId: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: {
      familyId,
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

export async function createLoginSession(userId: string): Promise<AuthTokens> {
  const familyId = randomUUID();
  const issued = await buildTokenPair(userId, familyId);

  await prisma.refreshToken.create({
    data: {
      id: issued.record.id,
      userId: issued.record.userId,
      tokenHash: issued.record.tokenHash,
      familyId: issued.record.familyId,
      expiresAt: issued.record.expiresAt,
    },
  });

  return issued.tokens;
}

export async function verifyAccessToken(token: string): Promise<string> {
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: [TOKEN_ALGORITHM],
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
      clockTolerance: TOKEN_CLOCK_TOLERANCE_SECONDS,
    });

    if (
      readTokenType(payload) !== "access" ||
      !payload.sub ||
      typeof payload.jti !== "string"
    ) {
      throw new Error("Jenis atau struktur access token tidak valid");
    }

    return payload.sub;
  } catch {
    throw unauthorized();
  }
}

export async function verifyRefreshToken(
  token: string
): Promise<RefreshTokenClaims> {
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: [TOKEN_ALGORITHM],
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
      clockTolerance: TOKEN_CLOCK_TOLERANCE_SECONDS,
    });

    if (
      readTokenType(payload) !== "refresh" ||
      !payload.sub ||
      typeof payload.jti !== "string" ||
      typeof payload.familyId !== "string"
    ) {
      throw new Error("Jenis atau struktur refresh token tidak valid");
    }

    return {
      userId: payload.sub,
      tokenId: payload.jti,
      familyId: payload.familyId,
    };
  } catch {
    throw unauthorized();
  }
}

export async function rotateRefreshToken(
  refreshToken: string
): Promise<AuthTokens> {
  const claims = await verifyRefreshToken(refreshToken);
  const tokenHash = hashRefreshToken(refreshToken);

  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          status: true,
        },
      },
    },
  });

  if (
    !existing ||
    existing.id !== claims.tokenId ||
    existing.userId !== claims.userId ||
    existing.familyId !== claims.familyId
  ) {
    throw unauthorized();
  }

  if (existing.revokedAt) {
    // Pemakaian ulang token yang sudah dirotasi dianggap indikasi pencurian.
    await revokeFamily(existing.familyId, existing.userId);
    throw unauthorized();
  }

  if (existing.expiresAt.getTime() <= Date.now()) {
    await prisma.refreshToken.updateMany({
      where: { id: existing.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw unauthorized();
  }

  if (existing.user.status !== "ACTIVE") {
    await revokeFamily(existing.familyId, existing.userId);
    throw unauthorized();
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const claimed = await tx.refreshToken.updateMany({
        where: {
          id: existing.id,
          userId: existing.userId,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { revokedAt: new Date() },
      });

      if (claimed.count !== 1) {
        throw new RefreshTokenReuseError();
      }

      const issued = await buildTokenPair(existing.userId, existing.familyId);

      await tx.refreshToken.create({
        data: {
          id: issued.record.id,
          userId: issued.record.userId,
          tokenHash: issued.record.tokenHash,
          familyId: issued.record.familyId,
          expiresAt: issued.record.expiresAt,
        },
      });

      return issued.tokens;
    });
  } catch (error) {
    if (error instanceof RefreshTokenReuseError) {
      await revokeFamily(existing.familyId, existing.userId);
      throw unauthorized();
    }

    throw error;
  }
}

export async function revokeRefreshSession(
  refreshToken: string,
  authenticatedUserId: string
): Promise<void> {
  const claims = await verifyRefreshToken(refreshToken);
  const tokenHash = hashRefreshToken(refreshToken);

  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      familyId: true,
    },
  });

  if (!existing) {
    throw unauthorized();
  }

  if (existing.userId !== authenticatedUserId) {
    throw new AppError(
      "FORBIDDEN",
      "Refresh token bukan milik pengguna yang terautentikasi",
      403
    );
  }

  if (
    existing.id !== claims.tokenId ||
    existing.userId !== claims.userId ||
    existing.familyId !== claims.familyId
  ) {
    throw unauthorized();
  }

  await revokeFamily(existing.familyId, existing.userId);
}
