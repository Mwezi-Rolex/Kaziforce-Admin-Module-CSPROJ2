import { Link } from 'react-router-dom'
import { BRAND } from '../../app/brand'

// Public landing (CON-WEB-001). Visual layer: D-112 (docs/VISUAL_DIRECTION.md).
// Every figure and sentence restates a fact already in the build: the three
// tiers, the five screens, the INSERT/SELECT-only audit grant, and the rule
// that the model only suggests. No invented metrics. Photography: Pexels,
// credited in public/images/CREDITS.md and in the footer line below.

const FACTS = [
  { num: '3', label: 'operator tiers: Viewer, Moderator and Super Admin, checked on every request' },
  { num: '5', label: 'console screens: dashboard, users, queue, audit explorer and settings' },
  { num: '0', label: 'decisions made by the model. It suggests; an operator decides' },
]

const STEPS = [
  {
    title: 'The marketplace reports',
    desc: 'Flagged listings, reviews and portfolios arrive in the queue with their context, category and history.',
  },
  {
    title: 'An operator reviews',
    desc: 'Flags are ranked by severity. Model suggestions are labelled “Suggestion only” and never decide.',
  },
  {
    title: 'The record remains',
    desc: 'Every approval, rejection, escalation and sanction is written to an append-only audit log.',
  },
]

const TIERS = [
  {
    img: '/images/operator-portrait-2.jpg',
    tier: 'Viewer',
    prose: 'Reads the dashboard, the user control centre, the moderation queue and the audit log — but cannot decide, sanction, export or change settings.',
  },
  {
    img: '/images/operator-portrait-1.jpg',
    tier: 'Moderator',
    prose: 'Approves, rejects or escalates flagged content, suspends platform accounts and exports the audit log as CSV.',
  },
  {
    img: '/images/operator-portrait-3.jpg',
    tier: 'Super Admin',
    prose: 'Rules on escalated flags — including permanent bans — assigns roles, unlocks logins and manages system settings.',
  },
]

const FAQ = [
  {
    q: 'Does the model decide anything?',
    a: 'No. The model service only suggests a label and an action, shown as “Suggestion only”. An operator makes every decision. If the service is down, the console shows “Suggestion unavailable” and keeps working.',
  },
  {
    q: 'Can the audit log be changed?',
    a: 'Not through the application. Its database role holds SELECT and INSERT on the audit log and nothing else, so entries cannot be edited or deleted.',
  },
  {
    q: 'What can a Viewer do?',
    a: 'A Viewer reads the dashboard, users, queue and audit explorer. The server refuses decisions, sanctions and the CSV export with a 403, and the interface hides those controls.',
  },
  {
    q: 'How is access controlled?',
    a: 'Operators sign in with an email and password. The role travels in a signed token and is checked on every protected request. Repeated failed sign-ins lock the account until a Super Admin unlocks it.',
  },
]

