import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db/pool'
import { requireAuth, type AuthedRequest } from '../middleware/auth'
import { requirePermission } from '../middleware/requirePermission'
import { ApiError } from '../middleware/errors'
import { writeEvent, auditContext, type AuditContext } from '../services/auditLogger'
import { createModelClient, type PredictInput, type SuggestionResult } from '../services/modelClient'
import { uuidParamSchema } from '../lib/params'
import {
  ACCOUNT_STATUS,
  AUDIT_ACTIONS,
  ERROR_CODES,
  FLAG_SEVERITY_FILTERS,
  FLAG_STATUS,
  FLAG_STATUS_FILTERS,
  MODERATION_DECISIONS,
  PERMISSION_KEYS,
} from '../lib/vocabulary'

const modelClient = createModelClient()

// Moderation queue API (CON-MOD-001…004; Ch5 §3.6.4; Note 8 UC3–UC6 + activity diagram).
// Every decision writes an immutable audit event (Ch5 §3.6.5). The model never
// decides — the moderator does (AGENTS.md ML rules); ML suggestions arrive in slice 8.

export const moderationRouter = Router()
moderationRouter.use(requireAuth)

const FLAG_SELECT = `
  SELECT f.id, f.content_item_id AS "contentItemId", f.severity, f.flag_status AS "flagStatus",
         f.reason, f.reported_by AS "reportedBy", f.created_at AS "createdAt",
         f.decided_by AS "decidedBy", f.decided_at AS "decidedAt",
         c.content_type AS "contentType", c.owner_id AS "ownerId",
         c.created_at AS "contentCreatedAt",
         owner.email AS "ownerEmail",
         reporter.email AS "reporterEmail"
  FROM flags f
  JOIN content_items c ON c.id = f.content_item_id
  LEFT JOIN users owner ON owner.id = c.owner_id
  LEFT JOIN users reporter ON reporter.id = f.reported_by`

const SEVERITY_RANK = `CASE f.severity WHEN 'High' THEN 3 WHEN 'Medium' THEN 2 ELSE 1 END`

const listSchema = z.object({
  severity: z.enum(FLAG_SEVERITY_FILTERS).optional().default('All'),
  status: z.enum(FLAG_STATUS_FILTERS).optional().default('All'),
  page: z.coerce.number().int().min(1).optional().default(1),
  size: z.coerce.number().int().min(1).max(100).optional().default(20),
})

