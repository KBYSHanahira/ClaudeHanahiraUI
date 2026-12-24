// What every scene is drawn with: the types of a scene and the few shapes of SVG they all share.

import type { ThemeStyle } from 'claude-code'

/** Numbers that look strewn and are the same each time. */
export const strew = (seed: number) => {
  let s = seed
  return (from: number, to: number) => {
    s = (s * 16807) % 2147483647
    return Math.round((from + ((s % 10007) / 10007) * (to - from)) * 10) / 10
  }
}
export const times = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i))

export type Pen = {
  /** An endless movement: its keyframes, how long one round takes, and where in it this one stands. */
  move: (name: string, secs: number, phase?: number, how?: string) => string
  /** What falls, flies or floats over the scene; a person can have it left out. */
  loose: (body: string) => string
}
/** A scene's colours in one mode, by name. */
export type Tones = Record<string, string>
/** `loose` names what falls or flies in it. */
export type Scene = { loose: string; frames: string; calm: (p: Pen) => string; stir: (p: Pen) => string; crop: string; sayFrames: string; say: (t: Once) => string }
/** How one part of a message's arrival plays: its keyframes, when it starts, and what else its style sets. At rest it is unseen. */
export type Once = (name: string, delay: number, more?: string) => string

// A corner's art keeps to its corner whatever the window's shape.
export const corner = (at: string, w: number, h: number, share: number, body: string) =>
  `<svg x="${at.startsWith('xMin') ? 0 : 100 - share}%" y="${at.endsWith('YMin') ? 0 : 100 - share}%" width="${share}%" height="${share}%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${at} meet" overflow="visible">${body}</svg>`
export const sheet = (body: string) => `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">${body}</svg>`
// One thing on its way: it stands at (x, y) when nothing moves, and the movement sets its own place in the column of x.
export const mover = (x: number, y: number, move: string, body: string) => `<g transform="translate(${x} 0)"><g transform="translate(0 ${y})" ${move}>${body}</g></g>`

export const put = (x: number, y: number, move: string, body: string) => `<g transform="translate(${x} ${y})"><g ${move}>${body}</g></g>`

export const ALT = 'ease-in-out infinite alternate'
// The app's side panels cover about a sixth of the window at each side, so a corner's art stands inside them.
export const inset: typeof corner = (at, w, h, share, body) => `<svg x="17%" width="66%" height="100%" overflow="visible">${corner(at, w, h, Math.round(share / 0.66), body)}</svg>`
// The band and the prompt cover the bottom third of the middle: a subject stands on their top edge.
export const raised: typeof corner = (at, w, h, share, body) => `<svg y="-31%" width="100%" height="100%" overflow="visible">${inset(at, w, h, share, body)}</svg>`
export const whole = (body: string, at = 'xMidYMax') => `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="${at} slice">${body}</svg>`
/** A group at its place, swinging or bobbing about a point of its own. */
export const sway = (p: Pen, name: string, x: number, y: number, secs: number, phase: number, body: string) => `<g transform="translate(${x} ${y})"><g style="${p.move(name, secs, phase, ALT)}">${body}</g></g>`
export const STAR = 'M0 -20L5 -6L20 -6L8 3L13 18L0 9L-13 18L-8 3L-20 -6L-5 -6Z'
export const star = (x: number, y: number, s: number, tone = 'b') => `<path d="${STAR}" class="${tone}" transform="translate(${x} ${y}) scale(${s})"/>`
export const BLOOM = 'M0 0C-12 -6 -13 -20 -5 -23L0 -18L5 -23C13 -20 12 -6 0 0Z'
export const bloom = (x: number, y: number, s: number, tone = 'b') => `<g transform="translate(${x} ${y}) scale(${s})">${times(5, i => `<path d="${BLOOM}" class="${tone}" transform="rotate(${i * 72})"/>`).join('')}<circle r="4" class="c"/></g>`
/** A burst of dots in rings: one firework. */
export const burst = (s: number, tone: string, other = 'b') =>
  `<g transform="scale(${s})">${([[100, 22, 11, tone], [68, 16, 10, other], [36, 10, 9, tone]] as const).map(([d, n, w, t]) => `<circle r="${d}" pathLength="${n}" stroke-width="${w}" class="dots ${t}s"/>`).join('')}<circle r="8" class="${other}"/></g>`
