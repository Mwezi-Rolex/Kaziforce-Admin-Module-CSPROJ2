#!/usr/bin/env node
// Rebuilds the Jest database schema (D-108).
//
//   cd server && npm run test:db:reset
//
// The suites write rows (login attempts, decisions, export probes), so running
// them against the development database polluted the demo. They now run in a
// dedicated schema, `kaziforce_test`, of the same database: the owner role
// cannot CREATE DATABASE, but it can own a schema.
//
// Reads TEST_OWNER_DATABASE_URL / TEST_DATABASE_URL from server/.env (see
// .env.example). Drops the schema, recreates it, grants the application role
// USAGE, then runs migrate + seed with search_path pinned to the schema.
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import 'dotenv/config'

const SCHEMA = 'kaziforce_test'
const serverRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

const ownerUrl = process.env.TEST_OWNER_DATABASE_URL
const appUrl = process.env.TEST_DATABASE_URL
if (!ownerUrl || !appUrl) {
  console.error('TEST_OWNER_DATABASE_URL and TEST_DATABASE_URL are required (see server/.env.example).')
  process.exit(1)
}

function withSchema(url) {
  if (url.includes('options=')) return url
  return `${url}${url.includes('?') ? '&' : '?'}options=-c%20search_path%3D${SCHEMA}`
}

const client = new pg.Client({ connectionString: ownerUrl })
await client.connect()
try {
  await client.query(`DROP SCHEMA IF EXISTS ${SCHEMA} CASCADE`)
  await client.query(`CREATE SCHEMA ${SCHEMA}`)
  await client.query(`GRANT USAGE ON SCHEMA ${SCHEMA} TO kaziforce_app`)
} finally {
  await client.end()
}

const env = { ...process.env, DATABASE_URL: withSchema(appUrl), OWNER_DATABASE_URL: withSchema(ownerUrl) }
for (const script of ['src/db/migrate.ts', 'src/seed/seed.ts']) {
  const result = spawnSync(process.execPath, ['--import', 'tsx', script], { cwd: serverRoot, env, stdio: 'inherit' })
  if (result.status !== 0) {
    console.error(`test-db: ${script} failed (exit ${result.status})`)
    process.exit(result.status ?? 1)
  }
}
console.log(`test-db: schema ${SCHEMA} rebuilt at the current migration head`)
