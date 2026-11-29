import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../../app/SessionContext'
import { Pager } from '../../components/ui/Pager'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Notice } from '../../components/ui/Notice'
import { Button, EmptyState, ErrorState, Loading, PageTitle, Pill } from '../../components/ui/primitives'
import { Toolbar } from '../../components/ui/Toolbar'
import { api } from '../../lib/api'
import { PERMISSIONS, can } from '../../lib/permissions'
import type { Flag, FlagStatus, Severity } from '../../lib/types'
import { useApi } from '../../lib/useApi'
import { formatDateTime } from '../../lib/format'

const SEVERITY_TONE: Record<Severity, 'high' | 'medium' | 'low'> = { High: 'high', Medium: 'medium', Low: 'low' }

const STATUS_TONE: Partial<Record<FlagStatus, 'neutral' | 'active' | 'suspended'>> = {
  Pending: 'neutral',
  Approved: 'active',
  Rejected: 'suspended',
  Escalated: 'suspended',
}

// Shape returned by POST /api/v1/moderation/suggestions (per flag).
type Suggestion = { available: true; severity: Severity; action: string; confidence: number; modelVersion: string } | { available: false; reason: string }

const SEVERITY_ORDER: Record<Severity, number> = { High: 3, Medium: 2, Low: 1 }

// Human-readable case code (D-132): the UUID stays in the audit trail; the
// queue shows a short deterministic letters-and-numbers code, like SAF-1565.
const caseCode = (id: string) => {
  let h = 0
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return `PV-${h.toString(36).toUpperCase().padStart(4, '0').slice(-4)}`
}

