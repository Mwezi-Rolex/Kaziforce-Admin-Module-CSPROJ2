import bcrypt from 'bcryptjs'
import { Pool } from 'pg'
import { ACCOUNT_STATUS, PERMISSION_KEYS, ROLE_NAMES } from '../lib/vocabulary'
import 'dotenv/config'

// Seed script — run as the schema owner (OWNER_DATABASE_URL).
//
// SAMPLE DATA notice: every row inserted here is synthetic sample data created
// for the capstone demo. Live platform data is under NDA and is never used
// (proposal §1.5.2). Demo operator credentials are printed to the console at
// the end of the run; they are for local development only.

const PERMISSIONS: Array<[string, string]> = [
  [PERMISSION_KEYS.usersView, 'View and search account records'],
  [PERMISSION_KEYS.usersSuspend, 'Suspend platform accounts (Moderator+)'],
  [PERMISSION_KEYS.usersAssignRole, 'Assign operator roles (Super Admin)'],
  [PERMISSION_KEYS.usersBan, 'Permanently ban accounts (Super Admin)'],
  [PERMISSION_KEYS.usersUnlock, 'Clear a login lockout on an account (Super Admin)'],
  [PERMISSION_KEYS.moderationDecide, 'Approve, reject, or escalate flags (Moderator+)'],
  [PERMISSION_KEYS.moderationEscalation, 'Resolve escalated flags in the Super Admin lane (overrule / uphold and ban)'],
  [PERMISSION_KEYS.auditView, 'View and filter the audit log'],
  [PERMISSION_KEYS.auditExport, 'Download the audit log as CSV (Moderator+ — BRIEF restriction, CON-AUD-003)'],
  [PERMISSION_KEYS.settingsManage, 'Modify system settings and feature toggles (Super Admin)'],
]

const ROLE_MATRIX: Record<string, string[]> = {
  viewer: [PERMISSION_KEYS.usersView, 'audit.view'],
  moderator: [PERMISSION_KEYS.usersView, 'users.suspend', 'moderation.decide', 'audit.view', 'audit.export'],
  super_admin: [
    PERMISSION_KEYS.usersView,
    PERMISSION_KEYS.usersSuspend,
    PERMISSION_KEYS.usersAssignRole,
    PERMISSION_KEYS.usersBan,
    PERMISSION_KEYS.usersUnlock,
    PERMISSION_KEYS.moderationDecide,
    PERMISSION_KEYS.moderationEscalation,
    PERMISSION_KEYS.auditView,
    PERMISSION_KEYS.auditExport,
    PERMISSION_KEYS.settingsManage,
  ],
}

// ---------------------------------------------------------------------------
// Operator credentials
// ---------------------------------------------------------------------------
// The demo passwords exist so a fresh clone can be signed into immediately.
// They are a development convenience and are REFUSED in production: with
// NODE_ENV=production the three passwords must come from the environment and
// must not be any of the demo values, and they are never printed.
const DEMO_PASSWORDS: Record<string, string> = {
  viewer: 'ViewerDemo!2026',
  moderator: 'ModeratorDemo!2026',
  super_admin: 'SuperDemo!2026',
}

const PASSWORD_ENV_KEYS: Record<string, string> = {
  viewer: 'SEED_VIEWER_PASSWORD',
  moderator: 'SEED_MODERATOR_PASSWORD',
  super_admin: 'SEED_SUPERADMIN_PASSWORD',
}

function resolveOperatorPasswords(isProduction: boolean): Record<string, string> {
  const resolved: Record<string, string> = {}
  for (const role of ROLE_NAMES) {
    const envKey = PASSWORD_ENV_KEYS[role]
    const fromEnv = process.env[envKey]
    if (isProduction) {
      if (!fromEnv) {
        throw new Error(
          `NODE_ENV=production requires ${envKey}. Refusing to seed a development demo password into production.`,
        )
      }
      if (Object.values(DEMO_PASSWORDS).includes(fromEnv)) {
        throw new Error(`${envKey} is a development demo password. Set a distinct production password.`)
      }
      if (fromEnv.length < 12) {
        throw new Error(`${envKey} must be at least 12 characters.`)
      }
      resolved[role] = fromEnv
    } else {
      resolved[role] = fromEnv || DEMO_PASSWORDS[role]
    }
  }
  return resolved
}

