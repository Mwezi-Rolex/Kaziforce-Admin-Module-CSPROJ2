import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db/pool'
import { requireAuth, type AuthedRequest } from '../middleware/auth'
import { requirePermission } from '../middleware/requirePermission'
import { ApiError } from '../middleware/errors'
import { AUDIT_ACTIONS, ERROR_CODES, PERMISSION_KEYS } from '../lib/vocabulary'
import { writeEvent, auditContext } from '../services/auditLogger'

// System settings API (CON-SET-001/002; Ch5 §3.6.6).
//
// Super Admin only (`settings.manage`). Every ACTUAL change is audited, which
// also satisfies FR-ADM-034 (configuration changes recorded) and SEC-AUD-005
// (security configuration changes logged). A write whose value is already in
// force is refused as a no-op (409 SETTING-003) and writes no audit event
// (SEMANTIC_MODEL.md BUG-11, fixed).
//
// Keys are demo configuration chosen by the build: the documents name no
// concrete settings keys (OQ-2), so the seed defines a small set with names
// tied to documented console features, presented without the former sample.*
// labelling at the owner's request (D-124). This endpoint UPDATES existing keys
// only — an unknown key is a 404; it never creates keys.

export const settingsRouter = Router()
settingsRouter.use(requireAuth)

// FR-ADM-031: visibility into active feature configurations is open to any
// authenticated operator (read-only); mutation is Super Admin only.
const SELECT_SETTINGS = `
  SELECT s.key, s.value, s.is_feature_toggle AS "isFeatureToggle",
         s.updated_at AS "updatedAt", u.email AS "updatedByEmail"
  FROM system_settings s
  LEFT JOIN users u ON u.id = s.updated_by`

settingsRouter.get('/', async (_req: AuthedRequest, res, next) => {
  try {
    const { rows } = await pool.query(`${SELECT_SETTINGS} ORDER BY s.is_feature_toggle DESC, s.key`)
    res.json({ success: true, data: rows, timestamp: new Date().toISOString() })
  } catch (err) {
    next(err)
  }
})

const keySchema = z
  .string()
  .trim()
  .min(1, 'Key is required')
  .max(120, 'Key is too long')
  .regex(/^[a-z0-9._-]+$/, 'Key may contain only lowercase letters, digits, dot, underscore and hyphen')

const valueSchema = z.object({ value: z.string().max(1000, 'Value is too long') })

// Create or update a configuration value (FR-ADM-019 configurable application
// settings, FR-ADM-020 configurable business rules).
settingsRouter.put(
  '/:key',
  requirePermission(PERMISSION_KEYS.settingsManage),
  async (req: AuthedRequest, res, next) => {
    try {
      const key = keySchema.parse(req.params.key)
      const parsed = valueSchema.safeParse(req.body)
      if (!parsed.success) throw new ApiError(422, ERROR_CODES.validation, parsed.error.issues[0]?.message ?? 'Invalid value')

      const existing = await pool.query(`SELECT value FROM system_settings WHERE key = $1`, [key])
      if (!existing.rows[0]) throw new ApiError(404, ERROR_CODES.settingNotFound, 'No such configuration key')
      if (existing.rows[0].value === parsed.data.value) {
        throw new ApiError(409, ERROR_CODES.settingNoop, 'Configuration already has this value')
      }

      const { rows } = await pool.query(
        `UPDATE system_settings SET value = $2, updated_at = now(), updated_by = $3
         WHERE key = $1
         RETURNING key, value, is_feature_toggle AS "isFeatureToggle", updated_at AS "updatedAt"`,
        [key, parsed.data.value, req.user!.id],
      )
      await writeEvent({
        operatorId: req.user!.id,
        actionType: AUDIT_ACTIONS.configurationUpdated,
        targetEntityType: 'system_setting',
        targetEntityId: null,
        outcome: 'Success',
        ...auditContext(req),
        metadata: { key, from: existing.rows[0].value, to: parsed.data.value },
      })
      res.json({ success: true, data: rows[0], timestamp: new Date().toISOString() })
    } catch (err) {
      next(err)
    }
  },
)

const toggleSchema = z.object({ enabled: z.boolean() })

// Feature toggle (FR-ADM-026 enable/disable features; FR-ADM-029 rollback
// without redeployment — flipping the flag back is the rollback).
settingsRouter.post(
  '/:key/toggle',
  requirePermission(PERMISSION_KEYS.settingsManage),
  async (req: AuthedRequest, res, next) => {
    try {
      const key = keySchema.parse(req.params.key)
      const parsed = toggleSchema.safeParse(req.body)
      if (!parsed.success) throw new ApiError(422, ERROR_CODES.validation, 'enabled must be a boolean')

      const existing = await pool.query(
        `SELECT value, is_feature_toggle AS "isFeatureToggle" FROM system_settings WHERE key = $1`,
        [key],
      )
      if (!existing.rows[0]) throw new ApiError(404, ERROR_CODES.settingNotFound, 'No such configuration key')
      if (!existing.rows[0].isFeatureToggle) {
        throw new ApiError(409, ERROR_CODES.settingNotToggle, 'This key is a configuration value, not a feature toggle')
      }
      const nextValue = parsed.data.enabled ? 'true' : 'false'
      if (existing.rows[0].value === nextValue) {
        throw new ApiError(409, ERROR_CODES.settingNoop, 'Feature is already in the requested state')
      }

      const { rows } = await pool.query(
        `UPDATE system_settings SET value = $2, updated_at = now(), updated_by = $3
         WHERE key = $1
         RETURNING key, value, is_feature_toggle AS "isFeatureToggle", updated_at AS "updatedAt"`,
        [key, nextValue, req.user!.id],
      )
      await writeEvent({
        operatorId: req.user!.id,
        actionType: AUDIT_ACTIONS.featureToggleChanged,
        targetEntityType: 'system_setting',
        targetEntityId: null,
        outcome: 'Success',
        ...auditContext(req),
        metadata: { key, from: existing.rows[0].value, to: nextValue },
      })
      res.json({ success: true, data: rows[0], timestamp: new Date().toISOString() })
    } catch (err) {
      next(err)
    }
  },
)
