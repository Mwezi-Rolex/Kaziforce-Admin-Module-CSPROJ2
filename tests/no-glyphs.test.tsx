import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ConsoleLayout } from '../src/app/layouts/ConsoleLayout'
import { DashboardPage } from '../src/features/dashboard/DashboardPage'
import { SessionProvider } from '../src/app/SessionContext'

// Removing the decorative glyphs (D-104) must not leave stragglers behind.
// This renders the console shell around the dashboard — the densest screen for
// emoji and icons — and checks the rendered text for any of them. The status
// dot in a pill and the CSS kicker dot are pseudo-elements/kept tokens and are
// not part of this check.

const superAdmin = {
  id: 'op',
  email: 'superadmin.pamoja@gmail.com',
  fullName: 'Sam Super (Demo)',
  role: 'super_admin',
  permissions: ['users.view', 'users.suspend', 'users.ban', 'users.assign_role', 'users.unlock', 'audit.view', 'audit.export', 'moderation.decide', 'moderation.escalate', 'settings.manage'],
}

const analytics = {
  accounts: { total: 1, active: 1, suspended: 0, terminated: 0 },
  queue: { pending: 0, escalated: 0, highSeverityPending: 0, resolved: 0 },
  decisions7d: { approved: 0, rejected: 0, escalated: 0 },
  audit: { total: 1, last24h: 1, last7d: 1 },
  trend: Array.from({ length: 14 }, (_, i) => ({ day: `2026-11-${String(10 + i).padStart(2, '0')}`, events: 0 })),
}

function ok(body: unknown) {
  return new Response(JSON.stringify({ success: true, data: body, timestamp: '' }), { status: 200 })
}

function installFetchStub() {
  global.fetch = vi.fn(async (url: string | URL | Request) => {
    const path = String(url)
    if (path.endsWith('/api/v1/auth/me')) return ok(superAdmin)
    if (path.startsWith('/api/v1/analytics/dashboard')) return ok(analytics)
    if (path.startsWith('/api/v1/audit')) return ok([])
    return ok([])
  }) as unknown as typeof fetch
}

describe('console shell and dashboard carry no emoji or arrow glyphs (D-104)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders only text labels', async () => {
    installFetchStub()
    const { container } = render(
      <MemoryRouter initialEntries={['/console/dashboard']}>
        <SessionProvider>
          <Routes>
            <Route element={<ConsoleLayout />}>
              <Route path="/console/dashboard" element={<DashboardPage />} />
            </Route>
          </Routes>
        </SessionProvider>
      </MemoryRouter>,
    )

    // Wait for the shell (operator card) to render, not just the fallback.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument())

    const text = container.textContent ?? ''
    expect(text).not.toMatch(/[→←↗›‹]/)
    expect(text).not.toMatch(/[🔒🛡⚙🗓]/u)
    expect(text).not.toMatch(/[▦◎≡◫◉⎋×]/)

    // Brand rename (D-106): the shell shows the new name and the P mark, never the old one.
    expect(screen.getByText('PamojaView')).toBeInTheDocument()
    expect(document.querySelector('.kz-rail-logo')?.textContent).toBe('P')
    expect(text).not.toMatch(/Kaziforce/)

    // The controls the glyphs used to stand for still exist as words.
    expect(screen.getByRole('link', { name: 'Dashboard Analytics' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'System Settings' })).toBeInTheDocument()
  })
})
