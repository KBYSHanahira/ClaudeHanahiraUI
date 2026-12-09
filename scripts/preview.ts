// Renders docs/preview.svg / preview.png: the Detail band drawn by the plugin's own SVG
// builders (hud.ts, agents.ts) with sample numbers. Run: bun scripts/preview.ts
// The PNG (what the READMEs show) is drawn from the SVG by a headless Chromium: PREVIEW_CHROME,
// else Playwright's, else one on the PATH. docs/preview.png.sha256 names the SVG it was drawn
// from, so scripts/repo.spec.ts fails while the PNG shows an older band.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AGENT_CHIP, agentChipParts, prettyModel } from '../hooks/agents'
import { HUE, fmtClock, fmtElapsed } from '../hooks/chat'
import { CTRL, DETAIL, SANS, detailColSvg, esc, skillPillSvg, statusPillSvg } from '../hooks/hud'
import { SKILLS_FROM, SKILLS_VERSION, VERSION } from '../hooks/version'
import type { Agent } from '../types'

const font = `font-family="${SANS}"`
const nest = (art: string | { svg: string }, x: number, y: number) =>
  `<g transform="translate(${x} ${y})">${typeof art === 'string' ? art : art.svg}</g>`

const now = 1_000_000
const agents: Agent[] = [
  { id: 'a1', name: 'code-reviewer', type: 'general-purpose', model: 'claude-sonnet-5-5', effort: 'high', tps: 64, background: true, status: 'running', startedAt: now - 84_000, endedAt: null, tools: 12, input: 1200, output: 5400, cacheRead: 310000, cacheWrite: 22000 },
  { id: 'a2', name: 'test-runner', type: 'general-purpose', model: 'claude-haiku-5-5', effort: 'low', tps: 142, background: true, status: 'done', startedAt: now - 52_000, endedAt: now - 1_000, tools: 5, input: 800, output: 2100, cacheRead: 90000, cacheWrite: 9000 },
  { id: 'b1', name: 'bun run build', type: 'shell', kind: 'shell', model: '', effort: null, background: true, status: 'running', startedAt: now - 20_000, endedAt: null, tools: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
]

// Agent strip, then the band: the top line, two rows of figures (gauges over figures), the rail.
const parts: string[] = []
// agent strip, above the band as in a session: chips wrap to a new row as the strip does
const STRIP_MAX = 700
let stripX = 28
let stripY = 24
agents.forEach(a => {
  const art = agentChipParts(a, {})
  const w = art.body.width + art.mark.width
  if (stripX > 28 && stripX + w > STRIP_MAX) {
    stripX = 28
    stripY += AGENT_CHIP.H + 6
  }
  parts.push(nest(art.body, stripX, stripY), nest(art.mark, stripX + art.body.width, stripY))
  stripX += w + 8
})
const top = stripY + AGENT_CHIP.H + 14
// The preview is the dark theme: the light-theme style is left out.
const dark = (svg: string) => svg.replace(/<style>@media \(prefers-color-scheme: light\)[\s\S]*?<\/style>/g, '')
const X0 = 18
const BAND = 1000 // the band's width: each column takes an even share of it, as the band lays them out
const R = X0 + BAND
// The grid: gauges over figures, each column as wide as the wider of its two cells.
type Col = { label: string; value: string; sub: string; percent?: number; color?: string; more?: { percent: number; color: string }[] }
const grid: Col[][] = [
  [
    { label: 'Context', value: '15%', sub: '849k left · 1M', percent: 15, color: HUE.petal },
    { label: '5h limit', value: '4%', sub: 'resets 3h 59m', percent: 4, color: HUE.petal },
    { label: '7d limit', value: '22%', sub: 'resets 2d 8h · fable 41%', percent: 22, color: HUE.petal, more: [{ percent: 41, color: HUE.fur }] },
    { label: 'Speed', value: '58', sub: 'tok/s · peak 81' },
  ],
  [
    { label: 'Cost', value: '$46.22', sub: 'this session' },
    { label: 'Tokens', value: '172M', sub: '1.2M out · 168M cached' },
    { label: 'Run time', value: fmtClock(2_730_000), sub: `turn ${fmtElapsed(134)} · 8 tools` },
    { label: 'Model', value: prettyModel('claude-fable-5-2') },
  ],
]
const k = Math.max(...grid.map(r => r.length))
const share = BAND / k
const colW = Array.from({ length: k }, (_, j) => Math.max(...grid.map(r => (r[j] ? detailColSvg(r[j]!.label, r[j]!.value, { sub: r[j]!.sub }).width : 0))))
// the top line, as the band draws it: the project and its branch, the level switch (the one in
// use a petal pill, the rest quiet text), then one quiet line of state and version
const lineH = CTRL.height
const y0 = top + 12
const text = (t: string, at: number, fill: string, extra = '') => `<text x="${at}" y="${y0 + 17}" ${font} font-size="13" fill="${fill}"${extra}>${esc(t)}</text>`
parts.push(text('spa', X0 + 10, '#f2eee8', ' font-weight="700"'), text('main', X0 + 50, '#aaa49b'))
let x = X0 + 110
for (const l of ['off', 'lite', 'full', 'ultra']) {
  const w = Math.ceil(l.length * 7.6 + 24)
  if (l === 'ultra') parts.push(`<rect x="${x}" y="${y0}" width="${w}" height="${CTRL.height}" rx="${CTRL.height / 2}" fill="${HUE.petal}"/><text x="${x + w / 2}" y="${y0 + 17.5}" text-anchor="middle" ${font} font-size="13" font-weight="600" fill="${HUE.night}">${l}</text>`)
  else parts.push(`<text x="${x + w / 2}" y="${y0 + 17.5}" text-anchor="middle" ${font} font-size="13" fill="#8c867d">${l}</text>`)
  x += w + 4
}
parts.push(text('✓', x, '#8c867d'))
parts.push(nest(dark(statusPillSvg('working', HUE.petal, VERSION, `V${SKILLS_VERSION}`, SKILLS_FROM, false, 'ultra').svg), x + 20, y0))
// the figures, two rows on one grid
let ry = y0 + lineH + 12
for (const row of grid) {
  row.forEach((c, j) => parts.push(nest(dark(detailColSvg(c.label, c.value, { sub: c.sub, percent: c.percent, color: c.color, more: c.more, minWidth: colW[j], divider: j > 0 }).svg), X0 + j * share, ry)))
  ry += DETAIL.height + 6
}
// the skills in use, one long row of pills at the foot
let sx = X0 + 10
parts.push(`<text x="${sx}" y="${ry + 15}" ${font} font-size="12" fill="#8c867d">skills</text>`)
sx += 44
for (const n of ['core', 'design', 'debug-test', 'frontend', 'backend', 'data', 'perf', 'security']) {
  const c = skillPillSvg(n)
  parts.push(nest(dark(c.svg), sx, ry + 2))
  sx += c.width + 6
}
ry += 24
const H = ry + 36
const W = R + X0
parts.unshift(`<rect width="${W}" height="${H}" rx="18" fill="#121110"/>`)
parts.push(`<text x="${W - 24}" y="${H - 14}" text-anchor="end" ${font} font-size="11" fill="#6b655c">Hanahira Claude UI · sample numbers</text>`)

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${parts.join('')}</svg>`
const doc = (name: string) => fileURLToPath(new URL(`../docs/${name}`, import.meta.url))
writeFileSync(doc('preview.svg'), svg)

const chrome = (): string | null => {
  if (process.env.PREVIEW_CHROME) return process.env.PREVIEW_CHROME
  const cache = join(homedir(), '.cache', 'ms-playwright')
  if (existsSync(cache))
    for (const dir of readdirSync(cache).sort().reverse())
      for (const bin of ['chrome-linux/headless_shell', 'chrome-linux/chrome'])
        if (existsSync(join(cache, dir, bin))) return join(cache, dir, bin)
  for (const name of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
    const found = Bun.which(name)
    if (found) return found
  }
  return null
}
const bin = chrome()
if (!bin) {
  console.error('No Chromium found (set PREVIEW_CHROME): docs/preview.png was not redrawn and scripts/repo.spec.ts will fail.')
  process.exit(1)
}
// Twice the SVG's size, the corners left transparent.
const shot = Bun.spawnSync([
  bin, '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2',
  '--default-background-color=00000000', `--window-size=${W},${H}`, `--screenshot=${doc('preview.png')}`, `file://${doc('preview.svg')}`,
])
if (shot.exitCode !== 0) {
  console.error(shot.stderr.toString())
  process.exit(1)
}
writeFileSync(doc('preview.png.sha256'), `${createHash('sha256').update(svg).digest('hex')}\n`)
