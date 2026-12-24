// Renders docs/preview.svg / preview.png: the Detail band drawn by the plugin's own SVG
// builders (hud.ts, agents.ts) with sample numbers; and the plugin's icon, docs/icon.svg /
// .claude-plugin/icon.png: the band's octopus with a flower of petals. Run: bun scripts/preview.ts
// The PNG (what the READMEs show) is drawn from the SVG by a headless Chromium: PREVIEW_CHROME,
// else Playwright's, else one on the PATH. docs/preview.png.sha256 names the SVG it was drawn
// from, so scripts/repo.spec.ts fails while the PNG shows an older band. Also the READMEs' other
// pictures: docs/banner.png, docs/themes.png and an octopus for each skill in docs/crew/.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AGENT_CHIP, agentChipParts, prettyModel } from '../hooks/agents'
import { HUE, INK, fmtClock, fmtElapsed } from '../hooks/chat'
import { CELL, FOOT, SANS, SERIF, cellNeed, cellSvg, dividerSvg, fillSvg, headSvg, metaSvg, saveSvg, skillChipSvg, skillsLabelSvg, stateSvg, switchSvgs } from '../hooks/hud'
import { CREW, crewSvg, markSvg } from '../hooks/bots'
import { sceneCard, sceneSvg } from '../hooks/scenes'
import { THEMES } from '../hooks/themes'
import { SKILLS_FROM, SKILLS_VERSION, VERSION } from '../hooks/version'
import type { Agent } from '../types'

const font = `font-family="${SANS}"`
const nest = (art: string | { svg: string }, x: number, y: number) =>
  `<g transform="translate(${x} ${y})">${typeof art === 'string' ? art : art.svg}</g>`