// Demo operators (D-128: gmail addresses at the owner's request; every account
// carries a profile picture). The original three keep the same demo passwords,
// which are a development convenience and are REFUSED in production: with
// NODE_ENV=production the passwords must come from the environment and must not
// be any of the demo values, and they are never printed.
const OPERATORS = [
  { email: 'viewer.pamoja@gmail.com', name: 'Vera Operator (Demo)', role: ROLE_NAMES[0], avatarUrl: '/images/operator-portrait-2.jpg' },
  { email: 'moderator.pamoja@gmail.com', name: 'Marta Moderator (Demo)', role: ROLE_NAMES[1], avatarUrl: '/images/operator-portrait-1.jpg' },
  { email: 'superadmin.pamoja@gmail.com', name: 'Sasha Super Admin (Demo)', role: ROLE_NAMES[2], avatarUrl: '/images/operator-portrait-3.jpg' },
  { email: 'moderator2.pamoja@gmail.com', name: 'Tunde Adewale (Demo)', role: ROLE_NAMES[1], avatarUrl: '/images/avatars/pexels-1222271.jpg' },
  { email: 'viewer2.pamoja@gmail.com', name: 'Aisha Bello (Demo)', role: ROLE_NAMES[0], avatarUrl: '/images/avatars/pexels-774095.jpg' },
]

// Sample platform accounts (SAMPLE DATA). Invented names on gmail.com (D-128),
// fixed order, no randomness: every run produces the same rows. Statuses cover
// the account axis (active, suspended, terminated) so the record panel and the
// status filter have something real to show, and each account has a profile
// picture under public/images/avatars/ (credited in CREDITS.md).
const SAMPLE_USERS = [
  { email: 'adwoa.mensah@gmail.com', name: 'Adwoa Mensah', role: 'viewer', status: ACCOUNT_STATUS.Active, avatarUrl: '/images/avatars/pexels-415829.jpg' },
  { email: 'isaac.njeri@gmail.com', name: 'Isaac Njeri', role: 'moderator', status: ACCOUNT_STATUS.Suspended, avatarUrl: '/images/avatars/pexels-1043471.jpg' },
  { email: 'zainab.okafor@gmail.com', name: 'Zainab Okafor', role: 'viewer', status: ACCOUNT_STATUS.Active, avatarUrl: '/images/avatars/pexels-1130626.jpg' },
  { email: 'moses.kato@gmail.com', name: 'Moses Kato', role: 'viewer', status: ACCOUNT_STATUS.Active, avatarUrl: '/images/avatars/pexels-614810.jpg' },
  { email: 'lerato.dlamini@gmail.com', name: 'Lerato Dlamini', role: 'viewer', status: ACCOUNT_STATUS.Active, avatarUrl: '/images/avatars/pexels-733872.jpg' },
  { email: 'chinedu.eze@gmail.com', name: 'Chinedu Eze', role: 'viewer', status: ACCOUNT_STATUS.Active, avatarUrl: '/images/avatars/pexels-1681010.jpg' },
  { email: 'fatoumata.diallo@gmail.com', name: 'Fatoumata Diallo', role: 'moderator', status: ACCOUNT_STATUS.Suspended, avatarUrl: '/images/avatars/pexels-712513.jpg' },
  { email: 'aleksandra.wisniewska-kowalczyk@gmail.com', name: 'Aleksandra Wiśniewska-Kowalczyk', role: 'viewer', status: ACCOUNT_STATUS.Active, avatarUrl: '/images/avatars/pexels-762020.jpg' },
  { email: 'nguyen.thi.minh.anh@gmail.com', name: 'Nguyễn Thị Minh Anh', role: 'viewer', status: ACCOUNT_STATUS.Active, avatarUrl: '/images/avatars/pexels-1239291.jpg' },
  { email: 'kwame.boateng@gmail.com', name: 'Kwame Boateng', role: 'viewer', status: ACCOUNT_STATUS.Terminated, avatarUrl: '/images/avatars/pexels-874158.jpg' },
  { email: 'thandiwe.ncube@gmail.com', name: 'Thandiwe Ncube', role: 'viewer', status: ACCOUNT_STATUS.Active, avatarUrl: '/images/avatars/pexels-1587009.jpg' },
  { email: 'yusuf.abdallah@gmail.com', name: 'Yusuf Abdallah', role: 'viewer', status: ACCOUNT_STATUS.Active, avatarUrl: '/images/avatars/pexels-91227.jpg' },
  { email: 'amara.nwosu@gmail.com', name: 'Amara Nwosu', role: 'viewer', status: ACCOUNT_STATUS.Active, avatarUrl: '/images/avatars/pexels-1181686.jpg' },
  { email: 'sipho.mokoena@gmail.com', name: 'Sipho Mokoena', role: 'viewer', status: ACCOUNT_STATUS.Active, avatarUrl: '/images/avatars/pexels-220453.jpg' },
]

