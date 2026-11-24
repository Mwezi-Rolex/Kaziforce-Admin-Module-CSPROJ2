// Points Jest at the dedicated test schema when one is configured (D-108).
// Runs after dotenv/config and before any test file imports the app, so the
// pool sees the test URL. Without TEST_* variables the suites fall back to the
// development database, which keeps a fresh clone's `npm test` working.
//
// The schema is pinned through the `options` connection parameter, not assumed:
// a bare URL would resolve to public and write into the demo database.
function inTestSchema(url: string): string {
  if (url.includes('options=')) return url
  return `${url}${url.includes('?') ? '&' : '?'}options=-c%20search_path%3Dkaziforce_test`
}

if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = inTestSchema(process.env.TEST_DATABASE_URL)
if (process.env.TEST_OWNER_DATABASE_URL) process.env.OWNER_DATABASE_URL = inTestSchema(process.env.TEST_OWNER_DATABASE_URL)