export const lantern = (p: Pen, tone: string, phase: number) =>
  `<path d="M0 -12V6" class="stem"/><rect x="-18" y="4" width="36" height="9" rx="2" class="line"/><ellipse cy="44" rx="31" ry="34" class="${tone}"/><path d="M-27 28Q0 36 27 28M-31 44Q0 52 31 44M-27 60Q0 68 27 60" class="ring"/><ellipse cy="44" rx="13" ry="22" class="sky" opacity=".6" style="${p.move('glow', 3, phase, ALT)}"/><rect x="-18" y="75" width="36" height="9" rx="2" class="line"/>`
export const GLOW = '@keyframes glow{from{opacity:.2}to{opacity:.75}}'
export const POP = '@keyframes y{from{transform:scale(0) rotate(-60deg);opacity:0}30%{transform:scale(1) rotate(0);opacity:1}65%{opacity:1}to{transform:scale(1.15) rotate(30deg);opacity:0}}'
export const row = (t: Parameters<Scene['say']>[0], n: number, gap: number, body: (i: number) => string, step = 0.1) =>
  times(n, i => put(20 + i * gap, [24, 36, 18][i % 3]!, t('y', i * step), body(i))).join('')
/** Things crossing or filling the window, each going `name`'s way in its own time. */
export const many = (p: Pen, seed: number, n: number, name: string, secs: [number, number], body: (i: number, r: ReturnType<typeof strew>) => string, how = 'linear infinite') => {
  const r = strew(seed)
  return times(n, i => mover(r(20, 1580), r(60, 940), `style="${p.move(name, r(...secs), r(0, secs[1]), how)}"`, body(i, r))).join('')
}
export const FALL = '@keyframes fall{from{transform:translate(60px,-70px)}to{transform:translate(-60px,1070px)}}'
export const RISE = '@keyframes rise{from{transform:translate(0,1080px)}50%{transform:translate(60px,500px)}to{transform:translate(-20px,-90px)}}'
export const TURN = '@keyframes turn{to{transform:rotate(360deg)}}'
export const spun = (p: Pen, secs: number, body: string) => `<g style="${p.move('turn', secs)}">${body}</g>`