const now = 1_000_000
const agents: Agent[] = [
  { id: 'a1', name: 'Review the checkout diff', type: 'general-purpose', model: 'claude-sonnet-5-6', effort: 'high', tps: 64, background: true, status: 'running', startedAt: now - 84_000, endedAt: null, tools: 12, input: 1200, output: 5400, cacheRead: 310000, cacheWrite: 22000 },
  { id: 'a2', name: 'Explore the cart code', type: 'Explore', model: 'claude-haiku-5-5', effort: 'low', tps: 142, background: true, status: 'done', startedAt: now - 52_000, endedAt: now - 1_000, tools: 5, input: 800, output: 2100, cacheRead: 90000, cacheWrite: 9000 },
  { id: 'b1', name: 'bun run build', type: 'shell', kind: 'shell', model: '', effort: null, background: true, status: 'running', startedAt: now - 20_000, endedAt: null, tools: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
]

// Agent strip, then the band: the header (mark, project, state, level switch), the ledger of figures
// and the foot (skills, versions).
const parts: string[] = []
// agent strip, above the band as in a session: cards wrap to a new row as the strip does
const STRIP_MAX = 1020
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
// the turn's state, the level switch (one frame, the level in use a clay key) and the saved tick.
const mark = markSvg()
parts.push(nest(dark(mark.svg), X0, top))
const head = headSvg('HanahiraClaudeUI', 'main')
parts.push(nest(dark(head.svg), X0 + mark.width, top))
const toggle = switchSvgs(['Off', 'Lite', 'Full', 'Ultra'], 3)
const save = saveSvg(true)
let bx = R - save.width
parts.push(nest(dark(save.svg), bx, top + 2))
bx -= 8 + toggle.top.width
const levelsX = bx
parts.push(nest(dark(toggle.top.svg), bx, top), nest(dark(toggle.bottom.svg), bx, top + toggle.top.height + toggle.seats[0]!.height))
for (const k of toggle.seats) {
  parts.push(nest(dark(k.svg), bx, top + toggle.top.height))
  bx += k.width
}
// the turn's state sits just left of the switch
const state = stateSvg('Working', HUE.clay)
parts.push(nest(dark(state.svg), levelsX - 16 - state.width, top + 2))
// the ledger: every column as wide as it needs, what is left shared by need, one hairline over all
type Col = { label: string; value: string; sub: string; lead?: boolean; bars?: boolean; percent?: number; color?: string; more?: { percent: number; color: string; name: string }[] }
const cols: Col[] = [
  { label: 'Context', value: '15%', sub: '849k left · 1M', lead: true, bars: true, percent: 15, color: HUE.clay },
  { label: '5h limit', value: '4%', sub: 'resets 3h 59m', bars: true, percent: 4, color: HUE.clay },
  { label: '7d limit', value: '22%', sub: '2d 8h', bars: true, percent: 22, color: HUE.clay, more: [{ percent: 41, color: HUE.sky, name: 'fable' }] },
  { label: 'Speed', value: '58', sub: 'tok/s · peak 81', bars: true, percent: 72, color: INK.label },
  { label: 'Cost', value: '$46.22', sub: 'this session' },
  { label: 'Tokens', value: '172M', sub: '1.2M out · 168M cached' },
  { label: 'Run time', value: fmtClock(2_730_000), sub: `turn ${fmtElapsed(134)} · 8 tools` },
  { label: 'Model', value: prettyModel('claude-fable-5-2'), sub: '' },
]
const ty = top + mark.height
const needs = cols.map((c, i) => cellNeed(c.label, c.value, c) + (i > 0 ? 8 : 0))
const total = needs.reduce((n, w) => n + w, 0)
parts.push(`<svg x="${X0}" y="${ty}" width="${BAND}" height="${CELL.height}" viewBox="0 0 ${BAND} ${CELL.height}">${dark(fillSvg().svg)}</svg>`)
let cx = X0
cols.forEach((c, i) => {
  if (i > 0) {
    parts.push(nest(dark(dividerSvg().svg), cx, ty))
    cx += 8
  }
  parts.push(nest(dark(cellSvg(c.label, c.value, c).svg), cx, ty))
  cx += needs[i]! - (i > 0 ? 8 : 0) + (Math.max(0, BAND - total) * needs[i]!) / total
})
// the foot: the skills in use, and at the right the versions
const ry = ty + CELL.height
let sx = X0
for (const c of [skillsLabelSvg(), ...['core', 'design', 'ux-ui', 'data-analysis', 'cyber-security', 'bug-hunter', 'release', 'integration'].map(n => skillChipSvg(n))]) {
  parts.push(nest(dark(c.svg), sx, ry))
  sx += c.width + 8
}
const meta = metaSvg(VERSION, `V${SKILLS_VERSION}`, SKILLS_FROM)
parts.push(nest(dark(meta.svg), R - meta.width, ry))
const H = ry + FOOT.height + 40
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
/** A PNG of an SVG file, `scale` times its size, what it leaves open left transparent. */
const shoot = (from: string, to: string, width: number, height: number, scale: number) => {
  const shot = Bun.spawnSync([
    bin, '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--force-device-scale-factor=${scale}`,
    '--default-background-color=00000000', `--window-size=${width},${height}`, `--screenshot=${to}`, `file://${from}`,
  ])
  if (shot.exitCode === 0) return
  console.error(shot.stderr.toString())
  process.exit(1)
}
shoot(doc('preview.svg'), doc('preview.png'), W, H, 2)
writeFileSync(doc('preview.png.sha256'), `${createHash('sha256').update(svg).digest('hex')}\n`)

// The icon, on a 64 grid: the octopus as the header draws it, and a flower of five petals on its
// head, for the name (hanahira, a petal).
const petals = Array.from({ length: 5 }, (_, i) => `<ellipse cy="-4.6" rx="3" ry="4" fill="#f2b3bd" transform="rotate(${i * 72})"/>`).join('')
const icon =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512"><rect width="64" height="64" fill="#262624"/>` +
  `<g transform="translate(2.5 10.5) scale(1.23)">${dark(mark.svg)}</g><g transform="translate(45 16) rotate(12)">${petals}<circle r="2.6" fill="#edb95e"/></g></svg>`
writeFileSync(doc('icon.svg'), icon)
shoot(doc('icon.svg'), fileURLToPath(new URL('../.claude-plugin/icon.png', import.meta.url)), 512, 512, 2)

// The READMEs' own pictures. Each drawing goes in as a picture of its own, so that the scenes' styles stay apart.
const pasted = (art: string, x: number, y: number, w: number, h: number) =>
  `<image x="${x}" y="${y}" width="${w}" height="${h}" href="data:image/svg+xml;base64,${Buffer.from(art).toString('base64')}"/>`
// Without the button in the theme's colour, which covers the art at this size.
const scene = (...of: Parameters<typeof sceneCard>) => sceneCard(...of).svg.replace(/<rect [^>]*rx="3.5"[^>]*\/>/, '')
const still = (art: string) => art.replace(/<style>[\s\S]*?<\/style>/g, '')
const drawn = (name: string, w: number, h: number, body: string) => {
  const from = doc(`${name}.tmp.svg`)
  writeFileSync(from, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`)
  shoot(from, doc(`${name}.png`), w, h, 2)
  rmSync(from)
}
const serif = `font-family="${SERIF}" font-style="italic" font-weight="600"`

const crew = readdirSync(new URL('../skills', import.meta.url)).map(n => n.replace(/^hanahira-claude-ui-?/, '') || 'core').sort((a, b) => Number(b === 'core') - Number(a === 'core') || a.localeCompare(b))
rmSync(doc('crew'), { recursive: true, force: true })
mkdirSync(doc('crew'))
for (const name of crew) writeFileSync(doc(`crew/${name}.svg`), still(crewSvg(name).svg))

// The banner: the cherry theme by night, and the whole crew along its foot.
{
  const [w, h] = [1200, 380]
  const night = sceneSvg('cherry', 'still', 40)!.replace('@media (prefers-color-scheme:dark){', '@media all{').replace('<svg ', `<svg width="${w}" height="750" `)
  const seat = CREW.seat * 1.9
  const gap = (w - 120 - seat * crew.length) / (crew.length - 1)
  drawn('banner', w, h,
    `<clipPath id="r"><rect width="${w}" height="${h}" rx="22"/></clipPath><g clip-path="url(#r)"><rect width="${w}" height="${h}" fill="${THEMES[0]!.dark.page}"/>${pasted(night, w - 690, -24, 720, 450)}` +
      `<g transform="translate(60 72) scale(2.6)">${still(mark.svg)}</g><text x="236" y="154" ${serif} font-size="60" fill="${THEMES[0]!.dark.ink}">Hanahira Claude UI</text>` +
      `<rect x="60" y="${h - 32}" width="${w - 120}" height="1.5" fill="${THEMES[0]!.dark.quiet}" opacity=".5"/>` +
      crew.map((name, i) => `<g transform="translate(${60 + i * (seat + gap)} ${h - 33 - CREW.height * 1.9}) scale(1.9)">${still(crewSvg(name).svg)}</g>`).join('') + '</g>')
}

// Every theme, each by day over by night.
{
  const [tw, th, gap, pad] = [204, 136, 18, 28]
  const w = pad * 2 + tw * 5 + gap * 4
  const row = th * 2 + 52
  const h = pad + row * Math.ceil(THEMES.length / 5) + 6
  drawn('themes', w, h, `<rect width="${w}" height="${h}" rx="22" fill="#262624"/>` + THEMES.map((t, i) => {
    const [x, y] = [pad + (i % 5) * (tw + gap), pad + Math.floor(i / 5) * row]
    return `<clipPath id="t${i}"><rect x="${x}" y="${y}" width="${tw}" height="${th * 2}" rx="12"/></clipPath><g clip-path="url(#t${i})">${pasted(scene(t.id, 'light', t.light, t.accent, 4), x, y, tw, th)}${pasted(scene(t.id, 'dark', t.dark, t.accent, 4), x, y + th, tw, th)}</g>` +
      `<text x="${x + 2}" y="${y + th * 2 + 25}" ${serif} font-size="18" fill="#faf9f5">${t.name}</text>`
  }).join(''))
}