// Worst-case profile (SEED_PROFILE=worst): values from the break-ui catalogue —
// the longest plausible local part, a name that wraps at any sensible column
// width, and non-Latin text.
const WORST_USERS = [
  { email: 'bartholomew.fitzgerald-kowalczyk.the-third@example.com', name: 'Bartholomew Fitzgerald-Kowalczyk Montgomery the Third', role: 'viewer', status: ACCOUNT_STATUS.Active },
  { email: 'o.qu@example.com', name: 'Jo O. Qu', role: 'viewer', status: ACCOUNT_STATUS.Active },
  { email: `${'a'.repeat(64)}@example.com`, name: 'A'.repeat(90), role: 'viewer', status: ACCOUNT_STATUS.Active },
  { email: 'timur.petrov@example.com', name: 'Тимур Петров', role: 'viewer', status: ACCOUNT_STATUS.Suspended },
]

const CONTENT_TYPES = ['Gig listing', 'Review', 'Portfolio submission'] as const

// 45 flags: 24 Pending, 10 Approved, 7 Rejected, 4 Escalated (D-128 — a richer
// demo than the original 27). The queue lane holds 24 of them, more than the
// 20-row page, so the pager and bulk bar are reachable; the four escalated rows
// make Overrule / Uphold-and-ban visible.
const FLAG_PLAN = [
  ...Array.from({ length: 24 }, (_, i) => ({ status: 'Pending', i })),
  ...Array.from({ length: 10 }, (_, i) => ({ status: 'Approved', i: i + 24 })),
  ...Array.from({ length: 7 }, (_, i) => ({ status: 'Rejected', i: i + 34 })),
  ...Array.from({ length: 4 }, (_, i) => ({ status: 'Escalated', i: i + 41 })),
]

const SEVERITIES = ['High', 'Medium', 'Low'] as const
const SEED_ACTOR = { email: 'seed@example.com', name: 'Seed data (synthetic)' }

// One ACTIVE owner receives an escalated flag so Uphold-and-ban is meaningful.
const ESCALATED_OWNER_IDX = 11

// Demo configuration keys. The documents name no concrete settings keys (OQ-2),
// so the build defines a small set whose names tie to documented console
// features; the owner asked for them to be presented without the former
// sample.* labelling (D-124).
const DEMO_SETTINGS: Array<[string, string, boolean]> = [
  ['moderation.queue_threshold', '20', false],
  ['auth.session_timeout_minutes', '480', false],
  ['moderation.suggestions_enabled', 'true', true],
]