// The later groups' scenes are told in short (`told`): a picture, and one small thing of its world (`bit`)
// that falls or flies, storms while Claude writes code, and arrives with the words.
export const P = (d: string, cls: string, style = '') => `<path d="${d}" class="${cls}"${style ? ` style="${style}"` : ''}/>`
export const C = (x: number, y: number, r: number, cls: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"${more}/>`
export const E = (x: number, y: number, rx: number, ry: number, cls: string, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" class="${cls}"${more}/>`
export const R = (x: number, y: number, w: number, h: number, cls: string, rx = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}"${rx ? ` rx="${rx}"` : ''}${more}/>`
export const at = (x: number, y: number, k: number, body: string, turn = 0) => `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''} scale(${k})">${body}</g>`
/** Ground across the window, its top about `y`. */
export const ground = (y: number, cls: string, h = 40) => P(`M-20 ${y}C260 ${y - h} 520 ${y + h} 820 ${y}S1340 ${y - h} 1640 ${y + h / 2}V1100H-20Z`, cls)
/** A part that glows, bobs or swings where it stands. */
export const live = (p: Pen, name: string, secs: number, phase: number, body: string) => `<g style="${p.move(name, secs, phase, ALT)}">${body}</g>`
export const cloud = (p: Pen, x: number, y: number, k: number, secs: number, cls = 'sky') => at(x, y, k, live(p, 'drift', secs, x % 11, P('M-90 24C-120 24 -112 -16 -78 -12C-74 -44 -26 -52 -8 -24C16 -52 70 -36 62 -6C100 -14 112 24 80 24Z', cls)))
/** Lights over the upper part of the window, some of them winking. */
export const stars = (p: Pen, seed: number, n: number, low: number, tones = ['b', 'c', 'a']) => {
  const r = strew(seed)
  return times(n, i => C(r(10, 1590), r(55, low), r(1.6, 4.2), tones[i % tones.length]!, i % 4 ? '' : ` style="${p.move('wink', r(2, 5), r(0, 5), ALT)}"`)).join('')
}
export const ripples = (p: Pen, seed: number, n: number, from: number, to = 980) => {
  const r = strew(seed)
  return times(n, () => at(r(0, 1540), r(from, to), 1, live(p, 'ripple', r(4, 9), r(0, 9), P(`M0 0h${r(40, 130)}`, 'ring')))).join('')
}
/** A slice of a disc between two heights: a planet's belts, a striped sun. */
export const belt = (r: number, y1: number, y2: number, cls: string) => {
  const [a, b] = [y1, y2].map(y => Math.round(Math.sqrt(Math.max(0, r * r - y * y)) * 10) / 10)
  return P(`M${-a!} ${y1}H${a}A${r} ${r} 0 0 1 ${b} ${y2}H${-b!}A${r} ${r} 0 0 1 ${-a!} ${y1}Z`, cls)
}

const MOVES = {
  fall: 'from{transform:translate(60px,-70px)}to{transform:translate(-60px,1070px)}',
  sink: 'from{transform:translate(-40px,-70px) rotate(-40deg)}50%{transform:translate(50px,500px) rotate(50deg)}to{transform:translate(-20px,1070px) rotate(-30deg)}',
  rise: 'from{transform:translate(0,1080px)}50%{transform:translate(60px,500px)}to{transform:translate(-20px,-90px)}',
  east: 'from{transform:translate(-200px,30px)}50%{transform:translate(800px,-30px)}to{transform:translate(1800px,10px)}',
  west: 'from{transform:translate(1800px,10px)}50%{transform:translate(800px,40px)}to{transform:translate(-200px,-20px)}',
  toss: 'from{transform:translate(-60px,1080px) rotate(0)}50%{transform:translate(0,240px) rotate(180deg)}to{transform:translate(70px,1080px) rotate(360deg)}',
  pop: 'from{transform:scale(.05);opacity:0}15%{opacity:1}55%{transform:scale(1);opacity:1}to{transform:scale(1.3);opacity:0}',
  rain: 'from{transform:translate(80px,-90px)}to{transform:translate(-120px,1080px)}',
  shoot: 'from{transform:translate(500px,-300px);opacity:0}8%{opacity:1}30%{transform:translate(-500px,330px);opacity:0}to{transform:translate(-500px,330px);opacity:0}',
  hover: 'from{transform:translate(0,0)}25%{transform:translate(70px,-46px)}50%{transform:translate(130px,14px)}75%{transform:translate(50px,54px)}to{transform:translate(0,0)}',
}
type Move = keyof typeof MOVES
const STANDING =
  '@keyframes turn{to{transform:rotate(360deg)}}@keyframes back{to{transform:rotate(-360deg)}}@keyframes glow{from{opacity:.3}to{opacity:.95}}@keyframes wink{from{opacity:.2}to{opacity:1}}@keyframes bob{from{transform:translateY(-7px)}to{transform:translateY(8px)}}@keyframes swing{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}@keyframes sway{from{transform:rotate(-1.5deg)}to{transform:rotate(1.7deg)}}@keyframes ripple{from{transform:translateX(-40px)}to{transform:translateX(40px)}}@keyframes drift{from{transform:translateX(-90px)}to{transform:translateX(90px)}}'
/** How the small things arrive with the words, each theme in one of these ways. */
const SAYS = {
  spin: POP,
  hop: '@keyframes y{from{transform:translateY(-44px);opacity:0}25%{transform:translateY(0);opacity:1}40%{transform:translateY(-14px)}55%{transform:translateY(0)}75%{opacity:1}to{transform:translateY(0);opacity:0}}',
  lift: '@keyframes y{from{transform:translateY(26px) scale(.5);opacity:0}30%{transform:translateY(4px) scale(1);opacity:1}65%{opacity:1}to{transform:translateY(-24px) scale(1);opacity:0}}',
  pass: '@keyframes y{from{transform:translateX(-90px);opacity:0}30%{transform:translateX(0);opacity:1}65%{transform:translateX(18px);opacity:1}to{transform:translateX(110px);opacity:0}}',
  flip: '@keyframes y{from{transform:scaleX(0);opacity:0}25%{transform:scaleX(1);opacity:1}45%{transform:scaleX(.2)}65%{transform:scaleX(1);opacity:1}to{transform:scaleX(0);opacity:0}}',
  spark: '@keyframes y{from{transform:scale(0) rotate(0);opacity:1}40%{transform:scale(1.25) rotate(90deg);opacity:1}60%{transform:scale(.8) rotate(120deg);opacity:.9}to{transform:scale(0) rotate(200deg);opacity:0}}',
}
/** And how three of them keep time beside the words that say Claude is at work. */
const SPRITES = {
  bob: 'from{transform:translateY(3px)}to{transform:translateY(-3px)}',
  swing: 'from{transform:rotate(-20deg)}to{transform:rotate(20deg)}',
  beat: 'from{transform:scale(.55);opacity:.4}to{transform:scale(1.05);opacity:1}',
}
type Bit = (i: number) => string
type Told = {
  loose: string
  crop: string
  picture: (p: Pen) => string
  /** About 28 across, round the origin; `i` tells one from the next. */
  bit: Bit
  /** What falls or flies, where it is not the bit: how it moves, how many, how long a round, how large. */
  fly: { how: Move; n: number; secs: [number, number]; size: [number, number]; body?: (i: number, p: Pen) => string; band?: [number, number] }
  storm: { how: Move; n: number; secs: [number, number]; size: [number, number]; body?: Bit }
  say: keyof typeof SAYS
  sprite: keyof typeof SPRITES
  frames?: string
}
export type Telling = { scene: Scene; sprite: [string, string] }
export const told = (seed: number, o: Told): Telling => {
  const flock = (p: Pen, from: number, f: { how: Move; n: number; secs: [number, number]; size: [number, number]; band?: [number, number] }, body: (i: number) => string) => {
    const r = strew(from)
    return times(f.n, i => {
      const isAcross = f.how === 'east' || f.how === 'west'
      const isPlaced = isAcross || f.how === 'pop' || f.how === 'shoot' || f.how === 'hover'
      const [x, y] = [isAcross ? 0 : Math.round(((i + r(0.1, 0.9)) / f.n) * 1600), r(...(f.band ?? [70, 930]))]
      const move = p.move(f.how, r(...f.secs), r(0, f.secs[1]), 'linear infinite')
      const small = `<g transform="scale(${r(...f.size)})">${body(i)}</g>`
      return isPlaced ? `<g transform="translate(${x} ${y})"><g style="${move}">${small}</g></g>` : mover(x, y, `style="${move}"`, small)
    }).join('')
  }
  const frames = (...names: Move[]) => [...new Set(names)].map(n => `@keyframes ${n}{${MOVES[n]}}`).join('')
  return {
    scene: {
      loose: o.loose,
      crop: o.crop,
      frames: STANDING + frames(o.fly.how, o.storm.how) + (o.frames ?? ''),
      calm: p => sheet(o.picture(p)) + p.loose(sheet(flock(p, seed, o.fly, i => (o.fly.body ?? o.bit)(i, p)))),
      stir: p => {
        // No more of them than the app will draw with the picture: about 14,000 characters.
        const body = o.storm.body ?? o.bit
        const each = 200 + times(12, i => body(i).length).reduce((n, v) => n + v, 0) / 12
        return sheet(flock(p, seed + 7, { ...o.storm, n: Math.min(o.storm.n, Math.floor(14_000 / each)) }, body))
      },
      sayFrames: SAYS[o.say],
      say: t => row(t, 9, 60, o.bit, 0.1),
    },
    sprite: [
      `@keyframes s{${SPRITES[o.sprite]}}`,
      [8, 20, 32].map((x, i) => `<g transform="translate(${x} 11)"><g style="animation:s ${o.sprite === 'beat' ? 1 : 1.3}s ${i * -0.45}s ease-in-out infinite alternate"><g transform="scale(.4)">${o.bit(i)}</g></g></g>`).join(''),
    ],
  }
}
/** The conversation's own rows, shaped to a theme. */
export const shaped = (user: [number, number, number, number], tool: number, width: number, heading: 'serif' | 'mono' | null = null): ThemeStyle => ({
  ...(heading ? { Heading: { fontFamily: [heading] } } : {}),
  UserMessage: { color: 'text-primary', backgroundColor: 'surface-2', radius: user, borderColor: 'border-accent', borderWidth: width, paddingX: 18, paddingY: 10 },
  ToolUse: { ...(heading === 'mono' ? { fontFamily: ['mono' as const] } : {}), backgroundColor: 'surface-1', radius: tool, paddingX: 10 },
})
