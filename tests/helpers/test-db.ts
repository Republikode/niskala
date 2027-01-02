/** Integration test only runs when TEST_DATABASE_URL is explicitly set. */
export const integrationEnabled = Boolean(process.env.TEST_DATABASE_URL);

/**
 * Extra defense-in-depth before any destructive DB operation in tests:
 * only allow the dedicated niskala_test database.
 */
export function assertTestDatabase(): void {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL test belum diset");
  }

  const databaseName = decodeURIComponent(
    new URL(databaseUrl).pathname.replace(/^\//, "")
  );

  if (databaseName !== "niskala_test") {
    throw new Error(
      `Test database harus bernama "niskala_test", ditemukan "${databaseName}"`
    );
  }
}
