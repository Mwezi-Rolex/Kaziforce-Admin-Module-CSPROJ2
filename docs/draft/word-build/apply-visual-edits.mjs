// One-off edit of the Word content modules after the D-112 visual upgrade.
// Each replacement must match exactly once (or the listed count); otherwise the
// script stops without writing anything.
import fs from 'fs'

const files = ['content-front.mjs', 'content-ch3-4.mjs', 'content-ch5.mjs']
const src = Object.fromEntries(files.map((f) => [f, fs.readFileSync(f, 'utf8')]))
const log = []

function sub(file, from, to, expect = 1) {
  const re = from instanceof RegExp ? from : new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')
  const hits = (src[file].match(re) || []).length
  if (hits !== expect) throw new Error(`${file}: expected ${expect} match(es), found ${hits} for ${String(from).slice(0, 70)}`)
  src[file] = src[file].replace(re, () => to)
  log.push(`${file}: ${hits} x ${String(from).slice(0, 50)}`)
}

// --- Wireframe captions (list of figures + body must stay identical) ---------
const caps = [
  ['Figure 4.6: Login Page Wireframe', 'Figure 4.6: Login Page Wireframe, Showing the Form Beside a Photograph with an Overlay Card'],
  ['Figure 4.7: Dashboard Overview Wireframe, Showing Summary Metric Cards and a Recent Activity Feed', 'Figure 4.7: Dashboard Wireframe, Showing the Greeting Hero, Photo Shortcut Cards, Summary Metric Cards and a Recent Activity Feed'],
  ['Figure 4.8: User Management Wireframe, Showing a Searchable Account Table with a Role Assignment and Suspension Panel', 'Figure 4.8: User Management Wireframe, Showing a Page Head, a Searchable Account Table and an Account Record Panel'],
  ['Figure 4.9: Moderation Queue Wireframe, Showing a Filterable Table with Approve, Reject, and Escalate Actions and a Bulk Action Toolbar', 'Figure 4.9: Moderation Queue Wireframe, Showing a Page Head, a Filterable Table with Approve, Reject, and Escalate Actions and a Bulk Action Toolbar'],
  ['Figure 4.10: Audit Log Explorer Wireframe, Showing Date-range Filters, a Paginated Read-only Table, and a CSV Export Control', 'Figure 4.10: Audit Log Explorer Wireframe, Showing a Page Head, Date-range Filters, a Paginated Read-only Table, and a CSV Export Control'],
  ['Figure 5.8: Public Landing Page', 'Figure 5.8: Public Landing Page (Upper Part)'],
]
for (const [a, b] of caps) {
  sub('content-front.mjs', `"${a}"`, `"${b}"`)
  const target = a.startsWith('Figure 5.8') ? 'content-ch5.mjs' : 'content-ch3-4.mjs'
  sub(target, `caption: "${a}"`, `caption: "${b}"`)
}
// The landing figure uses a cropped copy so it stays legible at page width.
sub('content-ch5.mjs', 'file: "screens/01-landing.png"', 'file: "screens/01-landing-top.png"')

// --- 4.2.6 wireframe paragraph ----------------------------------------------
sub(
  'content-ch3-4.mjs',
  /They were redrawn from the implemented layouts so they match the delivered interface \(D-102\)\./,
  'They were redrawn on 24 November 2026 from the implemented layouts, after the visual upgrade (D-112), so they match the delivered interface; photographs appear as grey blocks under a scrim, and the text that sits over a photograph is shown in place.',
)
sub(
  'content-ch3-4.mjs',
  /Each wireframe shows the persistent left-hand navigation rail, and destructive actions/,
  "Each wireframe shows the persistent left-hand navigation rail, every console screen opens with a page head that carries its title and one sentence of purpose, and destructive actions",
)

// --- 5.2.3 deployment paragraph ---------------------------------------------
sub(
  'content-ch5.mjs',
  / Planning had named the East US region;/,
  ' The current build, with the visual upgrade, is packaged for redeployment under the PamojaView address by a runbook (docs/REDEPLOY_PAMOJAVIEW.md). That redeployment and a smoke test of it are not yet recorded, so the 13-pass result describes the 21 November build. Planning had named the East US region;',
)

// --- 5.4.8 public interface paragraph ----------------------------------------
sub(
  'content-ch5.mjs',
  /A minimal public site wraps the console:[\s\S]*?Figures 5\.8 to 5\.10 show the landing page, the dashboard as a Viewer, and the not-found page\./,
  "A public site wraps the console: a landing page, a sign-in page and a not-found page. The landing page opens with a full-bleed photograph and the headline over a dark scrim, with three overlay cards that restate facts of the build: three operator tiers, five console screens, and no decisions made by the model. Below it, a numbered sequence (report, review, record) sits beside a photograph; five cards describe the console screens; three portrait cards list what each operator tier can do; and four questions answer what a reviewer asks most often: whether the model decides, whether the audit log can change, what a Viewer can do, and how access is controlled. The sign-in page pairs the form with a photograph and an overlay card. Text over a photograph sits on a gradient scrim or a translucent card; the contrast of those overlays was not measured with a tool. Inside the console, every screen opens with a page head: a photograph that fades into the brand colour, the screen's title and one sentence on its purpose. The dashboard puts the greeting and the live queue summary on its hero photograph. The photographs come from Pexels under the Pexels licence and are credited in the repository. The product name replaced the export's placeholder brand, and the export's role-switching control was removed: the session determines the operator's role, which must not be self-selectable. A persistent rail lists the screens the session may open, with System Settings visible only to a Super Admin. Figures 5.8 to 5.10 show the upper part of the landing page, the dashboard as a Viewer, and the not-found page.",
)

// --- 5.6 capture sentence ------------------------------------------------------
sub(
  'content-ch5.mjs',
  /The ten interface figures in this chapter were captured[\s\S]*?not a browser test\./,
  'The ten interface figures in this chapter were captured on 24 November 2026 with headless Google Chrome 158 driven by a script at a 1440-pixel-wide viewport, from the local development stack after the visual upgrade (D-112), not from the deployed site; that run was a capture, not a browser test.',
)

for (const f of files) fs.writeFileSync(f, src[f])
console.log(log.join('\n'))
console.log('EDITS-OK')