export function LandingPage() {
  return (
    <div className="pv-landing">
      {/* ---- Hero: full-bleed photograph, headline over a scrim ----------- */}
      <section className="pv-hero" aria-labelledby="hero-title">
        <img
          src="/images/workforce-studio.png"
          alt="Digital professionals collaborating in a sunlit studio"
          width={1264}
          height={848}
          fetchPriority="high"
        />
        <div className="pv-hero-inner">
          <div className="pv-enter">
            <h1 id="hero-title">Admin and moderation for the digital workforce marketplace</h1>
            <p className="pv-hero-sub">
              Operators review flagged content, manage accounts and answer for every decision. The audit log accepts
              inserts only, so the history stays as it happened.
            </p>
            <div className="pv-hero-actions">
              <Link to="/login" className="kz-cta lime">
                Operator sign in
              </Link>
              <a href="#how-it-works" className="kz-cta light-ghost">
                See how it works
              </a>
            </div>
          </div>
          <dl className="pv-facts pv-enter">
            {FACTS.map((f) => (
              <div key={f.num} className="pv-glass">
                <dt className="pv-fact-num">{f.num}</dt>
                <dd className="pv-fact-label">{f.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---- How it works: photograph beside a numbered sequence ---------- */}
      <section className="pv-section dark" id="how-it-works" aria-labelledby="how-title">
        <div className="pv-wrap">
          <div className="pv-sechead">
            <h2 id="how-title">How <span translate="no">{BRAND}</span> works</h2>
            <p>From a marketplace report to a permanent record, with a person making the decision at every step.</p>
          </div>
          <div className="pv-how">
            <div className="pv-how-photo pv-img-outline">
              <img
                src="/images/workforce-review.jpg"
                alt="Two colleagues reviewing material together at a desk"
                width={1920}
                height={1280}
                loading="lazy"
                decoding="async"
              />
              <div className="pv-glass">
                Escalated flags go to a Super Admin, who can overrule the decision or uphold it with a permanent ban.
              </div>
            </div>
            <ol className="pv-steps">
              {STEPS.map((s, i) => (
                <li key={s.title} className="pv-step">
                  <span className="pv-step-no" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ---- Console areas: five photographic cards ----------------------- */}
      <section className="pv-section" id="areas" aria-labelledby="areas-title">
        <div className="pv-wrap">
          <div className="pv-sechead">
            <h2 id="areas-title">Five screens, one console</h2>
            <p>Each screen does one job. What an operator can do on it depends on the tier they signed in with.</p>
          </div>
          <div className="pv-areas">
            <article className="pv-area s3 photo">
              <img src="/images/workforce-collab.jpg" alt="" width={1920} height={1280} loading="lazy" decoding="async" />
              <h3>Dashboard Analytics</h3>
              <p>Live counts of accounts, queue, decisions and audit events, with a 14-day trend.</p>
            </article>
            <article className="pv-area s3 photo">
              <img src="/images/workforce-hands.jpg" alt="" width={1920} height={1280} loading="lazy" decoding="async" />
              <h3>User Control Centre</h3>
              <p>Search accounts and open a record. Moderators suspend; Super Admins ban and assign roles.</p>
            </article>
            <article className="pv-area s2 photo">
              <img src="/images/moderation-queue.jpg" alt="" width={1920} height={1280} loading="lazy" decoding="async" />
              <h3>Moderation Queue</h3>
              <p>Severity-ranked flags, a bulk bar and a Super Admin escalation lane. Every decision asks for confirmation.</p>
            </article>
            <article className="pv-area s2 photo">
              <img src="/images/workforce-trust.jpg" alt="" width={1920} height={1280} loading="lazy" decoding="async" />
              <h3>Audit Explorer</h3>
              <p>Filter the record by date, actor and action. Moderators and Super Admins export it as CSV.</p>
            </article>
            <article className="pv-area s2 photo">
              <img src="/images/system-settings.jpg" alt="" width={1920} height={1280} loading="lazy" decoding="async" />
              <h3>System Settings</h3>
              <p>Configuration keys and feature toggles. Every change is written to the audit log.</p>
            </article>
          </div>
        </div>
      </section>

      {/* ---- Operator tiers: portraits with the permissions over them ----- */}
      <section className="pv-section tint" id="tiers" aria-labelledby="tiers-title">
        <div className="pv-wrap">
          <div className="pv-sechead">
            <h2 id="tiers-title">Three operator tiers</h2>
            <p>Access widens with each tier. The server checks it on every request, not just in the interface.</p>
          </div>
          <div className="pv-tiers">
            {TIERS.map((t) => (
              <article key={t.tier} className="pv-tier">
                <img
                  src={t.img}
                  alt={`Illustrative portrait for the ${t.tier} operator tier`}
                  width={1920}
                  height={2880}
                  loading="lazy"
                  decoding="async"
                />
                <h3>{t.tier}</h3>
                <div className="pv-glass pv-tier-panel">
                  <p>{t.prose}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---- Questions ---------------------------------------------------- */}
      <section className="pv-section" id="faq" aria-labelledby="faq-title">
        <div className="pv-wrap pv-faq-grid">
          <div>
            <h2 id="faq-title">Questions operators ask</h2>
            <p className="lead">The rules the console enforces, in plain words.</p>
          </div>
          <div className="pv-faq">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---- Closing band ------------------------------------------------- */}
      <section className="pv-close" aria-labelledby="close-title">
        <div className="pv-close-inner">
          <div>
            <h2 id="close-title">Sign in with a simulated operator</h2>
            <p className="lead">
              Simulated operator accounts are provisioned by the server. Your tier decides what each screen lets you
              do.
            </p>
          </div>
          <Link to="/login" className="kz-cta lime">
            Operator sign in
          </Link>
        </div>
        <span className="pv-wordmark" aria-hidden="true" translate="no">
          {BRAND}
        </span>
        <p className="pv-credits">Photographs from Pexels under the Pexels licence, and the project's own studio artwork.</p>
      </section>
    </div>
  )
}
