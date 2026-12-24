// One picture of themes as the app shows them, with its side panels and the band over the scene, so
// that hidden or faint art is seen before the person sees it. Night at the left, day at the right.
//   bun scripts/look.ts christmas tanabata     (no name: every theme)
// Then the rules a scene must keep: claude plugin test .   and to try it in the app:
// bash scripts/install-ssh.sh, then /reload-plugins.
//
// Where a theme lives, so that only that part need be read (search by its id):
//   hooks/scenes.ts, hooks/festivals.ts  const <id>: Scene (art, motion), its tones, sprite and shapes
//   hooks/skies.ts, hooks/stories.ts     const <id> = told(...): art and motion in short (hooks/pen.ts)
//   scripts/themes.ts                    the app's colours; rewrites hooks/themes.ts
//   hooks/board.tsx                      the settings page (const themes)
import { existsSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { sceneSvg } from '../hooks/scenes'
import { THEMES } from '../hooks/themes'

const asked = process.argv.slice(2)
const unknown = asked.filter(id => !THEMES.some(t => t.id === id))
if (unknown.length) throw new Error(`No such theme: ${unknown.join(', ')}. Themes: ${THEMES.map(t => t.id).join(' ')}`)
const shown = THEMES.filter(t => !asked.length || asked.includes(t.id))

// The window as measured on Desktop: 1920 x 1080, panels of 340 and 320, the band from 727 down.
const [W, H, scale] = [1920, 1080, 0.4]
const part = (x: number, y: number, w: number, h: number, fill: string) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${fill};opacity:.92"></div>`
const pane = (t: (typeof THEMES)[number], mode: 'dark' | 'light') => {
  const svg = sceneSvg(t.id, 'calm', 3.1)!.replace('@media (prefers-color-scheme:dark){', mode === 'dark' ? '@media all{' : '@media not all{')
  const { page, card, ink } = t[mode]
  return `<div style="width:${W * scale}px;height:${H * scale}px;overflow:hidden"><div style="position:relative;width:${W}px;height:${H}px;zoom:${scale};background:${page}"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" style="position:absolute;width:${W}px;height:${H}px">${part(0, 0, 340, H, card)}${part(1600, 0, 320, H, card)}${part(490, 727, 960, H - 727, card)}<div style="position:absolute;left:510px;top:120px;font:30px sans-serif;color:${ink}">${t.name} · ข้อความตัวอย่าง Sample words 123</div></div></div>`
}

const cache = join(homedir(), '.cache', 'ms-playwright')
const chrome =
  process.env.PREVIEW_CHROME ??
  (existsSync(cache) ? readdirSync(cache).sort().reverse().flatMap(d => ['chrome-linux/headless_shell', 'chrome-linux/chrome'].map(b => join(cache, d, b))).find(existsSync) : undefined) ??
  ['chromium', 'chromium-browser', 'google-chrome'].map(n => Bun.which(n)).find(Boolean)
if (!chrome) throw new Error('No Chromium found (set PREVIEW_CHROME).')

const dir = mkdtempSync(join(tmpdir(), 'look-'))
const [page, png] = [join(dir, 'look.html'), join(dir, 'look.png')]
writeFileSync(page, `<body style="margin:0;display:grid;grid-template-columns:${W * scale}px ${W * scale}px;gap:4px;background:#f0f">${shown.map(t => pane(t, 'dark') + pane(t, 'light')).join('')}`)
const shot = Bun.spawnSync([chrome, '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=2000', `--window-size=${W * scale * 2 + 4},${shown.length * (H * scale + 4) - 4}`, `--screenshot=${png}`, `file://${page}`])
if (shot.exitCode !== 0) throw new Error(shot.stderr.toString())
console.log(png)
