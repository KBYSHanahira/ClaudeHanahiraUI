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
import { HUE, INK, fmtClock, fmtElapsed } from '../hooks/chat'
import { CELL, SANS, capSvg, cellSvg, headSvg, markSvg, saveSvg, segmentSvg, skillChipSvg, statusBarSvgs, switchEndSvg } from '../hooks/hud'
import type { IconName } from '../hooks/icons'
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

// Agent strip, then the band: the header (mark, project, level switch), the state line, the tiles
// (wrapping as the band does) and the skills.
const parts: string[] = []
// agent strip, above the band as in a session: cards wrap to a new row as the strip does
const STRIP_MAX = 700
const X0 = 20
let stripX = X0
let stripY = 22
agents.forEach(a => {
  const art = agentChipParts(a, {})
  const w = art.lead.width + art.body.width + art.mark.width
  if (stripX > X0 && stripX + w > STRIP_MAX) {
    stripX = X0
    stripY += AGENT_CHIP.H + 8
  }
  parts.push(nest(art.lead, stripX, stripY), nest(art.body, stripX + art.lead.width, stripY), nest(art.mark, stripX + art.lead.width + art.body.width, stripY))
  stripX += w + 8
})
const top = stripY + AGENT_CHIP.H + 20
// The preview is the dark theme: the light-theme style is left out.
const dark = (svg: string) => svg.replace(/<style>@media \(prefers-color-scheme: light\)[\s\S]*?<\/style>/g, '')
const BAND = 1000
const R = X0 + BAND
// The header, as the band draws it: the mark, the project and its branch, and at the far right
// the level switch (one rounded track, the level in use a clay pill in it) and the saved tick.
const mark = markSvg()
parts.push(nest(dark(mark.svg), X0, top))
const head = headSvg('spa', 'main')
parts.push(nest(dark(head.svg), X0 + mark.width, top))
const levels = ['Off', 'Lite', 'Full', 'Ultra'].map((l, i) => segmentSvg(l, { lit: l === 'Ultra', pos: i === 0 ? 'first' : i === 3 ? 'last' : 'mid' }))
const save = saveSvg(true)
let bx = R - save.width
parts.push(nest(dark(save.svg), bx, top + 1))
const ends = [switchEndSvg('left'), switchEndSvg('right', true)]
bx -= 8 + ends[0]!.width * 2 + levels.reduce((n, l) => n + l.width, 0)
parts.push(nest(dark(ends[0]!.svg), bx, top + 1))
bx += ends[0]!.width
const levelsX = bx
levels.forEach(l => {
  parts.push(nest(dark(l.svg), bx, top + 1))
  bx += l.width
})
parts.push(nest(dark(ends[1]!.svg), bx, top + 1))
// the state bar sits just left of the switch
const bar = statusBarSvgs('Working', HUE.clay, VERSION, `V${SKILLS_VERSION}`, SKILLS_FROM, false, 'ULTRA')
let stx = levelsX - 16 - bar.reduce((n, c) => n + c.width, 0)
for (const c of bar) {
  parts.push(nest(dark(c.svg), stx, top + 1))
  stx += c.width
}
// the two strips: equal cells across the band, gauges over figures
type Col = { icon: IconName; label: string; value: string; sub: string; percent?: number; color?: string; more?: { percent: number; color: string }[] }
const strips: Col[][] = [
  [
    { icon: 'layers', label: 'Context', value: '15%', sub: '849k left · 1M', percent: 15, color: HUE.clay },
    { icon: 'timer', label: '5h limit', value: '4%', sub: 'resets 3h 59m', percent: 4, color: HUE.clay },
    { icon: 'calendar', label: '7d limit', value: '22%', sub: '2d 8h · fable 41%', percent: 22, color: HUE.clay, more: [{ percent: 41, color: HUE.sky, name: 'fable' }] },
    { icon: 'bolt', label: 'Speed', value: '58', sub: 'tok/s · peak 81', percent: 72, color: HUE.clay },
  ],
  [
    { icon: 'coin', label: 'Cost', value: '$46.22', sub: 'this session' },
    { icon: 'hash', label: 'Tokens', value: '172M', sub: '1.2M out · 168M cached' },
    { icon: 'clock', label: 'Run time', value: fmtClock(2_730_000), sub: `turn ${fmtElapsed(134)} · 8 tools` },
    { icon: 'sparkles', label: 'Model', value: prettyModel('claude-fable-5-2'), sub: '' },
  ],
]
let ty = top + mark.height + 8
// a wide pane: the two halves touch, one strip
const cellW = BAND / 8
;[strips.flat()].forEach((row, r) => {
  const bars = true
  row.forEach((c, j) => {
    const art = cellSvg(c.label, c.value, { icon: c.icon, sub: c.sub, percent: c.percent, color: c.color, more: c.more, first: j === 0, mark: r === 0, bars, gap: 6 })
    const w = j === row.length - 1 ? cellW - CELL.capW : cellW
    // a cell is cropped at its right, as the band's box does
    parts.push(`<svg x="${X0 + j * cellW}" y="${ty}" width="${w}" height="${art.height}" viewBox="0 0 ${w} ${art.height}">${nest(dark(art.svg), 0, 0)}</svg>`)
    if (j === row.length - 1) parts.push(nest(dark(capSvg(bars, 6).svg), R - CELL.capW, ty))
  })
  ty += CELL.bars + 6
})
let ry = ty + 2
// the skills in use, one row of chips at the foot
let sx = X0
parts.push(`<text x="${sx}" y="${ry + 14}" font-family="ui-monospace,Menlo,monospace" font-size="12" fill="${HUE.clay}">skills</text>`)
sx += 50
for (const n of ['core', 'design', 'debug-test', 'frontend', 'backend', 'data', 'perf', 'security']) {
  const c = skillChipSvg(n)
  parts.push(nest(dark(c.svg), sx, ry))
  sx += c.width + 6
}
ry += 22
const H = ry + 38
const W = R + X0
parts.unshift(`<rect width="${W}" height="${H}" rx="18" fill="#262624"/>`)
parts.push(`<text x="${W - 24}" y="${H - 16}" text-anchor="end" ${font} font-size="11" fill="${INK.detail}">Hanahira Claude UI · sample numbers</text>`)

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
