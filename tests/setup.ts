Object.assign(process.env, {
  NODE_ENV: process.env.NODE_ENV ?? "test",
});
process.env.APP_URL ??= "http://localhost:3000";
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "mysql://root:@localhost:3306/niskala_test";
process.env.AUTH_SECRET =
  process.env.AUTH_SECRET ??
  "niskala-test-secret-with-at-least-32-characters";
process.env.JWT_ACCESS_EXPIRES_IN ??= "15m";
process.env.JWT_REFRESH_EXPIRES_IN ??= "30d";
