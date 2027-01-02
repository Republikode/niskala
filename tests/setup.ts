const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  "mysql://root:@localhost:3306/niskala_test";

let databaseName: string;

try {
  const url = new URL(testDatabaseUrl);
  databaseName = decodeURIComponent(url.pathname.replace(/^\//, ""));
} catch {
  throw new Error(
    "TEST_DATABASE_URL/DATABASE_URL tidak valid. Gunakan database niskala_test."
  );
}

if (databaseName !== "niskala_test") {
  throw new Error(
    `Integration/unit test hanya boleh memakai database "niskala_test" (diterima: "${databaseName}"). ` +
      "Pengosongan database pengembangan dicegah oleh guard ini."
  );
}

Object.assign(process.env, {
  NODE_ENV: process.env.NODE_ENV ?? "test",
});
process.env.APP_URL ??= "http://localhost:3000";
process.env.DATABASE_URL = testDatabaseUrl;
process.env.AUTH_SECRET =
  process.env.AUTH_SECRET ??
  "niskala-test-secret-with-at-least-32-characters";
process.env.JWT_ACCESS_EXPIRES_IN ??= "15m";
process.env.JWT_REFRESH_EXPIRES_IN ??= "30d";