// Relative age for the card meta row ("4 hr ago").
const ageLabel = (iso: string) => {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`
  return `${Math.floor(hrs / 24)} d ago`
}

// Inline SVG icons (D-132/D-133): decorative, never text glyphs (D-104), and
// never the only label on a control.
const TriangleWarnIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10.3 4.1 2.9 17a1.9 1.9 0 0 0 1.7 2.9h14.8a1.9 1.9 0 0 0 1.7-2.9L13.7 4.1a1.9 1.9 0 0 0-3.4 0Z" />
    <line x1="12" y1="9.5" x2="12" y2="13.8" />
    <circle cx="12" cy="16.8" r="0.6" fill="currentColor" stroke="none" />
  </svg>
)

const CheckCircleIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12.2 2.4 2.4 4.6-5" />
  </svg>
)

const XCircleIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6" />
  </svg>
)

const EscalateIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17 17 7" />
    <path d="M9.5 7H17v7.5" />
  </svg>
)

const DECISION_ICON = { approve: CheckCircleIcon, reject: XCircleIcon, escalate: EscalateIcon }

// Explanations shown in the expanded card, one per decision. The moderator
// always decides; these say what each decision does before it is confirmed.
const DECISION_INFO: Record<'approve' | 'reject' | 'escalate', { title: string; detail: string }> = {
  approve: { title: 'Approve content', detail: 'The content stays live and the flag closes as not actionable. Recorded in the immutable audit log.' },
  reject: { title: 'Reject content', detail: 'The content is removed from the platform. Recorded in the immutable audit log.' },
  escalate: { title: 'Escalate to Super Admin', detail: 'Sends the case upward: a Super Admin can overrule it to approved, or uphold it with a permanent account ban.' },
}

// Shape of the queue listing's meta block (page/size/total from the API).
type QueueMeta = { page: number; size: number; total: number }

// Suggestion-only display. Never a decision: the moderator approves, rejects or
// escalates. While the batch fetch is in flight this shows a neutral "checking"
// line — "Suggestion unavailable" is reserved for the fail-safe state (the
// service answered and could not help, CON-ML-A-001).
export function SuggestionCell({ suggestion, loading }: { suggestion?: Suggestion; loading?: boolean }) {
  if (loading) {
    return <span className="mono text-[#8c938c]">Checking model…</span>
  }
  if (!suggestion || !suggestion.available) {
    return <span className="mono text-[#666b66]">Suggestion unavailable</span>
  }

  return (
    <span className="flex items-center gap-2">
      <Pill tone={SEVERITY_TONE[suggestion.severity]}>{suggestion.severity}</Pill>
      <span className="mono text-[#5d6961]">{suggestion.action}</span>
      <span className="mono text-[#666b66]">{Math.round(suggestion.confidence * 100)}%</span>
    </span>
  )
}

// Moderation Queue (CON-MOD-001…004). Decisions are Moderator+; the
// escalation lane is Super Admin only. ML suggestions join in slice 8 as
// "Suggestion only" — the moderator always decides.
export function QueuePage() {
  const { user } = useSession()
  const navigate = useNavigate()
  const [lane, setLane] = useState<'queue' | 'escalated'>('queue')
  const [severity, setSeverity] = useState<'All' | Severity>('All')
  const [status, setStatus] = useState<'All' | FlagStatus>('All')
  const [selected, setSelected] = useState<string[]>([])
  const [notice, setNotice] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [acting, setActing] = useState(false)
  const [suggestions, setSuggestions] = useState<Record<string, Suggestion>>({})
  const [suggestionsLoading, setSuggestionsLoading] = useState(false)
  const [sortByPredicted, setSortByPredicted] = useState(false)
  const [page, setPage] = useState(1)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const [menuChoice, setMenuChoice] = useState<'approve' | 'reject' | 'escalate'>('approve')

  const canDecide = can(user?.permissions, PERMISSIONS.moderationDecide)
  const canEscalate = can(user?.permissions, PERMISSIONS.moderationEscalate)
  const effectiveStatus = lane === 'escalated' ? 'Escalated' : status

  // SAFETY: the severity select's option values are exactly this union.
  const onSeverityChange = (e: ChangeEvent<HTMLSelectElement>) => setSeverity(e.target.value as 'All' | Severity)
  // SAFETY: the status select's option values are exactly this union.
  const onStatusChange = (e: ChangeEvent<HTMLSelectElement>) => setStatus(e.target.value as 'All' | FlagStatus)

  // A filter or lane change resets to the first page.
  useEffect(() => {
    setPage(1)
  }, [severity, status, lane])

  // The per-card decision menu closes on any outside click or Escape.
  useEffect(() => {
    if (!menuFor) return
    const close = () => setMenuFor(null)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuFor(null)
    }
    window.addEventListener('click', close)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('click', close)
      window.removeEventListener('keydown', onKey)
    }
  }, [menuFor])

  const listPath = useMemo(
    () => `/api/v1/moderation/queue?severity=${severity}&status=${effectiveStatus}&page=${page}&size=20`,
    [severity, effectiveStatus, page],
  )

  const list = useApi<Flag[]>(listPath)
  const flags = list.data ?? []
  // SAFETY: /api/v1/moderation/queue returns meta as the documented page/size/total block.
  const meta = list.meta as QueueMeta | undefined

  // Fetch suggestion-only predictions for the visible flags. Fail-safe: if the
  // model service is unreachable the response is available:false per flag and
  // the queue still works (CON-ML-A-001, AGENTS.md ML rules).
  useEffect(() => {
    const ids = (list.data ?? []).map((f) => f.id)

    if (!ids.length) {
      setSuggestions({})

      return
    }

    let cancelled = false
    setSuggestionsLoading(true)
    api<Record<string, Suggestion>>('/api/v1/moderation/suggestions', {
      method: 'POST',
      body: JSON.stringify({ flagIds: ids }),
    })
      .then(({ data }) => {
        if (!cancelled) setSuggestions(data)
      })
      .catch(() => {
        if (!cancelled) setSuggestions({})
      })
      .finally(() => {
        if (!cancelled) setSuggestionsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [list.data])

  const displayedFlags = useMemo(() => {
    if (!sortByPredicted) return flags

    // Sort by predicted severity where a suggestion exists, else by stored severity.
    const rank = (f: Flag) => {
      const s = suggestions[f.id]

      return SEVERITY_ORDER[s && s.available ? s.severity : f.severity] ?? 0
    }

    return [...flags].sort((a, b) => rank(b) - rank(a))
  }, [flags, suggestions, sortByPredicted])

  useEffect(() => setSelected([]), [listPath])

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((i) => i !== id) : [...s, id]))
  const allSelected = flags.length > 0 && selected.length === flags.length

  const run = async (fn: () => Promise<string>, fallbackError: string) => {
    setActing(true)
    setError(null)

    try {
      setNotice(await fn())
      list.reload()
      setSelected([])
    } catch (err) {
      setError(err instanceof Error ? err.message : fallbackError)
    } finally {
      setActing(false)
    }
  }

  // RESTYLE_GUIDE §5.4: every decision passes through the two-step dialog.
  // pending holds what the operator asked for; ConfirmDialog's onConfirm runs it.
  const [pending, setPending] = useState<null | {
    title: string
    target: string
    detail: string
    confirmLabel: string
    destructive?: boolean
    run: () => Promise<string>
  }>(null)

  const decide = (id: string, decision: 'approve' | 'reject' | 'escalate') => {
    const flag = flags.find((f) => f.id === id)
    setPending({
      title:
        decision === 'approve' ? 'Approve this content?' : decision === 'reject' ? 'Reject this content?' : 'Escalate to Super Admin?',
      target: (flag ? flag.contentType + ' · ' : '') + caseCode(id),
      detail: 'This is recorded in the immutable audit log.',
      confirmLabel: decision === 'approve' ? 'Approve content' : decision === 'reject' ? 'Reject content' : 'Escalate',
      destructive: decision === 'reject',
      run: async () => {
        await api(`/api/v1/moderation/flags/${id}/decision`, { method: 'POST', body: JSON.stringify({ decision }) })

        return `Decision recorded. Immutable audit event created.`
      },
    })
  }

  // The decision dropdown's own two-step (D-133): pick an option, then press
  // Change. The Change press is the confirmation on this path — the second
  // dialog is not shown here, while bulk actions keep it.
  const applyDecision = (id: string, decision: 'approve' | 'reject' | 'escalate') => {
    void run(async () => {
      await api(`/api/v1/moderation/flags/${id}/decision`, { method: 'POST', body: JSON.stringify({ decision }) })

      return `${DECISION_INFO[decision].title} recorded for ${caseCode(id)}. Immutable audit event created.`
    }, 'Decision failed')
  }

  const bulk = (decision: 'approve' | 'reject' | 'escalate') => {
    if (!selected.length) return
    setPending({
      title: decision === 'approve' ? 'Bulk approve?' : decision === 'reject' ? 'Bulk reject?' : 'Bulk escalate?',
      target: `${selected.length} selected item${selected.length === 1 ? '' : 's'}`,
      detail: 'Each item gets its own immutable audit event.',
      confirmLabel: decision === 'approve' ? 'Approve content' : decision === 'reject' ? 'Reject content' : 'Escalate',
      destructive: decision === 'reject',
      run: async () => {
        const { data } = await api<{ applied: string[]; failed: Array<{ id: string }> }>('/api/v1/moderation/bulk', {
          method: 'POST',
          body: JSON.stringify({ flagIds: selected, decision }),
        })

        const failedNote = data.failed.length ? ` (${data.failed.length} skipped — already decided)` : ''

        return `Bulk ${decision} applied to ${data.applied.length} item${data.applied.length === 1 ? '' : 's'}. Immutable audit events created.${failedNote}`
      },
    })
  }

  const escalate = (id: string, resolution: 'overrule' | 'uphold') => {
    setPending({
      title: resolution === 'overrule' ? 'Overrule this escalation?' : 'Uphold and ban?',
      target: caseCode(id),
      detail:
        resolution === 'overrule'
          ? 'The flag is approved. This is recorded in the immutable audit log.'
          : 'The content owner is terminated. This is recorded in the immutable audit log.',
      confirmLabel: resolution === 'overrule' ? 'Overrule' : 'Uphold and ban',
      destructive: resolution === 'uphold',
      run: async () => {
        await api(`/api/v1/moderation/flags/${id}/escalation`, { method: 'POST', body: JSON.stringify({ resolution }) })

        return resolution === 'overrule'
          ? 'Flag overruled to approved. Immutable audit event created.'
          : 'Escalation upheld — content owner terminated. Immutable audit events created.'
      },
    })
  }

  return (
    <>
      <PageTitle
        kicker="Content moderation"
        title={lane === 'escalated' ? 'Escalation review' : 'Review queue'}
        subtitle={
          lane === 'escalated'
            ? 'Flags a Moderator escalated. Overrule the decision, or uphold it with a permanent ban.'
            : 'Flagged content ranked by severity. Suggestions come from the model, but an operator makes every decision.'
        }
        image="/images/workforce-review.jpg"
      >
        <div className="text-right">
          <p className="font-mono text-[10px] uppercase tracking-[.14em] text-[#636d66]">Rule-based priority queue</p>
          <p className="mt-1 text-xs text-[#636d66]">{canDecide ? 'Decision authority active' : 'Read-only operator view'}</p>
        </div>
      </PageTitle>

      {canEscalate && (
        <div className="mb-5 flex gap-2">
          <button
            onClick={() => setLane('queue')}
            className={`lane-tab ${lane === 'queue' ? 'lane-active' : ''}`}
            aria-pressed={lane === 'queue'}
          >
            Moderation queue
          </button>
          <button
            onClick={() => setLane('escalated')}
            className={`lane-tab ${lane === 'escalated' ? 'lane-active' : ''}`}
            aria-pressed={lane === 'escalated'}
          >
            Escalation review
          </button>
        </div>
      )}
      {lane === 'escalated' && (
        <div className="escalation-note" role="note">
          Super Admin review lane · An escalated item may be overruled to approved, or upheld with a permanent account ban.
        </div>
      )}

      <Toolbar>
        <select value={severity} onChange={onSeverityChange} aria-label="Filter by severity">
          <option value="All">All severity levels</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        {lane === 'queue' && (
          <select value={status} onChange={onStatusChange} aria-label="Filter by flag status">
            <option value="All">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        )}
        <label className="inline-label">
          <input
            type="checkbox"
            checked={sortByPredicted}
            onChange={(e) => setSortByPredicted(e.target.checked)}
            aria-label="Sort by predicted severity"
          />
          Sort by predicted severity
        </label>
        {lane === 'queue' && !list.loading && flags.length > 0 && (
          <label className="inline-label">
            <input
              type="checkbox"
              aria-label="Select all flags on this page"
              checked={allSelected}
              onChange={() => setSelected(allSelected ? [] : flags.map((f) => f.id))}
            />
            Select all
          </label>
        )}
        <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-[#646d65]">
          {list.loading ? 'Loading…' : `${list.meta?.total ?? 0} flagged items`}
        </span>
      </Toolbar>

      {error && (
        <div className="mt-4">
          <ErrorState message={error} hint="No state was changed by the failed request." />
        </div>
      )}

      {selected.length > 0 && lane === 'queue' && (
        <div className="bulkbar">
          <span className="font-mono text-[10px] uppercase tracking-wider">{selected.length} selected</span>
          {canDecide ? (
            <div className="flex gap-2">
              <Button variant="minor" disabled={acting} onClick={() => bulk('approve')}>
                Approve selected
              </Button>
              <Button variant="minor" disabled={acting} onClick={() => bulk('reject')}>
                Reject selected
              </Button>
              <Button variant="minor" disabled={acting} onClick={() => bulk('escalate')}>
                Escalate selected
              </Button>
            </div>
          ) : (
            <span className="text-xs text-[#636d66]">Moderation actions require Moderator or Super Admin</span>
          )}
        </div>
      )}
      {selected.length > 0 && lane === 'escalated' && canEscalate && (
        <div className="bulkbar">
          <span className="font-mono text-[10px] uppercase tracking-wider">{selected.length} selected</span>
          <div className="flex gap-2">
            <Button variant="minor" disabled={acting} onClick={() => escalate(selected[0], 'overrule')}>
              Overrule
            </Button>
            <Button variant="danger" disabled={acting} onClick={() => escalate(selected[0], 'uphold')}>
              Uphold and ban
            </Button>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-col gap-3">
        {list.loading ? (
          <Loading label="Loading queue…" />
        ) : list.error ? (
          <ErrorState message={list.error} />
        ) : flags.length === 0 ? (
          <EmptyState title="No flagged items match." hint="Try clearing the severity or status filter." />
        ) : (
          displayedFlags.map((f) => {
            const isOpen = expanded === f.id
            return (
              <article key={f.id} className="flag-card">
                <div className="flag-card-top">
                  {lane === 'queue' && (
                    <input
                      type="checkbox"
                      aria-label={`Select case ${caseCode(f.id)}`}
                      checked={selected.includes(f.id)}
                      onChange={() => toggle(f.id)}
                    />
                  )}
                  <span className="flag-icon" data-sev={f.severity} aria-hidden="true">
                    <TriangleWarnIcon />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flag-id-line">
                      <span className="case-code">{caseCode(f.id)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{f.contentType}</span>
                      <span aria-hidden="true">· reported by</span>
                      <button
                        className="reporter-link"
                        onClick={() => navigate(`/console/users?focus=${f.reportedBy}`)}
                        title="Open the reporter's account record"
                      >
                        {f.reporterEmail ?? f.reportedBy.slice(0, 8)}
                      </button>
                    </p>
                    <p className="flag-title">{f.reason || 'No reason recorded'}</p>
                    {f.ownerEmail && (
                      <p className="flag-snippet">
                        A {f.contentType.toLowerCase()} owned by <span className="mono">{f.ownerEmail}</span> — open
                        Details for the full report and decisions.
                      </p>
                    )}
                  </div>
                  <div className="flag-badges">
                    <Pill label="Severity" tone={SEVERITY_TONE[f.severity]}>
                      {f.severity}
                    </Pill>
                    <Pill tone={STATUS_TONE[f.flagStatus] ?? 'neutral'}>{f.flagStatus}</Pill>
                  </div>
                </div>
                <div className="flag-meta">
                  <span data-testid={`suggestion-${f.id}`}>
                    <SuggestionCell suggestion={suggestions[f.id]} loading={suggestionsLoading} />
                  </span>
                  <span className="mono text-[#646d65]">{ageLabel(f.createdAt)}</span>
                  <span className="ml-auto flex items-center gap-2">
                    {lane === 'queue' && canDecide && f.flagStatus === 'Pending' && (
                      <span className="decision-split" onClick={(e) => e.stopPropagation()}>
                        <button
                          className="decision-btn"
                          aria-label={`Decide case ${caseCode(f.id)}`}
                          aria-expanded={menuFor === f.id}
                          onClick={(e) => {
                            e.stopPropagation()
                            if (menuFor !== f.id) {
                              const sug = suggestions[f.id]
                              const suggested = sug && sug.available && ['approve', 'reject', 'escalate'].includes(sug.action)
                                ? (sug.action as 'approve' | 'reject' | 'escalate')
                                : 'approve'
                              setMenuChoice(suggested)
                            }
                            setMenuFor(menuFor === f.id ? null : f.id)
                          }}
                        >
                          Decide
                          <span className="caret" aria-hidden="true" />
                        </button>
                        {menuFor === f.id && (
                          <div className="decision-menu" onClick={(e) => e.stopPropagation()}>
                            {(['approve', 'reject', 'escalate'] as const).map((d) => {
                              const Icon = DECISION_ICON[d]
                              return (
                                <button
                                  key={d}
                                  role="menuitemradio"
                                  aria-checked={menuChoice === d}
                                  className={`decision-option${menuChoice === d ? ' selected' : ''}`}
                                  data-kind={d}
                                  disabled={d === 'escalate' && !canEscalate}
                                  onClick={() => setMenuChoice(d)}
                                >
                                  <span className="decision-radio" aria-hidden="true" />
                                  <span className="decision-option-icon" aria-hidden="true"><Icon /></span>
                                  <span className="decision-option-label">{DECISION_INFO[d].title}</span>
                                </button>
                              )
                            })}
                            <button
                              className="decision-change"
                              disabled={acting || (menuChoice === 'escalate' && !canEscalate)}
                              onClick={() => {
                                const choice = menuChoice
                                setMenuFor(null)
                                applyDecision(f.id, choice)
                              }}
                            >
                              Change
                            </button>
                          </div>
                        )}
                      </span>
                    )}
                    {lane === 'escalated' && canEscalate && (
                      <>
                        <Button variant="minor" disabled={acting} onClick={() => escalate(f.id, 'overrule')}>
                          Overrule
                        </Button>
                        <Button variant="danger" disabled={acting} onClick={() => escalate(f.id, 'uphold')}>
                          Uphold and ban
                        </Button>
                      </>
                    )}
                    <button className="details-toggle" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : f.id)}>
                      {isOpen ? 'Hide details' : 'Details'}
                    </button>
                    {((lane === 'queue' && (!canDecide || f.flagStatus !== 'Pending')) || (lane === 'escalated' && !canEscalate)) && (
                      <span className="mono text-[#666b66]">Read-only</span>
                    )}
                  </span>
                </div>
                {isOpen && (
                  <div className="flag-detail">
                    <div className="flag-detail-block">
                      <p className="kz-band-label"><span /> The report</p>
                      <dl className="detail-list">
                        <div><dt>Case</dt><dd className="mono">{caseCode(f.id)}</dd></div>
                        <div><dt>Report</dt><dd>{f.reason || 'No reason recorded'}</dd></div>
                        <div>
                          <dt>Target content</dt>
                          <dd>
                            {f.contentType}
                            {f.ownerEmail && (
                              <>
                                {' '}owned by{' '}
                                <button
                                  className="reporter-link"
                                  onClick={() => navigate(`/console/users?focus=${f.ownerId ?? ''}`)}
                                  title="Open the content owner's account record"
                                >
                                  {f.ownerEmail}
                                </button>
                              </>
                            )}
                            {f.contentCreatedAt ? ` · created ${formatDateTime(f.contentCreatedAt)}` : ''}
                          </dd>
                        </div>
                        <div>
                          <dt>Reported by</dt>
                          <dd>
                            <button
                              className="reporter-link"
                              onClick={() => navigate(`/console/users?focus=${f.reportedBy}`)}
                              title="Open the reporter's account record"
                            >
                              {f.reporterEmail ?? f.reportedBy.slice(0, 8)}
                            </button>
                          </dd>
                        </div>
                        <div><dt>Created</dt><dd>{formatDateTime(f.createdAt)}</dd></div>
                        <div><dt>Status</dt><dd><Pill tone={STATUS_TONE[f.flagStatus] ?? 'neutral'}>{f.flagStatus}</Pill></dd></div>
                      </dl>
                      <p className="mt-2 text-xs text-[#656d66]">
                        The queue shows a short case code; the full internal identifier stays in the audit trail.
                      </p>
                    </div>
                    <div className="flag-detail-block">
                      <p className="kz-band-label"><span /> Model suggestion</p>
                      <SuggestionCell suggestion={suggestions[f.id]} loading={suggestionsLoading} />
                      <p className="mt-2 text-xs text-[#656d66]">
                        Why this suggestion: the model compares the report text, its reason, the content type and the
                        reporter's history against the patterns it learned from simulated moderation data, then suggests
                        the action with the highest confidence. It recommends — the moderator decides. If the service is
                        unavailable the fail-safe text appears and every decision still works.
                      </p>
                    </div>
                    <div className="flag-detail-block">
                      <p className="kz-band-label"><span /> Decisions</p>
                      {lane === 'queue' && canDecide && f.flagStatus === 'Pending' ? (
                        <div className="mt-2 flex flex-col gap-2">
                          {(['approve', 'reject', 'escalate'] as const).map((d) => (
                            <div key={d} className="decision-row">
                              <div className="min-w-0">
                                <p className="decision-row-title">{DECISION_INFO[d].title}</p>
                                <p className="decision-row-detail">
                                  {DECISION_INFO[d].detail}
                                  {d === 'escalate' && !canEscalate ? ' Requires Super Admin authority.' : ''}
                                </p>
                              </div>
                              <Button variant="minor" disabled={acting || (d === 'escalate' && !canEscalate)} onClick={() => decide(f.id, d)}>
                                Choose
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : lane === 'escalated' && canEscalate ? (
                        <div className="mt-2 flex flex-col gap-2">
                          <div className="decision-row">
                            <div className="min-w-0">
                              <p className="decision-row-title">Overrule</p>
                              <p className="decision-row-detail">Closes the flag as approved — the content stays live. Recorded in the audit log.</p>
                            </div>
                            <Button variant="minor" disabled={acting} onClick={() => escalate(f.id, 'overrule')}>
                              Choose
                            </Button>
                          </div>
                          <div className="decision-row">
                            <div className="min-w-0">
                              <p className="decision-row-title">Uphold and ban</p>
                              <p className="decision-row-detail">Closes the flag as rejected and permanently bans the content owner. Destructive.</p>
                            </div>
                            <Button variant="danger" disabled={acting} onClick={() => escalate(f.id, 'uphold')}>
                              Choose
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-[#656d66]">Read-only: your tier can view this case but not decide it.</p>
                      )}
                    </div>
                  </div>
                )}
              </article>
            )
          })
        )}
      </div>
      {notice && <Notice message={notice} onDone={() => setNotice('')} />}
      {pending && (
        <ConfirmDialog
          title={pending.title}
          detail={pending.detail}
          target={pending.target}
          confirmLabel={pending.confirmLabel}
          destructive={pending.destructive}
          onConfirm={() => {
            const task = pending
            setPending(null)
            void run(() => task.run(), 'Decision failed')
          }}
          onCancel={() => setPending(null)}
        />
      )}
      <Pager page={page} size={20} total={meta?.total ?? 0} onPage={setPage} />
    </>
  )
}
