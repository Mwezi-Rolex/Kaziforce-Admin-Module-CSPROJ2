// Builds low-fidelity wireframes of the CURRENT console screens (Figures 4.6-4.10)
// and renders them to PNG with headless Chrome.
//   $env:CAPTURE_DEPS="$env:TEMP\ch5-capture"; node docs/draft/evidence/build-wireframes.mjs
// Layouts follow the built screens (docs/draft/screenshots). They are drawn
// from the implemented layout, not exported from Figma.
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const require = createRequire(join(process.env.CAPTURE_DEPS, 'x.js'))
const puppeteer = (await import(pathToFileURL(require.resolve('puppeteer-core')).href)).default
const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'wireframes')
mkdirSync(outDir, { recursive: true })

const css = `
*{box-sizing:border-box;margin:0}
body{font:13px Arial,sans-serif;color:#333;background:#fff;width:1100px}
.frame{display:flex;height:700px;border:2px solid #555}
.side{width:200px;background:#e4e4e4;border-right:2px solid #555;padding:14px;display:flex;flex-direction:column;gap:8px}
.main{flex:1;display:flex;flex-direction:column;background:#fafafa}
.top{height:44px;border-bottom:1.5px solid #888;display:flex;align-items:center;justify-content:space-between;padding:0 16px;color:#666}
.body{padding:18px 22px;display:flex;flex-direction:column;gap:12px;flex:1;overflow:hidden}
.box{border:1.5px solid #777;background:#fff;padding:10px;border-radius:3px}
.fill{background:#d6d6d6}
.row{display:flex;gap:12px}
.grow{flex:1}
.nav{padding:7px 9px;border:1px solid #aaa;border-radius:3px;background:#f3f3f3}
.nav.on{background:#555;color:#fff;border-color:#555}
h1{font-size:24px;font-weight:600}
.cap{font-size:10px;letter-spacing:.1em;color:#777;text-transform:uppercase}
.pill{display:inline-block;border:1.5px solid #777;border-radius:12px;padding:2px 10px;font-size:11px;background:#fff}
.btn{display:inline-block;border:1.5px solid #555;border-radius:14px;padding:4px 12px;font-size:12px;background:#fff}
.btn.dark{background:#555;color:#fff}
table{border-collapse:collapse;width:100%}
td,th{border-bottom:1px solid #bbb;padding:7px 6px;text-align:left;font-size:12px}
th{background:#e9e9e9;font-size:10px;letter-spacing:.08em;text-transform:uppercase}
.bar{display:inline-block;width:14px;background:#999;margin-right:6px;vertical-align:bottom}
.note{position:absolute;right:10px;bottom:6px;font-size:10px;color:#999}
`
const side = (on) => `<div class="side"><div><b style="font-size:18px">PamojaView</b><div class="cap">Governance console</div></div><hr>
${['Dashboard Analytics', 'User Control Centre', 'Moderation Queue', 'Audit Explorer'].map((n) => `<div class="nav ${n === on ? 'on' : ''}">${n}</div>`).join('')}
<div style="flex:1"></div>
<div class="box">Operator name<br><span class="cap">Role</span></div><div class="btn" style="text-align:center">Sign out</div></div>`
const shell = (on, crumb, inner) => `<div class="frame">${side(on)}<div class="main"><div class="top"><span>Workspace / ${crumb}</span><span class="pill">Role pill</span></div><div class="body">${inner}</div></div></div>`
const head = (cap, title) => `<div><div class="cap">${cap}</div><h1>${title}</h1></div>`
// Page head used on every console screen: title and one-line purpose on the left,
// photograph fading in from the right behind a scrim, optional aside on the far right.
const banner = (cap, title, sub, aside = '') => `<div class="box fill" style="display:flex;justify-content:space-between;align-items:flex-end;height:104px;padding:14px 18px">
  <div><div class="cap">${cap}</div><h1 style="font-size:22px">${title}</h1><div style="font-size:11px;color:#555;margin-top:4px">${sub}</div></div>
  <div style="display:flex;gap:10px;align-items:flex-end">${aside}<div class="box" style="width:210px;height:74px;background:#bdbdbd;text-align:center;padding-top:28px;color:#555;font-size:11px">Photograph under scrim</div></div></div>`
