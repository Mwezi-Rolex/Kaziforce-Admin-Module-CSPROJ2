// Points Jest at the dedicated test schema when one is configured (D-108).
// Runs after dotenv/config and before any test file imports the app, so the
// pool sees the test URL. Without TEST_* variables the suites fall back to the
// development database, which keeps a fresh clone's `npm test` working.
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL
if (process.env.TEST_OWNER_DATABASE_URL) process.env.OWNER_DATABASE_URL = process.env.TEST_OWNER_DATABASE_URL
