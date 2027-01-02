// lib/password.ts
import { argon2id, hash, verify } from "argon2";

const PASSWORD_HASH_OPTIONS = {
  type: argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

export function hashPassword(password: string): Promise<string> {
  return hash(password, PASSWORD_HASH_OPTIONS);
}

export async function verifyPassword(
  passwordHash: string,
  password: string
): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

let dummyPasswordHash: Promise<string> | undefined;

/**
 * Tetap jalankan verifikasi Argon2 saat email tidak ditemukan agar waktu
 * respons login tidak membocorkan keberadaan akun.
 */
export async function verifyPasswordForMissingUser(
  password: string
): Promise<false> {
  dummyPasswordHash ??= hashPassword(
    "niskala-dummy-password-with-no-user-account"
  );

  await verifyPassword(await dummyPasswordHash, password);
  return false;
}
