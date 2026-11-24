import fs from 'fs'
const f = 'content-front.mjs'
let t = fs.readFileSync(f, 'utf8')
const pairs = [
  ['Figure 5.5: Audit Explorer with Filters and Export (Moderator)', 'Figure 5.5: Audit Explorer with Filters, Outcome Indicators and Export (Moderator)'],
  ['Figure 5.6: Audit Explorer as a Viewer, with No Export Control', 'Figure 5.6: Audit Explorer as a Viewer; the Export Control is Absent'],
  ['"Figure A1: Visual Gantt Chart Representation of the Full Project Schedule"', '"Figure A1: Visual Gantt Chart Representation of the Full Project Schedule (April \\u2013 December 2026)"'],
  ['"Table A1: Project Timeline and Task Durations, Semester 1"', '"Table A1: Project Timeline and Task Durations, Semester 1 (April \\u2013 June 2026)"'],
  ['"Table A2: Project Timeline and Task Durations, Semester 2"', '"Table A2: Project Timeline and Task Durations, Semester 2 (July \\u2013 December 2026)"'],
]
for (const [a, b] of pairs) {
  const n = t.split(a).length - 1
  if (n !== 1) throw new Error(`expected 1 match for ${a.slice(0, 50)}, found ${n}`)
  t = t.replace(a, () => b)
}
fs.writeFileSync(f, t)
console.log('LIST-FIX-OK')
