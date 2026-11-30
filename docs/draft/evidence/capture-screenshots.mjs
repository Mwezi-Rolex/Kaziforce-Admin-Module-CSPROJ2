// Captures the Chapter 5 screenshots from the running local stack.
// Usage (stack running via `npm run dev:all`):
//   $env:CAPTURE_DEPS="$env:TEMP\ch5-capture"; node docs/draft/evidence/capture-screenshots.mjs
// puppeteer-core is installed outside the repo (CAPTURE_DEPS), so the project
// gains no dependency. Demo credentials are the local seed accounts listed in
// docs/BROWSER_CHECKLIST.md. No decision, sanction or setting is submitted.
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const require = createRequire(join(process.env.CAPTURE_DEPS, 'x.js'))
// puppeteer-core is ESM-only in current releases, so resolve the path and import it.
const puppeteer = (await import(pathToFileURL(require.resolve('puppeteer-core')).href)).default
const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'screenshots')
mkdirSync(outDir, { recursive: true })
const BASE = process.env.BASE_URL || 'http://localhost:8443'
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

// Local demo sign-ins by default (docs/BROWSER_CHECKLIST.md). To capture a
// deployed site, set BASE_URL and CAPTURE_VIEWER_PASSWORD, CAPTURE_MODERATOR_PASSWORD
// and CAPTURE_SUPERADMIN_PASSWORD in the shell for that run only; nothing is
// written to disk. Production passwords live in the VM's root-only file.
const env = process.env
const ACCOUNTS = {
  viewer: [env.CAPTURE_VIEWER_EMAIL || 'viewer.pamoja@gmail.com', env.CAPTURE_VIEWER_PASSWORD || 'ViewerDemo!2026'],
  moderator: [env.CAPTURE_MODERATOR_EMAIL || 'moderator.pamoja@gmail.com', env.CAPTURE_MODERATOR_PASSWORD || 'ModeratorDemo!2026'],
  superadmin: [env.CAPTURE_SUPERADMIN_EMAIL || 'superadmin.pamoja@gmail.com', env.CAPTURE_SUPERADMIN_PASSWORD || 'SuperDemo!2026'],
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] })
const version = await browser.version()
const register = []

async function newPage() {
  const ctx = await browser.createBrowserContext()
  const page = await ctx.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  return page
}
async function clickText(page, selector, re) {
  const ok = await page.evaluate(
    (sel, src) => {
      const rx = new RegExp(src, 'i')
      const el = [...document.querySelectorAll(sel)].find((e) => rx.test(e.textContent || ''))
      if (el) el.click()
      return !!el
    },
    selector,
    re.source,
  )
  if (!ok) throw new Error(`No ${selector} matching ${re}`)
}
async function login(page, who) {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle0' })
  await page.type('#login-email', ACCOUNTS[who][0])
  await page.type('#login-password', ACCOUNTS[who][1])
  await Promise.all([page.waitForFunction(() => location.pathname.startsWith('/console')), page.click('button[type=submit]')])
  await sleep(1500)
}
async function nav(page, label) {
  await clickText(page, 'a', new RegExp(label))
  await sleep(1800)
}
async function shot(file, route, role, note, page) {
  const buf = await page.screenshot({ fullPage: true, type: 'png' })
  writeFileSync(join(outDir, file), buf)
  const { width, height } = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    height: document.documentElement.scrollHeight,
  }))
  register.push({
    file,
    route,
    role,
    captured: new Date().toISOString(),
    tool: `puppeteer-core page.screenshot({fullPage:true,type:'png'}) on headless ${version}`,
    width,
    height,
    sha256: createHash('sha256').update(buf).digest('hex'),
    note,
  })
  console.log('captured', file)
}

// Public
let p = await newPage()
await p.goto(`${BASE}/`, { waitUntil: 'networkidle0' })
await shot('01-landing.png', '/', 'Public', 'Public landing page.', p)
await p.goto(`${BASE}/login`, { waitUntil: 'networkidle0' })
await shot('02-login.png', '/login', 'Public', 'Empty sign-in form; no credentials entered.', p)
await p.goto(`${BASE}/documentation-not-a-page`, { waitUntil: 'networkidle0' })
await shot('10-not-found.png', '/documentation-not-a-page', 'Public', 'Unknown route rendered by the SPA not-found page.', p)

// Viewer
p = await newPage()
await login(p, 'viewer')
await p.goto(`${BASE}/console/dashboard`, { waitUntil: 'networkidle0' })
// Wait for the analytics to replace their skeletons, otherwise the figure shows
// an empty dashboard (D-142).
await p.waitForFunction(() => !document.querySelector('.kz-skeleton'), { timeout: 15000 })
await sleep(600)
await shot('03-dashboard-viewer.png', '/console/dashboard', 'Viewer', 'Viewer dashboard with live analytics cards and 14-day trend (D-098).', p)
await nav(p, 'Audit Explorer')
await shot('07-audit-viewer-no-export.png', '/console/audit', 'Viewer', 'Audit Explorer as Viewer; export control must be absent from the DOM.', p)

// Moderator
p = await newPage()
await login(p, 'moderator')
await nav(p, 'User Control Centre')
await clickText(p, 'button', /^\s*view\s*$/)
await sleep(1200)
await shot('04-users-moderator.png', '/console/users', 'Moderator', 'View clicked for the first listed account; record panel open. No sanction submitted.', p)
await nav(p, 'Moderation Queue')
// The first prediction after the model service starts is slow and can exceed the
// client timeout, which correctly shows "Suggestion unavailable". Reload once so
// the figure shows the warm state the report describes.
await p.reload({ waitUntil: 'networkidle0' })
await sleep(2500)
// Checkbox order: toolbar select-all, table-header select-all, then one per row.
// Tick the first two row boxes only, so the bulk bar reads "2 selected".
const boxes = await p.$$('input[type=checkbox]')
for (const b of boxes.slice(2, 4)) await b.click()
await sleep(800)
await shot('05-queue-moderator.png', '/console/queue', 'Moderator', 'First two row checkboxes ticked so the bulk bar shows. No decision submitted. The Actions column fits inside the table at 1440 px (break-ui fix, D-109).', p)
await nav(p, 'Audit Explorer')
await shot('06-audit-moderator.png', '/console/audit', 'Moderator', 'Audit Explorer as Moderator with export control.', p)

// Super Admin
p = await newPage()
await login(p, 'superadmin')
await nav(p, 'System Settings')
await shot('08-settings-superadmin.png', '/console/settings', 'Super Admin', 'System Settings; no value changed.', p)
await nav(p, 'Moderation Queue')
await clickText(p, 'button', /escalat/)
await sleep(1500)
await shot('09-escalation-superadmin.png', '/console/queue (Escalation review lane)', 'Super Admin', 'Escalation lane open with the three seeded escalated flags; Overrule and Uphold-and-ban are visible. Nothing submitted.', p)

await browser.close()
register.sort((a, b) => a.file.localeCompare(b.file))
writeFileSync(join(here, 'o-screenshot-register.json'), JSON.stringify(register, null, 2) + '\n')
console.log('register written:', register.length, 'entries;', version)
