import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { POST as logoutRoute } from "@/app/api/auth/logout/route";
import { POST as refreshRoute } from "@/app/api/auth/refresh/route";
import { GET as getMeRoute, PATCH as patchMeRoute } from "@/app/api/me/route";
import { PATCH as changePasswordRoute } from "@/app/api/me/password/route";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { assertTestDatabase } from "./helpers/test-db";

const integrationEnabled = Boolean(process.env.TEST_DATABASE_URL);

const PRIMARY_EMAIL = "integration-primary@example.test";
const SECONDARY_EMAIL = "integration-secondary@example.test";
const TEST_EMAILS = [PRIMARY_EMAIL, SECONDARY_EMAIL];
const CURRENT_PASSWORD = "password-lama-yang-aman";
const NEW_PASSWORD = "password-baru-yang-aman";

let passwordHash = "";

function jsonRequest(
  path: string,
  body: unknown,
  accessToken?: string
): Request {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

function getRequest(path: string, accessToken?: string): Request {
  return new Request(`http://localhost${path}`, {
    headers: accessToken
      ? { authorization: `Bearer ${accessToken}` }
      : undefined,
  });
}

function patchRequest(
  path: string,
  body: unknown,
  accessToken: string
): Request {
  return new Request(`http://localhost${path}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });
}

async function readJson(response: Response) {
  return (await response.json()) as {
    success: boolean;
    data?: Record<string, unknown>;
    error?: { code: string };
  };
}

async function login(email = PRIMARY_EMAIL, password = CURRENT_PASSWORD) {
  const response = await loginRoute(
    jsonRequest("/api/auth/login", { email, password })
  );
  const payload = await readJson(response);

  return { response, payload };
}

describe.skipIf(!integrationEnabled)("integrasi autentikasi", () => {
  beforeAll(async () => {
    assertTestDatabase();
    passwordHash = await hashPassword(CURRENT_PASSWORD);
  });

  beforeEach(async () => {
    assertTestDatabase();
    await prisma.user.deleteMany({
      where: { email: { in: TEST_EMAILS } },
    });

    await prisma.user.createMany({
      data: [
        {
          name: "Ayu Primary",
          username: "primary_user",
          email: PRIMARY_EMAIL,
          passwordHash,
        },
        {
          name: "Bima Secondary",
          username: "secondary_user",
          email: SECONDARY_EMAIL,
          passwordHash,
        },
      ],
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: TEST_EMAILS } },
    });
    await prisma.$disconnect();
  });

  it("login menghasilkan access dan refresh token", async () => {
    const { response, payload } = await login();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(payload.data).toMatchObject({
      tokenType: "Bearer",
      expiresIn: 900,
      refreshExpiresIn: 2_592_000,
    });
    expect(payload.data?.accessToken).toEqual(expect.any(String));
    expect(payload.data?.refreshToken).toEqual(expect.any(String));

    const storedToken = await prisma.refreshToken.findFirst({
      where: { user: { email: PRIMARY_EMAIL }, revokedAt: null },
    });
    expect(storedToken).not.toBeNull();
    expect(storedToken?.tokenHash).toHaveLength(64);
    expect(storedToken?.tokenHash).not.toBe(payload.data?.refreshToken);
  });

  it("menolak kredensial salah, akun tidak aktif, dan field asing", async () => {
    const wrongPassword = await login(PRIMARY_EMAIL, "password-yang-salah");
    expect(wrongPassword.response.status).toBe(401);

    const missingUser = await login("tidak-ada@example.test", CURRENT_PASSWORD);
    expect(missingUser.response.status).toBe(401);

    await prisma.user.update({
      where: { email: SECONDARY_EMAIL },
      data: { status: "SUSPENDED" },
    });

    const suspended = await login(SECONDARY_EMAIL, CURRENT_PASSWORD);
    expect(suspended.response.status).toBe(401);

    const extraField = await loginRoute(
      jsonRequest("/api/auth/login", {
        email: PRIMARY_EMAIL,
        password: CURRENT_PASSWORD,
        role: "ADMIN",
      })
    );
    expect(extraField.status).toBe(422);
  });

  it("mengambil dan memperbarui profil pengguna sendiri", async () => {
    const { payload } = await login();
    const accessToken = payload.data?.accessToken as string;

    const me = await getMeRoute(getRequest("/api/me", accessToken));
    const mePayload = await readJson(me);
    expect(me.status).toBe(200);
    expect(mePayload.data).toMatchObject({
      email: PRIMARY_EMAIL,
      username: "primary_user",
      status: "ACTIVE",
    });
    expect(mePayload.data).not.toHaveProperty("passwordHash");

    const updated = await patchMeRoute(
      patchRequest(
        "/api/me",
        { name: "Ayu Baru", username: "primary_baru" },
        accessToken
      )
    );
    const updatedPayload = await readJson(updated);
    expect(updated.status).toBe(200);
    expect(updatedPayload.data).toMatchObject({
      name: "Ayu Baru",
      username: "primary_baru",
    });

    const conflict = await patchMeRoute(
      patchRequest("/api/me", { username: "secondary_user" }, accessToken)
    );
    expect(conflict.status).toBe(409);

    const queryRejected = await getMeRoute(
      getRequest("/api/me?role=ADMIN", accessToken)
    );
    expect(queryRejected.status).toBe(422);

    const forbiddenField = await patchMeRoute(
      patchRequest("/api/me", { email: "baru@example.test" }, accessToken)
    );
    expect(forbiddenField.status).toBe(422);
  });

  it("menolak request privat tanpa access token", async () => {
    const response = await getMeRoute(getRequest("/api/me"));
    expect(response.status).toBe(401);
  });

  it("merotasi refresh token dan mencabut family saat token dipakai ulang", async () => {
    const { payload } = await login();
    const firstRefreshToken = payload.data?.refreshToken as string;

    const rotated = await refreshRoute(
      jsonRequest("/api/auth/refresh", {
        refreshToken: firstRefreshToken,
      })
    );
    const rotatedPayload = await readJson(rotated);
    expect(rotated.status).toBe(200);
    expect(rotatedPayload.data?.refreshToken).not.toBe(firstRefreshToken);

    const replay = await refreshRoute(
      jsonRequest("/api/auth/refresh", {
        refreshToken: firstRefreshToken,
      })
    );
    expect(replay.status).toBe(401);

    const familyRevoked = await refreshRoute(
      jsonRequest("/api/auth/refresh", {
        refreshToken: rotatedPayload.data?.refreshToken,
      })
    );
    expect(familyRevoked.status).toBe(401);
  });

  it("logout mencabut token milik sendiri dan menolak token pengguna lain", async () => {
    const primary = await login();
    const secondary = await login(SECONDARY_EMAIL);
    const primaryAccess = primary.payload.data?.accessToken as string;
    const primaryRefresh = primary.payload.data?.refreshToken as string;
    const secondaryRefresh = secondary.payload.data?.refreshToken as string;

    const wrongOwner = await logoutRoute(
      jsonRequest(
        "/api/auth/logout",
        { refreshToken: secondaryRefresh },
        primaryAccess
      )
    );
    expect(wrongOwner.status).toBe(403);

    const logout = await logoutRoute(
      jsonRequest(
        "/api/auth/logout",
        { refreshToken: primaryRefresh },
        primaryAccess
      )
    );
    expect(logout.status).toBe(200);
    expect((await readJson(logout)).data).toEqual({ loggedOut: true });

    const refreshAfterLogout = await refreshRoute(
      jsonRequest("/api/auth/refresh", {
        refreshToken: primaryRefresh,
      })
    );
    expect(refreshAfterLogout.status).toBe(401);

    const idempotentLogout = await logoutRoute(
      jsonRequest(
        "/api/auth/logout",
        { refreshToken: primaryRefresh },
        primaryAccess
      )
    );
    expect(idempotentLogout.status).toBe(200);
  });

  it("ganti password memverifikasi password lama dan mencabut refresh token", async () => {
    const { payload } = await login();
    const accessToken = payload.data?.accessToken as string;
    const refreshToken = payload.data?.refreshToken as string;

    const wrongCurrent = await changePasswordRoute(
      patchRequest(
        "/api/me/password",
        {
          currentPassword: "password-yang-salah",
          newPassword: NEW_PASSWORD,
        },
        accessToken
      )
    );
    expect(wrongCurrent.status).toBe(401);

    const changed = await changePasswordRoute(
      patchRequest(
        "/api/me/password",
        {
          currentPassword: CURRENT_PASSWORD,
          newPassword: NEW_PASSWORD,
        },
        accessToken
      )
    );
    expect(changed.status).toBe(200);

    const oldRefresh = await refreshRoute(
      jsonRequest("/api/auth/refresh", { refreshToken })
    );
    expect(oldRefresh.status).toBe(401);

    // Access token lama tetap valid sampai masa 15 menitnya berakhir.
    const oldAccessStillWorks = await getMeRoute(
      getRequest("/api/me", accessToken)
    );
    expect(oldAccessStillWorks.status).toBe(200);

    expect((await login(PRIMARY_EMAIL, CURRENT_PASSWORD)).response.status).toBe(
      401
    );
    expect((await login(PRIMARY_EMAIL, NEW_PASSWORD)).response.status).toBe(
      200
    );
  });
});

// Pastikan file ini tetap menjadi modul saat integrasi dilewati.
export {};