// Queue listing is read-only and open to every operator (Viewer sees the
// read-only view, per the export); decisions are gated per-route below.
moderationRouter.get('/queue', async (req: AuthedRequest, res, next) => {
  try {
    const parsed = listSchema.safeParse(req.query)
    if (!parsed.success) throw new ApiError(422, ERROR_CODES.validation, parsed.error.issues[0]?.message ?? 'Invalid query')
    const { severity, status, page, size } = parsed.data
    const filters: string[] = []
    const params: unknown[] = []
    if (severity !== 'All') {
      params.push(severity)
      filters.push(`f.severity = $${params.length}`)
    }
    if (status !== 'All') {
      params.push(status)
      filters.push(`f.flag_status = $${params.length}`)
    }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : ''
    const count = await pool.query<{ total: string }>(`SELECT count(*) AS total FROM flags f ${where}`, params)
    params.push(size, (page - 1) * size)
    const { rows } = await pool.query(
      // Rule-based priority: severity rank desc, then oldest first (Ch5 §3.2.1 routing logic).
      `${FLAG_SELECT} ${where} ORDER BY ${SEVERITY_RANK} DESC, f.created_at ASC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    )
    res.json({
      success: true,
      data: rows,
      meta: { page, size, total: Number(count.rows[0].total) },
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    next(err)
  }
})

const DECISION_TO_STATUS: Record<string, string> = {
  approve: FLAG_STATUS.Approved,
  reject: FLAG_STATUS.Rejected,
  escalate: FLAG_STATUS.Escalated,
}
const DECISION_TO_AUDIT: Record<string, string> = {
  approve: AUDIT_ACTIONS.contentApproved,
  reject: AUDIT_ACTIONS.contentRejected,
  escalate: AUDIT_ACTIONS.contentEscalated,
}

// Build the feature payload the model service expects (ml/generate_data.py
// features). Everything is derived from the database; nothing is trusted from
// the client. Reporter history and prior flags are counted as at flag creation.
async function buildPredictionInput(flagId: string): Promise<PredictInput | null> {
  const { rows } = await pool.query(
    `SELECT f.reason, f.reason_category AS "reasonCategory", f.created_at AS "createdAt",
            f.reported_by AS "reportedBy",
            c.content_type AS "contentType", c.owner_id AS "ownerId",
            owner.created_at AS "ownerCreatedAt",
            (SELECT count(*) FROM flags rf WHERE rf.reported_by = f.reported_by AND rf.created_at < f.created_at) AS "reporterHistory",
            (SELECT count(*) FROM flags pf JOIN content_items pc ON pc.id = pf.content_item_id
               WHERE pc.owner_id = c.owner_id AND pf.created_at < f.created_at) AS "priorFlagsAccount"
     FROM flags f
     JOIN content_items c ON c.id = f.content_item_id
     LEFT JOIN users owner ON owner.id = c.owner_id
     WHERE f.id = $1`,
    [flagId],
  )
  const row = rows[0]
  if (!row) return null
  const ageDays = row.ownerCreatedAt
    ? Math.max(0, Math.round((new Date(row.createdAt).getTime() - new Date(row.ownerCreatedAt).getTime()) / 86_400_000))
    : 0
  return {
    reason_category: row.reasonCategory ?? 'other',
    content_type: row.contentType,
    report_text: row.reason ?? '',
    reporter_history: Number(row.reporterHistory) || 0,
    account_age_days: ageDays,
    prior_flags_account: Number(row.priorFlagsAccount) || 0,
  }
}

// GET a suggestion for one flag (fail-safe: unavailable on any model error).
moderationRouter.get('/flags/:id/suggestion', async (req: AuthedRequest, res, next) => {
  try {
    const flagId = uuidParamSchema('Flag ID').parse(req.params.id)
    const input = await buildPredictionInput(flagId)
    if (!input) throw new ApiError(404, ERROR_CODES.flagNotFound, 'Flag not found')
    const suggestion = await modelClient.predict(input)
    res.json({ success: true, data: suggestion, timestamp: new Date().toISOString() })
  } catch (err) {
    next(err)
  }
})

const suggestionsSchema = z.object({ flagIds: z.array(uuidParamSchema('Flag ID')).min(1).max(100) })

// Narrative explanation (D-135): the story restates the model's actual inputs —
// reason, category, content type, reporter history, prior flags on the owner —
// as short sentences and ends in the suggestion. Nothing is invented: every
// clause comes from the prediction input or the model's own output.
const REASON_LABELS: Record<string, string> = {
  off_platform_payment: 'off-platform payment',
  abusive_language: 'abusive language',
  spam_or_promotion: 'spam or promotion',
  credential_misrepresentation: 'credential misrepresentation',
  ip_infringement: 'intellectual-property misuse',
  other: 'policy',
}

function describeSuggestion(
  input: PredictInput,
  prediction: Extract<SuggestionResult, { available: true }>,
): string {
  const category = REASON_LABELS[input.reason_category] ?? 'policy'
  const reporterPart =
    input.reporter_history === 0
      ? 'a first-time reporter'
      : `a reporter who has filed ${input.reporter_history} flag${input.reporter_history === 1 ? '' : 's'} before`
  const ownerPart =
    input.prior_flags_account === 0
      ? 'the content owner has no earlier flags on this account'
      : `the content owner has ${input.prior_flags_account} earlier flag${input.prior_flags_account === 1 ? '' : 's'} on this account`
  const linkClause = /https?:\/\/|www\./i.test(input.report_text) ? ' It links outside the platform.' : ''
  const ageClause = input.account_age_days < 14 ? ' The account behind the content is new.' : ''
  const confidence = Math.round(prediction.confidence * 100)
  return (
    `A ${category} report on a ${input.content_type.toLowerCase()}, filed by ${reporterPart}; ${ownerPart}.` +
    `${linkClause}${ageClause} ` +
    `Reading those signals against the patterns it learned from simulated moderation history, the model scores ` +
    `this ${prediction.severity} severity and suggests ${prediction.action} (${confidence}% confidence).`
  )
}

// Batch suggestions for the queue view. Each flag resolves independently and
// fails safe, so one model failure never blocks the moderation workflow.
moderationRouter.post('/suggestions', async (req: AuthedRequest, res, next) => {
  try {
    const parsed = suggestionsSchema.safeParse(req.body)
    if (!parsed.success) throw new ApiError(422, ERROR_CODES.validation, 'flagIds must be a non-empty array of UUIDs')
    const entries = await Promise.all(
      parsed.data.flagIds.map(async (id) => {
        const input = await buildPredictionInput(id)
        if (!input) return [id, { available: false, reason: 'flag not found' } satisfies SuggestionResult] as const
        const prediction = await modelClient.predict(input)
        const result = prediction.available
          ? { ...prediction, story: describeSuggestion(input, prediction) }
          : prediction
        return [id, result] as const
      }),
    )
    res.json({
      success: true,
      data: Object.fromEntries(entries),
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    next(err)
  }
})

async function decideFlag(
  actorId: string,
  flagId: string,
  decision: keyof typeof DECISION_TO_STATUS,
  context: AuditContext = { actorIp: null, correlationId: null },
) {
  // The state machine's single enforcement point: the UPDATE re-checks the
  // status inside the statement, so a concurrent decision (double-click, two
  // operators, a retry) can never both apply — the loser's UPDATE matches no
  // row and is refused with 409 (SEMANTIC_MODEL.md BUG-2, fixed).
  const { rows } = await pool.query(
    `UPDATE flags f SET flag_status = $2, decided_by = $3, decided_at = now()
     WHERE f.id = $1 AND f.flag_status = $4
     RETURNING f.content_item_id AS "contentItemId",
               (SELECT c.owner_id FROM content_items c WHERE c.id = f.content_item_id) AS "ownerId"`,
    [flagId, DECISION_TO_STATUS[decision], actorId, FLAG_STATUS.Pending],
  )
  const flag = rows[0]
  if (!flag) {
    const existing = await pool.query(`SELECT flag_status FROM flags WHERE id = $1`, [flagId])
    if (!existing.rows[0]) throw new ApiError(404, ERROR_CODES.flagNotFound, 'Flag not found')
    throw new ApiError(
      409,
      ERROR_CODES.flagAlreadyDecided,
      `Flag is already ${existing.rows[0].flag_status}; only Pending flags can be decided`,
    )
  }
  // Record the model's suggestion, its version, and whether the moderator
  // followed or overrode it. Fail-safe: the decision is never blocked by the model.
  const input = await buildPredictionInput(flagId)
  const suggestion = input ? await modelClient.predict(input) : ({ available: false, reason: 'no input' } as SuggestionResult)
  const suggestionMeta = suggestion.available
    ? {
        available: true,
        severity: suggestion.severity,
        action: suggestion.action,
        confidence: suggestion.confidence,
        modelVersion: suggestion.modelVersion,
        followed: suggestion.action === decision,
      }
    : { available: false, reason: suggestion.reason }

  await writeEvent({
    operatorId: actorId,
    actionType: DECISION_TO_AUDIT[decision],
    targetEntityType: 'flag',
    targetEntityId: flagId,
    outcome: 'Success',
    ...context,
    metadata: { decision, contentItemId: flag.contentItemId, ownerId: flag.ownerId, suggestion: suggestionMeta },
  })
}

const decisionSchema = z.object({ decision: z.enum(MODERATION_DECISIONS) })

moderationRouter.post(
  '/flags/:id/decision',
  requirePermission(PERMISSION_KEYS.moderationDecide),
  async (req: AuthedRequest, res, next) => {
    try {
      const flagId = uuidParamSchema('Flag ID').parse(req.params.id)
      const parsed = decisionSchema.safeParse(req.body)
      if (!parsed.success) throw new ApiError(422, ERROR_CODES.validation, 'Decision must be approve, reject, or escalate')
      await decideFlag(req.user!.id, flagId, parsed.data.decision, auditContext(req))
      res.json({ success: true, data: { id: flagId, status: DECISION_TO_STATUS[parsed.data.decision] }, timestamp: new Date().toISOString() })
    } catch (err) {
      next(err)
    }
  },
)

const bulkSchema = z.object({
  flagIds: z.array(uuidParamSchema('Flag ID')).min(1).max(100),
  decision: z.enum(MODERATION_DECISIONS),
})

// Bulk approve/reject/escalate (CON-MOD-003). Each state change gets its own
// audit event (the export's bulk-confirmation copy is explicit about this), and
// each flag commits independently: applied/failed are reported per flag. There
// is deliberately no wrapping transaction — the per-flag guard inside
// decideFlag is what keeps concurrent bulks honest.
moderationRouter.post('/bulk', requirePermission(PERMISSION_KEYS.moderationDecide), async (req: AuthedRequest, res, next) => {
  try {
    const parsed = bulkSchema.safeParse(req.body)
    if (!parsed.success) throw new ApiError(422, ERROR_CODES.validation, parsed.error.issues[0]?.message ?? 'Invalid bulk request')
    const { flagIds, decision } = parsed.data
    const applied: string[] = []
    const failed: Array<{ id: string; reason: string }> = []
    for (const id of flagIds) {
      try {
        await decideFlag(req.user!.id, id, decision, auditContext(req))
        applied.push(id)
      } catch (e) {
        failed.push({ id, reason: e instanceof ApiError ? e.message : 'Failed' })
      }
    }
    res.json({
      success: true,
      data: { applied, failed, decision },
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    next(err)
  }
})

// Super Admin escalation lane (CON-MOD-004; Note 8 activity diagram):
// overrule -> flag Approved; uphold and ban -> owner Terminated AND the flag
// resolved to Rejected so it leaves the lane (SEMANTIC_MODEL.md BUG-7, fixed).
// Both resolutions claim the flag with a guarded UPDATE (status re-checked in
// the statement), so concurrent Super Admins cannot double-resolve one flag,
// and the owner ban is guarded so the shared owner is banned exactly once.
const escalationSchema = z.object({ resolution: z.enum(['overrule', 'uphold']) })

moderationRouter.post(
  '/flags/:id/escalation',
  requirePermission(PERMISSION_KEYS.moderationEscalation),
  async (req: AuthedRequest, res, next) => {
    try {
      const flagId = uuidParamSchema('Flag ID').parse(req.params.id)
      const parsed = escalationSchema.safeParse(req.body)
      if (!parsed.success) throw new ApiError(422, ERROR_CODES.validation, 'Resolution must be overrule or uphold')
      const { resolution } = parsed.data

      if (resolution === 'overrule') {
        const { rows } = await pool.query(
          `UPDATE flags SET flag_status = $2, decided_by = $3, decided_at = now()
           WHERE id = $1 AND flag_status = $4
           RETURNING content_item_id AS "contentItemId"`,
          [flagId, FLAG_STATUS.Approved, req.user!.id, FLAG_STATUS.Escalated],
        )
        if (!rows[0]) {
          const existing = await pool.query(`SELECT flag_status FROM flags WHERE id = $1`, [flagId])
          if (!existing.rows[0]) throw new ApiError(404, ERROR_CODES.flagNotFound, 'Flag not found')
          throw new ApiError(409, ERROR_CODES.flagNotEscalated, 'Only escalated flags can be resolved in the escalation lane')
        }
        await writeEvent({
          operatorId: req.user!.id,
          actionType: AUDIT_ACTIONS.flagOverruled,
          targetEntityType: 'flag',
          targetEntityId: flagId,
          outcome: 'Success',
          ...auditContext(req),
          metadata: { resolution: 'overrule', contentItemId: rows[0].contentItemId },
        })
        return res.json({ success: true, data: { id: flagId, status: FLAG_STATUS.Approved }, timestamp: new Date().toISOString() })
      }

      // uphold: resolve the flag to Rejected and ban the content owner
      // (Set User: Terminated in the activity diagram).
      const { rows: claimed } = await pool.query(
        `UPDATE flags SET flag_status = $2, decided_by = $3, decided_at = now()
         WHERE id = $1 AND flag_status = $4
         RETURNING content_item_id AS "contentItemId",
                   (SELECT c.owner_id FROM content_items c WHERE c.id = flags.content_item_id) AS "ownerId"`,
        [flagId, FLAG_STATUS.Rejected, req.user!.id, FLAG_STATUS.Escalated],
      )
      const flag = claimed[0]
      if (!flag) {
        const existing = await pool.query(`SELECT flag_status FROM flags WHERE id = $1`, [flagId])
        if (!existing.rows[0]) throw new ApiError(404, ERROR_CODES.flagNotFound, 'Flag not found')
        throw new ApiError(409, ERROR_CODES.flagNotEscalated, 'Only escalated flags can be resolved in the escalation lane')
      }
      if (!flag.ownerId) throw new ApiError(409, ERROR_CODES.flagNoOwner, 'Flagged content has no owner to ban')
      const { rows: owner } = await pool.query(`SELECT status FROM users WHERE id = $1`, [flag.ownerId])
      if (!owner[0]) throw new ApiError(404, ERROR_CODES.userNotFound, 'Content owner not found')

      // Guarded ban: if another uphold already terminated this owner, the
      // UPDATE matches no row — the resolution still completes, but the ban is
      // audited exactly once (by whichever uphold applied it).
      const { rows: banned } = await pool.query(
        `UPDATE users SET status = $2 WHERE id = $1 AND status <> $2 RETURNING id`,
        [flag.ownerId, ACCOUNT_STATUS.Terminated],
      )
      if (banned[0]) {
        await writeEvent({
          operatorId: req.user!.id,
          actionType: AUDIT_ACTIONS.accountTerminated,
          targetEntityType: 'user',
          targetEntityId: flag.ownerId,
          outcome: 'Success',
          ...auditContext(req),
          metadata: { resolution: 'uphold', flagId, contentItemId: flag.contentItemId },
        })
      }
      await writeEvent({
        operatorId: req.user!.id,
        actionType: AUDIT_ACTIONS.escalationUpheld,
        targetEntityType: 'flag',
        targetEntityId: flagId,
        outcome: 'Success',
        ...auditContext(req),
        metadata: { bannedUserId: flag.ownerId, ownerWasAlreadyTerminated: !banned[0] },
      })
      res.json({ success: true, data: { id: flagId, status: FLAG_STATUS.Rejected, ownerBanned: true }, timestamp: new Date().toISOString() })
    } catch (err) {
      next(err)
    }
  },
)