async function main() {
  const ownerUrl = process.env.OWNER_DATABASE_URL
  if (!ownerUrl) {
    console.error('OWNER_DATABASE_URL is required. Run `npm run bootstrap` first.')
    process.exit(1)
  }
  const pool = new Pool({ connectionString: ownerUrl })
  const conn = await pool.connect()
  try {
    await conn.query('BEGIN')

    const roleIds: Record<string, string> = {}
    for (const [name, description] of [
      [ROLE_NAMES[0], 'Read-only operator: dashboards and audit log'],
      [ROLE_NAMES[1], 'Queue decisions and account suspension'],
      [ROLE_NAMES[2], 'Full platform control: roles, bans, settings'],
    ]) {
      const { rows } = await conn.query(
        `INSERT INTO roles (name, description) VALUES ($1, $2)
         ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
         RETURNING id`,
        [name, description],
      )
      roleIds[name] = rows[0].id
    }

    const permIds: Record<string, string> = {}
    for (const [key, description] of PERMISSIONS) {
      const { rows } = await conn.query(
        `INSERT INTO permissions (key, description) VALUES ($1, $2)
         ON CONFLICT (key) DO UPDATE SET description = EXCLUDED.description
         RETURNING id`,
        [key, description],
      )
      permIds[key] = rows[0].id
    }

    await conn.query('DELETE FROM role_permissions')
    for (const [role, keys] of Object.entries(ROLE_MATRIX)) {
      for (const key of keys) {
        await conn.query('INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2)', [
          roleIds[role],
          permIds[key],
        ])
      }
    }

    const upsertUser = async (
      email: string,
      name: string,
      role: string,
      status: string,
      passwordHash: string | null,
      isOperator: boolean,
      avatarUrl: string | null = null,
    ) => {
      const { rows } = await conn.query(
        `INSERT INTO users (email, password_hash, full_name, status, is_operator, avatar_url, is_demo_account)
         VALUES (lower($1), $2, $3, $4, $5, $6, true)
         ON CONFLICT (lower(email)) DO UPDATE
           SET password_hash = EXCLUDED.password_hash,
               full_name = EXCLUDED.full_name,
               status = EXCLUDED.status,
               is_operator = EXCLUDED.is_operator,
               avatar_url = EXCLUDED.avatar_url,
               is_demo_account = true,
               is_deleted = false
         RETURNING id`,
        [email, passwordHash, name, status, isOperator, avatarUrl],
      )
      await conn.query(
        `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)
         ON CONFLICT (user_id, role_id) DO NOTHING`,
        [rows[0].id, roleIds[role]],
      )
      // Single-role enforcement: remove any role rows other than the seeded one
      // (the role-assignment endpoint replaces rows, but re-seeding must too).
      await conn.query(
        `DELETE FROM user_roles WHERE user_id = $1 AND role_id <> $2`,
        [rows[0].id, roleIds[role]],
      )
      return rows[0].id as string
    }

    const isProduction = process.env.NODE_ENV === 'production'
    const passwords = resolveOperatorPasswords(isProduction)

    // Legacy demo data (pre-010 seeds used kaziforce.local and example.com
    // addresses) is removed first, so a re-seed converges on the gmail accounts
    // instead of keeping two sets (D-128). Order matters: seeded audit rows go
    // first because they reference the old actor; then the content those users
    // owned; then the rows. The old operator accounts are SOFT-deleted, not
    // hard-deleted: real audit rows may still reference them and the ledger is
    // append-only, while example.com is a reserved documentation domain that no
    // real user can ever own, so those rows are safe to hard-delete.
    await conn.query(`DELETE FROM audit_log WHERE metadata->>'seed' = 'true'`)
    await conn.query(
      `DELETE FROM flags WHERE content_item_id IN (
         SELECT id FROM content_items WHERE owner_id IN (
           SELECT id FROM users WHERE lower(email) LIKE '%@example.com' OR lower(email) LIKE '%@kaziforce.local'))`,
    )
    await conn.query(
      `DELETE FROM content_items WHERE owner_id IN (
         SELECT id FROM users WHERE lower(email) LIKE '%@example.com' OR lower(email) LIKE '%@kaziforce.local')`,
    )
    await conn.query(`DELETE FROM users WHERE lower(email) LIKE '%@example.com'`)
    await conn.query(`UPDATE users SET is_deleted = true WHERE lower(email) LIKE '%@kaziforce.local' AND is_deleted = false`)

    const operatorIds: Record<string, string> = {}
    for (const op of OPERATORS) {
      const hash = await bcrypt.hash(passwords[op.role], 12)
      operatorIds[op.email] = await upsertUser(op.email, op.name, op.role, ACCOUNT_STATUS.Active, hash, true, op.avatarUrl)
    }
    for (const u of SAMPLE_USERS) {
      await upsertUser(u.email, u.name, u.role, u.status, null, false, u.avatarUrl) // platform accounts never sign in here
    }

    // SEED_PROFILE=worst adds the break-ui worst-case rows on top of the demo
    // set: long and non-Latin identities plus a large page count. Fixed input,
    // so the worst profile is as reproducible as the demo one.
    const profile = process.env.SEED_PROFILE === 'worst' ? 'worst' : 'demo'
    if (profile === 'worst') {
      for (const u of WORST_USERS) await upsertUser(u.email, u.name, u.role, u.status, null, false)
      for (let i = 0; i < 40; i += 1) {
        const n = String(i + 1).padStart(2, '0')
        await upsertUser(`person.${n}@example.com`, `Additional Person ${n}`, 'viewer', ACCOUNT_STATUS.Active, null, false)
      }
    }

    // Sample content + flags (SAMPLE DATA) — replace prior sample rows so the
    // seed is idempotent. Demo content is recognised by the is_demo_account
    // marker on the owning user (D-128), not by an email-domain pattern, so a
    // re-seed can never sweep up a real account.
    await conn.query(
      `DELETE FROM flags WHERE content_item_id IN (
         SELECT id FROM content_items WHERE owner_id IN (SELECT id FROM users WHERE is_demo_account))`,
    )
    await conn.query(`DELETE FROM content_items WHERE owner_id IN (SELECT id FROM users WHERE is_demo_account)`)

    const userIds = await conn.query<{ id: string; email: string }>(
      `SELECT id, email FROM users WHERE is_demo_account AND lower(email) <> $1`,
      [SEED_ACTOR.email],
    )
    const byEmail = new Map(userIds.rows.map((r) => [r.email.toLowerCase(), r.id]))
    const ownerIds = SAMPLE_USERS.map((u) => byEmail.get(u.email.toLowerCase())!)
    // Reporters rotate across eight accounts so record-panel counts differ.
    const reporterFor = (i: number) => ownerIds[2 + (i % 8)]
    // Decisions rotate across both Moderators so the audit trail shows two
    // operators acting (D-128).
    const moderatorIds = OPERATORS.filter((o) => o.role === ROLE_NAMES[1]).map((o) => operatorIds[o.email])
    const now = Date.now()
    const flagIds: string[] = []

    for (const { status, i } of FLAG_PLAN) {
      const ownerIdx = status === 'Escalated' && i % 2 === 0 ? ESCALATED_OWNER_IDX : i % 9
      // Two owners carry several items so the record panel has real history.
      const owner = i % 7 === 0 ? ownerIds[2] : i % 5 === 0 ? ownerIds[1] : ownerIds[ownerIdx]
      const [category, reason] = [
        ['off_platform_payment', 'Possible off-platform payment request'],
        ['abusive_language', 'Abusive or dismissive language in the body'],
        ['spam_or_promotion', 'Repeated promotional links across listings'],
        ['credential_misrepresentation', 'Claimed certification not evidenced'],
        ['ip_infringement', 'Portfolio item may reuse protected work'],
        ['other', 'Reported by a buyer for policy review'],
      ][i % 6]
      const createdAt = new Date(now - i * 37 * 60_000)
      const { rows } = await conn.query(
        `INSERT INTO content_items (content_type, owner_id, created_at)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [CONTENT_TYPES[i % 3], owner, new Date(createdAt.getTime() - 86_400_000)],
      )
      const decided = status === 'Approved' || status === 'Rejected'
      const flag = await conn.query<{ id: string }>(
        `INSERT INTO flags (content_item_id, reported_by, severity, flag_status, reason, reason_category, created_at, decided_by, decided_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id`,
        [
          rows[0].id,
          reporterFor(i),
          SEVERITIES[i % 3],
          status,
          reason,
          category,
          createdAt,
          decided ? moderatorIds[i % moderatorIds.length] : null,
          decided ? new Date(createdAt.getTime() + 3_600_000) : null,
        ],
      )
      flagIds.push(flag.rows[0].id)
    }

    if (profile === 'worst') {
      // 60 extra pending flags with long reasons, owned in rotation.
      const worstIds = WORST_USERS.map((u) => byEmail.get(u.email.toLowerCase())!)
      for (let i = 0; i < 60; i += 1) {
        const created = new Date(now - i * 11 * 60_000)
        const item = await conn.query<{ id: string }>(
          `INSERT INTO content_items (content_type, owner_id, created_at) VALUES ($1, $2, $3) RETURNING id`,
          [CONTENT_TYPES[i % 3], worstIds[i % worstIds.length], created],
        )
        const flag = await conn.query<{ id: string }>(
          `INSERT INTO flags (content_item_id, reported_by, severity, flag_status, reason, reason_category, created_at)
           VALUES ($1, $2, $3, 'Pending', $4, 'other', $5) RETURNING id`,
          [
            item.rows[0].id,
            reporterFor(i),
            SEVERITIES[i % 3],
            `Worst-case probe row ${i + 1}: a deliberately long report reason that occupies several lines in the queue table and must not squeeze the action buttons out of the row.`,
            created,
          ],
        )
        flagIds.push(flag.rows[0].id)
      }
    }

    // D-124: databases seeded before the rename hold the old sample.* keys;
    // drop them so a re-seed converges on the renamed set instead of keeping both.
    await conn.query(`DELETE FROM system_settings WHERE key LIKE 'sample.%'`)

    for (const [key, value, toggle] of DEMO_SETTINGS) {
      await conn.query(
        `INSERT INTO system_settings (key, value, is_feature_toggle)
         VALUES ($1, $2, $3)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, is_feature_toggle = EXCLUDED.is_feature_toggle`,
        [key, value, toggle],
      )
    }

    // Seeded audit history (SAMPLE DATA, D-128 — 120 rows across all five
    // operators so the audit explorer shows a realistic, varied trail). Every
    // row carries metadata.seed = true, so no seeded event can be mistaken for
    // a real operator action (D-107), and the action types are restricted to
    // what each role can actually do: a Viewer never appears changing settings.
    // The synthetic audit actor is a real user row so the ledger's FK holds;
    // no events are attributed to it any more (operator actors above).
    await upsertUser(SEED_ACTOR.email, SEED_ACTOR.name, 'viewer', ACCOUNT_STATUS.Active, null, true)
    const ACTIONS_BY_ROLE: Record<string, string[]> = {
      [ROLE_NAMES[0]]: ['Operator Login', 'Authorization Denied'],
      [ROLE_NAMES[1]]: ['Operator Login', 'Content Approved', 'Content Rejected', 'Content Escalated', 'User Suspended'],
      [ROLE_NAMES[2]]: [
        'Operator Login',
        'Content Approved',
        'Content Escalated',
        'Role Assigned',
        'Configuration Updated',
        'Flag Overruled',
        'Escalation Upheld',
        'Account Terminated',
      ],
    }
    const USER_TARGET_ACTIONS = new Set(['User Suspended', 'Account Terminated', 'Role Assigned'])
    for (let i = 0; i < 120; i += 1) {
      const op = OPERATORS[i % OPERATORS.length]
      const pool = ACTIONS_BY_ROLE[op.role]
      const action = pool[(i * 3) % pool.length]
      const isUserTarget = USER_TARGET_ACTIONS.has(action)
      const outcome = i % 13 === 0 ? 'Failure' : i % 9 === 0 ? 'Blocked' : 'Success'
      await conn.query(
        `INSERT INTO audit_log (operator_id, action_type, target_entity_type, target_entity_id, metadata, created_at, actor_ip, outcome, correlation_id)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, '127.0.0.1', $7, $8)`,
        [
          operatorIds[op.email],
          action,
          isUserTarget ? 'platform_user' : 'flag',
          isUserTarget ? ownerIds[(i * 5) % ownerIds.length] : flagIds[i % flagIds.length],
          JSON.stringify({ seed: true, note: `Seeded history row ${i + 1}` }),
          new Date(now - ((i * 5) % 336) * 3_600_000),
          outcome,
          `seed-${String(i + 1).padStart(3, '0')}`,
        ],
      )
    }

    const counts = await conn.query<{ users: string; flags: string; content: string; audit: string; settings: string }>(
      `SELECT
         (SELECT count(*) FROM users) AS users,
         (SELECT count(*) FROM flags) AS flags,
         (SELECT count(*) FROM content_items) AS content,
         (SELECT count(*) FROM audit_log) AS audit,
         (SELECT count(*) FROM system_settings) AS settings`,
    )

    await conn.query('COMMIT')
    const c = counts.rows[0]
    console.log(
      `seed complete (${profile} profile) — SAMPLE DATA: ${c.users} users, ${c.content} content items, ${c.flags} flags, ${c.audit} audit rows, ${c.settings} settings keys`,
    )
    if (isProduction) {
      // Never print production credentials.
      console.log('operator accounts seeded from environment variables (passwords not shown).')
    } else {
      console.log('demo operator credentials (local development only — not for production):')
      for (const op of OPERATORS) console.log(`  ${op.role.padEnd(12)} ${op.email}  /  ${passwords[op.role]}`)
    }
  } catch (err) {
    await conn.query('ROLLBACK')
    throw err
  } finally {
    conn.release()
    await pool.end()
  }
}

main().catch((err) => {
  console.error('seed failed:', err instanceof Error ? err.message : err)
  process.exit(1)
})