const rows = (n, cells) => Array.from({ length: n }, () => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')

const screens = {
  'wf-4-6-login': `<div class="frame" style="background:#fafafa"><div style="flex:1;display:flex;align-items:center;justify-content:center"><div style="width:380px;display:flex;flex-direction:column;gap:12px">
    <b style="font-size:20px">PamojaView</b><div class="cap">Operator access</div><h1 style="font-size:30px">Operator sign in</h1>
    <div style="font-size:12px;color:#555">Use the operator account you were issued. Your tier decides what each screen lets you do.</div>
    <div>Email<div class="box" style="height:34px"></div></div><div>Password<div class="box" style="height:34px"></div></div>
    <div class="box fill" style="color:#555">Error panel (only after a failed sign-in): "Invalid credentials"</div>
    <div class="btn dark" style="text-align:center;padding:9px">Authenticate</div><div class="cap">No role selector: the role comes from the signed token</div></div></div>
    <div style="flex:1;background:#bdbdbd;border-left:2px solid #555;position:relative"><div style="padding:300px 0 0;text-align:center;color:#555">Photograph under scrim</div>
    <div class="box" style="position:absolute;left:24px;right:24px;bottom:24px;font-size:12px"><b>Every action is recorded</b><br>Sign-ins, decisions and configuration changes are written to an append-only audit log.</div></div></div>`,
  'wf-4-7-dashboard': shell('Dashboard Analytics', 'Dashboard Analytics', `
    <div class="box fill" style="height:118px;padding:14px 18px;display:flex;justify-content:space-between"><div><div class="cap">Date</div><h1 style="font-size:24px">Welcome back, name.</h1><div style="font-size:11px;color:#555;margin:4px 0 8px">n flagged items are waiting for review and n are escalated.</div><span class="btn dark">Explore the audit trail</span></div><div class="box" style="width:300px;background:#bdbdbd;text-align:center;padding-top:44px;color:#555;font-size:11px">Photograph under scrim</div></div>
    <div class="row"><div class="box grow fill" style="height:54px">Photo card: People and permissions</div><div class="box grow fill">Photo card: Moderation</div><div class="box grow fill">Photo card: Audit trail</div></div>
    <div class="row grow"><div class="box" style="flex:1.4"><div class="cap">Dashboard analytics · live data</div>
      <div class="row" style="margin:8px 0">${['Accounts', 'Moderation queue', 'Decisions 7 d', 'Audit trail'].map((l) => `<div class="box grow">${l}<br><b style="font-size:20px">00</b></div>`).join('')}</div>
      <div class="box" style="height:70px">${[8, 8, 8, 8, 8, 8, 8, 8, 8, 28, 8, 60, 44, 12].map((h) => `<span class="bar" style="height:${h}px"></span>`).join('')}<div class="cap">14-day audit-event trend</div></div></div>
      <div class="box grow"><div class="cap">Recent audit activity · View all</div>${'<div style="border-bottom:1px solid #ccc;padding:8px 0">Event name · actor · time</div>'.repeat(4)}</div></div>`),
  'wf-4-8-users': shell('User Control Centre', 'User Control Centre', `
    ${banner('User management', 'Account control', 'Search accounts, open a record, change its state within your tier.')}
    <div class="box row" style="align-items:center"><div class="box grow" style="padding:6px">Search by ID, email or name</div><div class="box" style="padding:6px">All states ▾</div><div class="box" style="padding:6px">All roles ▾</div><span class="cap">n matched</span></div>
    <div class="box" style="padding:0"><table><tr><th>View</th><th>Account</th><th>ID</th><th>Role</th><th>Status</th><th>Created</th><th>Actions</th></tr>
      ${rows(4, ['<span class="btn">View</span>', 'email', 'id…', 'role', '<span class="pill">Active</span>', 'date', '<span class="btn">Suspend</span>'])}</table></div>
    <div class="box"><div class="cap">Account record</div><div class="row" style="margin:8px 0"><div class="box grow">Account details: ID, role, status, created</div><div class="box grow">Relationship history: flags reported, content owned</div></div>
      <div class="row"><div class="btn" style="flex:1;text-align:center">Suspend account</div><div class="btn" style="flex:1;text-align:center">Permanently ban</div></div><div class="cap" style="margin-top:6px">Permanently ban: Super Admin only · Close closes the record</div></div>`),
  'wf-4-9-queue': shell('Moderation Queue', 'Moderation Queue', `
    ${banner('Content moderation', 'Review queue', 'Flagged content ranked by severity. An operator makes every decision.', '<span class="pill">Rule-based priority queue</span>')}
    <div class="row"><span class="pill">Moderation queue</span><span class="pill">Escalation review (Super Admin)</span></div>
    <div class="box row" style="align-items:center"><div class="box" style="padding:6px">Severity ▾</div><div class="box" style="padding:6px">All statuses ▾</div><span>☐</span><span class="cap">Sort by predicted severity</span><span class="cap grow" style="text-align:right">n flagged items</span></div>
    <div class="box fill row" style="align-items:center"><span class="grow">n selected</span><span class="btn">Approve selected</span><span class="btn">Reject selected</span><span class="btn">Escalate selected</span></div>
    <div class="box" style="padding:0"><table><tr><th>☐</th><th>Target item</th><th>Reporter</th><th>Severity</th><th>Model suggestion</th><th>Status</th><th>Actions</th></tr>
      ${rows(4, ['☐', 'content + reason', 'email', '<span class="pill">Severity</span>', '<span class="cap">Suggestion only</span><br>label · action · %', '<span class="pill">Pending</span>', '<span class="btn">Approve</span> <span class="btn">Reject</span> <span class="btn">Escalate</span>'])}</table></div>
    <div class="cap">Every decision opens a confirmation dialog and is written to the audit log</div>`),
  'wf-4-10-audit': shell('Audit Explorer', 'Audit Explorer', `
    ${banner('Immutable record', 'Audit log explorer', 'Every action in the order it happened. Read and export, never edit.', '<span class="btn dark">Export CSV</span>')}
    <div class="box row" style="align-items:center"><div class="box" style="padding:6px">From date</div><div class="box" style="padding:6px">To date</div><div class="box" style="padding:6px">Action type ▾</div><span class="grow"></span><span class="btn dark">Export CSV (Moderator and Super Admin only)</span></div>
    <div class="box" style="padding:0"><table><tr><th>Event ID</th><th>Operator / actor</th><th>Action type</th><th>Target entity</th><th>Created at</th></tr>
      ${rows(7, ['id…', 'email', 'action type <span class="pill">Outcome</span>', 'entity · id…', 'date'])}</table></div>
    <div class="row" style="justify-content:space-between"><span class="cap">Read-only, insert-only record: no edit or delete controls</span><span class="row"><span class="btn">Previous</span><span class="btn">Next</span></span></div>`),
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1100, height: 704 })
for (const [name, html] of Object.entries(screens)) {
  await page.setContent(`<style>${css}</style>${html}`)
  await page.screenshot({ path: join(outDir, `${name}.png`), clip: { x: 0, y: 0, width: 1100, height: 704 } })
  writeFileSync(join(outDir, `${name}.html`), `<style>${css}</style>${html}`)
  console.log('wireframe', name)
}
await browser.close()
console.log('WIREFRAMES-DONE')
