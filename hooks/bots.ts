// The band's characters: Claude's pixel bot in the header, and the crew it leads while it works, one
// bot for each skill loaded. Drawn pixel by pixel on whole CSS pixels, so they are sharp on an
// ordinary screen; the bot's clay and each skill's colour follow the app's theme, the things in
// their hands keep their own colours in both. Their feet are the pictures' last row: they stand on
// the ledger's hairline, which the band draws right under the header (on a narrow pane the controls come between).

import { EASE, HUE, INK, MOTION, motionStyle, oneShot, themeStyle } from './chat'

/** What the props are made of: the same in both themes, and readable on both grounds. */
const PAINT: Record<string, string> = {
  W: '#fffdf8', // paper
  K: '#1f1e1d', // a screen, an eye
  k: '#57544e', // a casing
  G: '#c4bfb0', // steel, lit
  g: '#8c887c', // steel, in shade
  a: '#d6e6f4', // glass
  s: '#74a8dc',
  m: '#94bd6c',
  y: '#edb95e',
  r: '#e8666f',
  p: '#b094e0',
  c: '#ff9a94', // a cheek
}

type Run = { x: number; y: number; w: number }
const pathOf = (runs: Run[]) => runs.map(({ x, y, w }) => `M${x} ${y}h${w}v1h-${w}z`).join('')
/**
 * A drawing in letters, one a pixel, as one path a colour: PAINT's letters, `C` the bot's own (clay), `T`
 * the skill's own colour, `l` and `t` that colour lit and shaded, `.` nothing.
 */
const pix = (rows: readonly string[], x: number, y: number, tint: string, skin = HUE.clay) => {
  const by = new Map<string, Run[]>()
  const put = (ch: string, run: Run) => by.set(ch, [...(by.get(ch) ?? []), run])
  rows.forEach((row, j) => {
    for (const { 0: run, index } of row.matchAll(/([^.])\1*/g)) put(run[0]!, { x: x + index, y: y + j, w: run.length })
  })
  const tinted = [...(by.get('T') ?? []), ...(by.get('l') ?? []), ...(by.get('t') ?? [])]
  const path = (runs: Run[], fill: string, more = '') => (runs.length ? `<path fill="${fill}"${more} d="${pathOf(runs)}"/>` : '')
  return (
    path(tinted, tint) +
    path(by.get('l') ?? [], '#fff', ' fill-opacity=".32"') +
    path(by.get('t') ?? [], '#000', ' fill-opacity=".26"') +
    path(by.get('C') ?? [], skin) +
    Object.entries(PAINT).map(([ch, fill]) => path(by.get(ch) ?? [], fill)).join('')
  )
}

const rect = (x: number, y: number, w: number, h: number, fill: string, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${more}/>`
/** Light and shade laid over whatever is under them, so they hold in both themes. */
const lit = (x: number, y: number, w: number, h: number, o = 0.22) => rect(x, y, w, h, '#fff', ` fill-opacity="${o}"`)
const dim = (x: number, y: number, w: number, h: number, o = 0.18) => rect(x, y, w, h, '#000', ` fill-opacity="${o}"`)
/** A block of the bot (clay, or `skin`) with its corners taken off, lit from above and shaded below. */
const block = (x: number, y: number, w: number, h: number, shade: number, skin = HUE.clay) =>
  `<path fill="${skin}" d="M${x + 1} ${y}h${w - 2}v1h1v${h - 2}h-1v1h-${w - 2}v-1h-1v-${h - 2}h1z"/>` + lit(x + 1, y, w - 2, 1) + dim(x + 1, y + h - shade, w - 2, shade)

const BLINK =
  `@keyframes blink{0%,44%,50%,100%{transform:scale(1,1)}47%{transform:scale(1,.15)}}` +
  `.blink{transform-box:fill-box;transform-origin:center;animation:blink ${MOTION.blinkMs}ms linear infinite}`

const picture = (width: number, height: number, body: string, css: string) => ({
  svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMinYMid slice" shape-rendering="crispEdges">${body}${css ? motionStyle(css) : ''}${themeStyle(body)}</svg>`,
  width,
  height,
})

/**
 * The Claude bot: a clay body with two arms, four legs and two dark eyes, in a mood, each a loop in a
 * picture that holds no figure (so it never restarts):
 * - `cast`, while Claude works: the conductor. A baton in the right hand beating a four-count from
 *   the shoulder, the left hand keeping time, a note rising now and then, and a blink;
 * - `sleep`, idle a while: eyes shut, a slow breath, and a small z rising from beside its head;
 * - `rest`: still.
 * As a turn ends (`end`, the one-shot's age and how it ended) it cheers, arms up twice, when it went
 * well, and winces, eyes squeezed, when it failed. Every motion stays inside the picture.
 */
export type Mood = 'rest' | 'cast' | 'sleep'
export const MARK = { width: 48, height: 33 }
export const markSvg = (mood: Mood = 'rest', end: { age: number | null; as: 'done' | 'error' | 'stopped' } | null = null) => {
  const cast = mood === 'cast'
  const sleep = mood === 'sleep'
  const delay = mood !== 'rest' || !end ? null : oneShot(end.age, MOTION.endMs)
  const cheer = delay !== null && end?.as === 'done'
  const wince = delay !== null && end?.as === 'error'

  const leg = (x: number) => rect(x, 26, 4, 7, HUE.clay) + dim(x, 26, 4, 2, 0.28) + dim(x + 3, 28, 1, 5)
  const armL = block(1, 11, 8, 8, 2)
  const armR = block(39, 11, 8, 8, 2)
  const trunk = block(8, 2, 32, 24, 3) + lit(9, 3, 1, 19, 0.14) + dim(38, 3, 1, 20, 0.12)
  const cheeks = [11, 33].map(x => rect(x, 13, 4, 2, PAINT.c!, ' fill-opacity=".6"')).join('')
  // Asleep, the eyes are shut: a line low in the eye's place.
  const eye = (x: number) =>
    sleep
      ? rect(x, 10, 4, 1, PAINT.K!)
      : `<g class="${cast ? 'blink' : wince ? 'wince' : 'eye'}">${rect(x, 6, 4, 6, PAINT.K!)}${rect(x + 1, 7, 1, 2, PAINT.W!)}</g>`
  const face = eye(13) + eye(31) + cheeks
  const legs = [10, 16, 28, 34].map(leg).join('')

  if (cast) {
    const beat = MOTION.conductMs
    const baton = `<g class="baton">${armR}${rect(43, 1, 1, 10, INK.value)}${rect(42, 9, 3, 2, HUE.sand)}</g>`
    // A quaver, small, in the free corner over the left arm; unseen at rest.
    const note = `<g class="note" opacity="0">${rect(4, 2, 1, 5, HUE.sand)}${rect(5, 2, 2, 1, HUE.sand)}${rect(2, 6, 3, 2, HUE.sand)}</g>`
    const css =
      BLINK +
      // Down, left, right, up: the four-beat pattern, each beat landing with a small rebound.
      `@keyframes baton{0%{transform:rotate(-14deg)}22%{transform:rotate(12deg)}30%{transform:rotate(8deg)}` +
      `47%{transform:rotate(-6deg)}72%{transform:rotate(8deg)}100%{transform:rotate(-14deg)}}` +
      `.baton{transform-origin:39px 16px;animation:baton ${beat}ms ${EASE.inOut} infinite}` +
      `@keyframes keep{0%,100%{transform:translateY(0)}22%,72%{transform:translateY(2px)}47%{transform:translateY(-1px)}}` +
      `.keep{animation:keep ${beat}ms ${EASE.inOut} infinite}` +
      `@keyframes note{0%{opacity:0;transform:translateY(3px)}20%,55%{opacity:1}80%,100%{opacity:0;transform:translateY(-2px)}}` +
      `.note{animation:note ${beat * 2}ms ${EASE.out} infinite}`
    return picture(MARK.width, MARK.height, legs + `<g class="keep">${armL}</g>` + trunk + face + baton + note, css)
  }

  const arms = armL + armR
  const zee = sleep ? `<g class="zee" opacity="0">${rect(42, 2, 5, 1, INK.label)}${rect(45, 3, 1, 1, INK.label)}${rect(44, 4, 1, 1, INK.label)}${rect(43, 5, 1, 1, INK.label)}${rect(42, 6, 5, 1, INK.label)}</g>` : ''
  const upper = (cheer ? `<g class="cheer">${arms}</g>` : arms) + trunk + face
  const css = sleep
    ? `@keyframes breathe{0%,100%{transform:translateY(0)}50%{transform:translateY(1px)}}.breathe{animation:breathe ${MOTION.sleepMs}ms ${EASE.inOut} infinite}` +
      `@keyframes zee{0%{opacity:0;transform:translateY(4px)}25%{opacity:.9}100%{opacity:0;transform:translateY(-2px)}}` +
      `.zee{animation:zee ${MOTION.sleepMs}ms ${EASE.out} infinite}`
    : cheer
      ? `@keyframes cheer{0%,50%,100%{transform:translateY(0)}20%,70%{transform:translateY(-8px)}}` + `.cheer{animation:cheer ${MOTION.endMs}ms ${EASE.inOut} ${delay} both}`
      : wince
        ? `@keyframes wince{0%,100%{transform:scale(1,1)}25%,70%{transform:scale(1.2,.2)}}` +
          `.wince{transform-box:fill-box;transform-origin:center;animation:wince ${MOTION.endMs}ms ${EASE.inOut} ${delay} both}`
        : ''
  return picture(MARK.width, MARK.height, legs + (sleep ? `<g class="breathe">${upper}</g>` : upper) + zee, css)
}

/** The hats, 22 px wide over a head 18 wide; `y` is where the first row sits. */
type Drawing = { y: number; rows: readonly string[] }
export const HATS = {
  beret: {
    y: 5,
    rows: [
      '..........TT..........',
      '..........Tt..........',
      '.....TTTTTTTTTTTT.....',
      '...TTllllTTTTTTTTTT...',
      '..TTllTTTTTTTTTTTTTt..',
      '..TTTTTTTTTTTTTTTTtt..',
      '..tTTTTTTTTTTTTTTttt..',
      '...tttTTTTTTTTttttt...',
      '....tttttttttttttt....',
    ],
  },
  cap: {
    y: 5,
    rows: [
      '.......TTTTTTTT.......',
      '.....TTllTTTTTTTT.....',
      '....TTlTTTTTTTTTTt....',
      '...TTlTTTTTTTTTTTtt...',
      '...TTTTTTWWWWTTTTtt...',
      '...TTTTTTWWWWTTTTtt...',
      '..TTTTTTTTTTTTTTTTtt..',
      '.TTllllllllllllllTTTt.',
      '..tttttttttttttttttt..',
    ],
  },
  hard: {
    y: 5,
    rows: [
      '.........TTTT.........',
      '......TTTTllTTTT......',
      '....TTlTTTllTTTtTT....',
      '...TTlTTTTllTTTTtTt...',
      '...TlTTTTTllTTTTTtt...',
      '...TlTTTTTllTTTTTtt...',
      '...TTTTTTTllTTTTTtt...',
      '.TTllllllllllllllllTT.',
      '.tttttttttttttttttttt.',
    ],
  },
  wizard: {
    y: 1,
    rows: [
      '.............TTT......',
      '...........TTTtt......',
      '..........TTTt........',
      '..........TlTTt.......',
      '.........TTlTTt.......',
      '.........TlTTTTt......',
      '........TTlTyTTt......',
      '........TlTyyyTTt.....',
      '.......TTlTTyTTTt.....',
      '.......TlTTTTTTTTt....',
      '.....yyyyyyyyyyyyyy...',
      '..TTllllllllllllllTT..',
      '.tttttttttttttttttttt.',
    ],
  },
  antenna: {
    y: 3,
    rows: [
      '..........TT..........',
      '.........TllT.........',
      '.........TlTt.........',
      '..........tt..........',
      '..........Gg..........',
      '..........Gg..........',
      '..........Gg..........',
      '........GGGGGG........',
      '.......GGGGGGgg.......',
    ],
  },
  headset: {
    y: 9,
    rows: [
      '.....TTTTTTTTTTTT.....',
      '...TTllllllllllllTT...',
      '..TTttttttttttttttTT..',
      '..TT..............TT..',
      '..TT..............TT..',
      '..TT..............TT..',
      '.TTTT............TTTT.',
      'TTllT............TllTt',
      'TTllT............TllTt',
      'TTTTT............TTTTt',
      'tTTTT............TTTtt',
      '.tttt............tttt.',
      '...gg.................',
      '....gggKK.............',
    ],
  },
  ninja: {
    y: 13,
    rows: [
      '..kkkkkkkkkkkkkkkkkk.....',
      '..gggggGGGGGGGGgggggkk...',
      '..kkkkkGgGGGGgGkkkkkkkkk.',
      '..KKKKKggggggggKKKKKKK.kk',
      '....................Kk...',
      '.....................Kk..',
    ],
  },
  sleuth: {
    y: 4,
    rows: [
      '.........TTTT.........',
      '......TTTTttTTTT......',
      '.....TlTTTttTTTTt.....',
      '....TlTTtTTTTtTTTt....',
      '...TTTTtTTTTTTtTTTt...',
      '...TTttTTTttTTTttTt...',
      '...TTTTtTTTTTTtTTTt...',
      '..tttttttttttttttttt..',
      '.TTllllllllllllllllTT.',
      'ttttt............ttttt',
    ],
  },
  racer: {
    y: 4,
    rows: [
      '.......TTTTTTTT.......',
      '.....TTlTWWWTTTTT.....',
      '....TTlTTWWWTTTTTt....',
      '...TTlTTTWWWTTTTTTt...',
      '...TTTTTTWWWTTTTTtt...',
      '..kkkkkkkkkkkkkkkkkk..',
      '..kaWaaaakkkaWaaaakk..',
      '..kaaaasskkkaaaasskk..',
      '..kaaasssk.kaaasssk...',
      '...kkkkkk...kkkkkk....',
    ],
  },
  scholar: {
    y: 4,
    rows: [
      '..........yy..........',
      '.......TTTTTTTT.......',
      '...TTTTTTTTTTTTTTTT...',
      'TTllllllllllllllllllTT',
      '...ttttttttttttttttyt.',
      '....TTTTTTTTTTTTTT.y..',
      '....TlTTTTTTTTTTTt.y..',
      '....TlTTTTTTTTTTTt.y..',
      '....tttttttttttttt.yy.',
      '..................yyy.',
    ],
  },
  explorer: {
    y: 4,
    rows: [
      '.........TTTT.........',
      '.......TTTTTTTT.......',
      '......TllTTTTTTt......',
      '.....TlTTTTTTTTTt.....',
      '.....TTTTTTTTTTtt.....',
      '....kkkkkkkkkkkkkk....',
      '....kkkkkkkkkkkkkk....',
      '..TTTTTTTTTTTTTTTTTT..',
      'TTllllllllllllllllllTT',
      '.tttttttttttttttttttt.',
    ],
  },
} satisfies Record<string, Drawing>
type Hat = keyof typeof HATS

/**
 * The things they work with, 14 px wide, standing on the ground. `held` ones move with the hand; for
 * the others the hand works at them. `on` is the part of it that lives: `light` winks its pixels in
 * turn, `spark` rises off it, `needle` swings.
 */
type Prop = { rows: readonly string[]; held?: boolean; lights?: readonly (readonly [number, number, number, number, string])[]; needle?: boolean; spark?: string }
const RACK = ['GGGGGGGGGGGGGG', 'GkkkkkkkkkkkkG', 'GkmkykkKKKKKkG', 'GkkkkkkkkkkkkG']
export const PROPS = {
  laptop: {
    rows: [
      'kkkkkkkkkkkkkk',
      'kKKKKKKKKKKKKk',
      'kKpppKssssKKKk',
      'kKKKmmmmKyyKKk',
      'kKKKyyKsssssKk',
      'kKKKmmmKKKKKKk',
      'kKpppKKKKKKKKk',
      'kKKKKKKKKKKKKk',
      'kkkkkkkkkkkkkk',
      '.....gggg.....',
      '...GGGGGGGG...',
      'GGGGGGGGGGGGGG',
      'gggggggggggggg',
      '.gg........gg.',
      '.gg........gg.',
      '.gg........gg.',
    ],
    lights: [[7, 6, 2, 1, 'W']],
  },
  easel: {
    rows: [
      '......GG......',
      '.GGGGGGGGGGGG.',
      '.GaaaaaaaaaaG.',
      '.GaayyaaaaaaG.',
      '.GayyyyaaaaaG.',
      '.GaayyaaaamaG.',
      '.GaaaaaaammmG.',
      '.GamaaaammmmG.',
      '.GmmmaammmmmG.',
      '.GmmmmsssmmmG.',
      '.GsssssssssmG.',
      '.GGGGGGGGGGGG.',
      'gggggggggggggg',
      '..gg..gg..gg..',
      '..gg..gg..gg..',
      '.gg...gg...gg.',
      '.gg...gg...gg.',
      'gg....gg....gg',
    ],
  },
  page: {
    rows: [
      'kkkkkkkkkkkkkk',
      'krkykmkkGGGGGk',
      'kkkkkkkkkkkkkk',
      'kWWWWWWWWWWWWk',
      'kWssssssssssWk',
      'kWssssssssssWk',
      'kWssssssssssWk',
      'kWWWWWWWWWWWWk',
      'kWrrrWyyyWmmWk',
      'kWrrrWyyyWmmWk',
      'kWWWWWWWWWWWWk',
      'kkkkkkkkkkkkkk',
      '......gg......',
      '......gg......',
      '...GGGGGGGG...',
      '...gggggggg...',
    ],
    lights: [[2, 8, 3, 2, 'W'], [6, 8, 3, 2, 'W'], [10, 8, 2, 2, 'W']],
  },
  rack: {
    rows: [...RACK, ...RACK, ...RACK, ...RACK, 'GGGGGGGGGGGGGG', '.kk........kk.'],
    lights: [[2, 2, 1, 1, 'k'], [4, 6, 1, 1, 'k'], [2, 10, 1, 1, 'k'], [4, 14, 1, 1, 'k']],
  },
  drum: {
    rows: [
      '...TTTTTTTT...',
      '.TTllllllllTT.',
      'TllllllllllllT',
      'TTTllllllllTTT',
      'TlTTTTTTTTTTtt',
      'TlTTTTTTTTmTtt',
      'tttTTTTTTTTttt',
      'TTTttttttttTTT',
      'TlTTTTTTTTTTtt',
      'TlTTTTTTTTmTtt',
      'tttTTTTTTTTttt',
      'TTTttttttttTTT',
      'TlTTTTTTTTTTtt',
      'TlTTTTTTTTmTtt',
      '.ttTTTTTTTTtt.',
      '...tttttttt...',
    ],
    lights: [[10, 5, 1, 1, 'W'], [10, 9, 1, 1, 'W'], [10, 13, 1, 1, 'W']],
  },
  shield: {
    held: true,
    rows: [
      '......GG......',
      '...GGGTTGGG...',
      'GGGGllTTTTGGGG',
      'GllllTTTTTTTtG',
      'GlTTTTTTTTTTtG',
      'GlTTTTTTTTWWtG',
      'GlTTTTTTTWWTtG',
      'GlTWWTTTWWTTtG',
      'GlTTWWTWWTTTtG',
      '.GTTTWWWTTTtG.',
      '.GTTTTWTTTTtG.',
      '..GTTTTTTTtG..',
      '...GTTTTTtG...',
      '....GTTttG....',
      '.....GGGG.....',
      '..............',
      '..............',
    ],
  },
  lens: {
    held: true,
    rows: [
      '.....GGGGG....',
      '...GGaaaaaGG..',
      '..GaaKaaaKaaG.',
      '..GaaaKKKaaaG.',
      '.GaKarrKrraKaG',
      '.GaaKrrKrrKaaG',
      '.GaaarrKrraaaG',
      '.GaKKrrKrrKKaG',
      '.GaaarrKrraaaG',
      '..GaKarrraKaG.',
      '..GaaaaaaaaaG.',
      '..kGGaaaaaGG..',
      '.kkk.GGGGG....',
      'kkk...........',
      'kk............',
      '..............',
      '..............',
    ],
  },
  dial: {
    needle: true,
    rows: [
      '....GGGGGG....',
      '..GGKKKKKKGG..',
      '.GKKmKyyKrKKG.',
      '.GKmmKKKKrrKG.',
      'GKmmKKKKKKrrKG',
      'GKmKKKKKKKKrKG',
      'GKmKKKKKKKKrKG',
      'GKKKKKKKKKKKKG',
      'GKKKKKKKKKKKKG',
      'GKKKKKKKKKKKKG',
      '.GKKWWKWWKKKG.',
      '.gKKKKKKKKKKg.',
      '..ggKKKKKKgg..',
      '....gggggg....',
      '.....GGGG.....',
      '...gggggggg...',
    ],
  },
  cargo: {
    rows: [
      '......gg......',
      '.....gg.g.....',
      '...gg....gg...',
      '..yyyyyyyyyy..',
      '..yWyWyyWyWy..',
      '..yWyWyyWyWy..',
      '..yWyWyyWyWy..',
      '..yyyyyyyyyy..',
      'TTTTTTTTTTTTTT',
      'TtTtTtTTtTtTtT',
      'TtTtTtTTtTtTtT',
      'TtTtTtTTtTtTtT',
      'TtTtTtTTtTtTtT',
      'TtTtTtTTtTtTtT',
      'TTTTTTTTTTTTTT',
      'tttttttttttttt',
    ],
  },
  braces: {
    rows: [
      '.kkkkkkkkkkkk.',
      'kKKKKKKKKKKKKk',
      'kKKKyyKKyyKKKk',
      'kKKyyKKKKyyKKk',
      'kKKyKKKKKKyKKk',
      'kKyyKmKKmKyyKk',
      'kKKyKKKKKKyKKk',
      'kKKyyKKKKyyKKk',
      'kKKKyyKKyyKKKk',
      'kKKKKKKKKKKKKk',
      '.kkkkkkkkkkkk.',
      '......gg......',
      '......gg......',
      '......gg......',
      '...GGGGGGGG...',
      '...gggggggg...',
    ],
    lights: [[5, 5, 1, 1, 'W'], [8, 5, 1, 1, 'W']],
  },
  plug: {
    held: true,
    rows: [
      '...GG....GG...',
      '...GG....GG...',
      '...Gg....Gg...',
      '...Gg....Gg...',
      '.TTTTTTTTTTTT.',
      '.TllllllllllT.',
      '.TlTTTTTTTTtT.',
      '.TlTTTyyTTTtT.',
      '.TlTTyyTTTTtT.',
      '..TTyyyyTTtT..',
      '..TTTTyyTTtT..',
      '...TTyyTTtT...',
      '....tttttt....',
      '......kk......',
      '......kk......',
      '.....kk.......',
      '....kk........',
    ],
  },
  console: {
    rows: [
      'kkkkkkkkkkkkkk',
      'kGGGGGGGGGGGGk',
      'kKKKKKKKKKKKKk',
      'kKmmKKKKKKKKKk',
      'kKKmmKKKKKKKKk',
      'kKKKmmKKKKKKKk',
      'kKKmmKKKKKKKKk',
      'kKmmKKWWWWKKKk',
      'kKKKKKKKKKKKKk',
      'kkkkkkkkkkkkkk',
      '.....gggg.....',
      '...GGGGGGGG...',
      'GGGGGGGGGGGGGG',
      'gggggggggggggg',
      '.gg........gg.',
      '.gg........gg.',
    ],
    lights: [[6, 7, 4, 1, 'K']],
  },
  nodes: {
    rows: [
      '.....TTTT.....',
      '.....TllT.....',
      '.....TTTt.....',
      '.....tttt.....',
      '......GG......',
      '......GG......',
      '..GGGGGGGGGG..',
      '..GG..GG..GG..',
      '..GG..GG..GG..',
      'ssss.mmmm.pppp',
      'sWss.mWmm.pWpp',
      'ssss.mmmm.pppp',
      'ssss.mmmm.pppp',
      '.gg...gg...gg.',
      'gggggggggggggg',
    ],
    lights: [[1, 10, 1, 1, 's'], [6, 10, 1, 1, 'm'], [11, 10, 1, 1, 'p']],
  },
  panes: {
    rows: [
      'kkkkkkkkkkkkkk',
      'kssssssssssssk',
      'ksaaaassaaaask',
      'ksaaaassaaaask',
      'ksaaaassaaaask',
      'kssssssssssssk',
      'ksaaaassaaaask',
      'ksaaaassaaaask',
      'ksaaaassaaaask',
      'kssssssssssssk',
      'kkkkkkkkkkkkkk',
      '......gg......',
      '......gg......',
      '...GGGGGGGG...',
      '...gggggggg...',
    ],
    lights: [[2, 2, 4, 3, 'W'], [8, 2, 4, 3, 'W'], [8, 6, 4, 3, 'W'], [2, 6, 4, 3, 'W']],
  },
  gear: {
    held: true,
    rows: [
      '.....GGGG.....',
      '.....GGGG.....',
      '..GG.GGGg.GG..',
      '.GGGGGGGGGGGg.',
      '.GGGGGGGGGGgg.',
      '..GGGggggGGg..',
      'GGGGg....GGGgg',
      'GGGGg....GGGgg',
      'GGGGg....GGGgg',
      'GGGGg....GGGgg',
      '..GGGGGGGGGg..',
      '.GGGGGGGGGGgg.',
      '.GGGGGGGGGggg.',
      '..Gg.GGgg.gg..',
      '.....GGgg.....',
      '.....gggg.....',
      '..............',
    ],
  },
  book: {
    held: true,
    rows: [
      '.TTTTT..TTTTT.',
      'TWWWWWTTWWWWWT',
      'TWggWWWWgggWWT',
      'TWWWWWggWWWWWT',
      'TWggggggWggWWT',
      'TWWWWWggWWWWWT',
      'TWgggWggggggWT',
      'TWWWWWggWWWWWT',
      'TWggggggWggWWT',
      'TWWWWWggWWWWWT',
      'TTTTTTggTTTTTT',
      'tttttttttttttt',
      '..............',
      '..............',
      '..............',
    ],
  },
  orb: {
    spark: 'y',
    rows: [
      '....pppppp....',
      '..ppWWpppppp..',
      '.ppWWpppppppp.',
      '.pWWppppWpppp.',
      'ppWpppppWppppp',
      'ppppppWWWWWppp',
      'ppppppWWWWWppp',
      'ppppppppWppppp',
      '.pppppppWpppp.',
      '.pppaappppppp.',
      '..pppppppppp..',
      '...yyyyyyyy...',
      '....yyyyyy....',
      '..yyyyyyyyyy..',
    ],
    lights: [[6, 5, 5, 2, 'p']],
  },
  phone: {
    held: true,
    rows: [
      '..kkkkkkkkkk..',
      '..kkkKKKKkkk..',
      '..kWWWWWWWWk..',
      '..kWrrWyyWWk..',
      '..kWrrWyyWWk..',
      '..kWWWWWWWWk..',
      '..kWssWmmWWk..',
      '..kWssWmmWWk..',
      '..kWWWWWWWWk..',
      '..kWppppppWk..',
      '..kWWWWWWWWk..',
      '..kWggggWWWk..',
      '..kWWWWWWWWk..',
      '..kkkkGGkkkk..',
      '..kkkkkkkkkk..',
      '..............',
    ],
    lights: [[4, 9, 6, 1, 'y']],
  },
  globe: {
    rows: [
      '.....ssss.....',
      '...ssmmmsss...',
      '..smmmmmssss..',
      '.ssmmmmssmmss.',
      '.smmmmsssmmms.',
      'sssmmsssssmmss',
      'ssssmssssssmss',
      'sssssmmmssssss',
      '.ssssmmmmssss.',
      '.ssssmmmmssss.',
      '..ssssmmssssg.',
      '...sssmsssgg..',
      '.....ssssgg...',
      '....ggggg.....',
      '......gg......',
      '...GGGGGGGG...',
      '...gggggggg...',
    ],
  },
  cloud: {
    spark: 's',
    rows: [
      '......ssss....',
      '....ssWWWWs...',
      '..sssWWWWWWs..',
      '.sWWsWWWCWWss.',
      'sWWWWWCWCWCWWs',
      'sWWWWWWCCCWWWs',
      'sWWWWCCCCCCCWs',
      'sWWWWWWCCCWWWs',
      '.ssWWWCWCWCss.',
      '...ssssCsss...',
      '......gg......',
      '......gg......',
      '......gg......',
      '...GGGGGGGG...',
      '...gggggggg...',
    ],
  },
} satisfies Record<string, Prop>
type Tool = keyof typeof PROPS

type Look = readonly [Hat | null, string, Tool]
/** Each part's hat, its colour and what it works with; a part not named here gets a hat and a colour picked from its name. */
const PARTS: Record<string, Look> = {
  core: [null, HUE.clay, 'laptop'],
  design: ['beret', HUE.brick, 'easel'],
  frontend: ['cap', HUE.sky, 'page'],
  backend: ['hard', HUE.sand, 'rack'],
  api: ['antenna', HUE.moss, 'braces'],
  mcp: ['antenna', HUE.sky, 'plug'],
  data: ['hard', HUE.sky, 'drum'],
  security: ['ninja', HUE.brick, 'shield'],
  'debug-test': ['sleuth', HUE.brick, 'lens'],
  perf: ['racer', HUE.sand, 'dial'],
  devops: ['hard', HUE.moss, 'cargo'],
  remote: ['headset', HUE.sky, 'console'],
  network: ['antenna', HUE.sand, 'nodes'],
  windows: ['cap', HUE.sky, 'panes'],
  automation: ['headset', HUE.moss, 'gear'],
  lang: ['scholar', HUE.sky, 'book'],
  ai: ['wizard', HUE.plum, 'orb'],
  mobile: ['cap', HUE.moss, 'phone'],
  browser: ['explorer', HUE.sand, 'globe'],
  'claude-remote': ['headset', HUE.plum, 'cloud'],
}
export const NAMED_PARTS = Object.keys(PARTS)
const hashOf = (name: string) => [...name].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 0)
const partOf = (part: string): Look => {
  if (Object.hasOwn(PARTS, part)) return PARTS[part]!
  const n = hashOf(part)
  const kinds = Object.keys(HATS) as Hat[]
  const hues = [HUE.sky, HUE.moss, HUE.sand, HUE.brick, HUE.plum]
  return [kinds[n % kinds.length]!, hues[n % hues.length]!, 'laptop']
}
/** The colour of a part's hat, as its square in the skills row shows it; clay for the core. */
export const hatTint = (part: string) => partOf(part)[1]

/** Who works: every part loaded, once, the core first; `null` is the bare bot of the mode OFF. */
export const crewMembers = (on: boolean, loaded: readonly string[]): (string | null)[] => {
  if (!on) return [null]
  const parts = new Set(loaded.length ? loaded : ['core'])
  return [...(parts.delete('core') ? ['core'] : []), ...parts]
}

/**
 * The crew in the header's open middle while Claude works: one bot for each skill loaded, whatever
 * the level, in its trade's hat and at its trade's work (the core, bare-headed as the Claude bot is,
 * codes). One bare bot codes there while the mode is OFF. A loop with no figure in it, and a picture
 * for each bot: the same on every redraw, so a skill loading adds one more without starting those
 * before it over. They take only room the header has free: those that do not fit are not shown. Its name
 * sets each out of step with the others, so where it stands never changes its picture.
 */
export const CREW = { height: 33, seat: 41 }
export const crewSvg = (member: string | null) => {
  const name = member ?? 'core'
  const { body, css } = workerArt(name, partOf(name))
  return picture(CREW.seat, CREW.height, body, css)
}

/**
 * One bot at its work, drawn in a seat (CREW): the markup and the motion that goes with it, so the
 * header's crew and an agent's card draw the same character. `seed` sets it out of step with the
 * others; `skin` is its body's colour.
 */
const workerArt = (seed: string, [hat, tint, tool]: Look, skin = HUE.clay) => {
  const prop: Prop = PROPS[tool]
  const px = 25
  const py = 33 - prop.rows.length
  const leg = (x: number) => rect(x, 27, 3, 6, skin) + dim(x, 27, 3, 1, 0.28) + dim(x + 2, 28, 1, 5)
  const eye = (x: number) => `<g class="blink">${rect(x, 17, 2, 4, PAINT.K!)}${rect(x, 17, 1, 1, PAINT.W!)}</g>`
  const cheek = (x: number) => rect(x, 21, 2, 1, PAINT.c!, ' fill-opacity=".6"')
  const body =
    [4, 8, 13, 17].map(leg).join('') +
    '<g class="bob">' +
    block(0, 18, 4, 5, 1, skin) +
    block(3, 11, 18, 16, 2, skin) +
    eye(7) + eye(15) + cheek(5) + cheek(17) +
    (hat ? pix(HATS[hat].rows, 1, HATS[hat].y, tint) : '') +
    '</g>'
  const lights = (prop.lights ?? []).map(([x, y, w, h, c], n) => `<g class="light l${n}" opacity="0">${rect(px + x, py + y, w, h, PAINT[c]!)}</g>`).join('')
  const needle = prop.needle ? `<g class="needle">${rect(px + 6, py + 3, 2, 6, PAINT.r!)}${rect(px + 6, py + 8, 2, 2, PAINT.W!)}</g>` : ''
  const spark = prop.spark ? `<g class="spark" opacity="0">${rect(px + 3, py - 4, 1, 3, PAINT[prop.spark]!)}${rect(px + 2, py - 3, 3, 1, PAINT[prop.spark]!)}${rect(px + 10, py - 6, 1, 1, PAINT[prop.spark]!)}</g>` : ''
  const thing = pix(prop.rows, px, py, tint, skin) + lights + needle + spark
  const arm = block(20, 18, 5, 5, 1, skin)
  const work = prop.held ? `<g class="hold">${thing}${arm}</g>` : `${thing}<g class="tap">${arm}</g>`

  const round = MOTION.codeMs
  const beat = (hashOf(seed) % 97) / 97
  const lag = Math.round(beat * round)
  const css =
    BLINK.replace(' infinite}', ` -${Math.round(beat * MOTION.blinkMs)}ms infinite}`) +
    // Whole pixels only, in steps, so the drawing stays sharp as it moves.
    `@keyframes bob{0%,49.9%{transform:translateY(0)}50%,100%{transform:translateY(1px)}}.bob{animation:bob ${round / 2}ms linear -${lag}ms infinite}` +
    (prop.held
      ? `@keyframes hold{0%,24.9%{transform:translateY(0)}25%,49.9%{transform:translateY(-1px)}50%,74.9%{transform:translateY(-2px)}75%,100%{transform:translateY(-1px)}}.hold{animation:hold ${round}ms linear -${lag}ms infinite}`
      : `@keyframes tap{0%,49.9%{transform:translateY(0)}50%,100%{transform:translateY(-2px)}}.tap{animation:tap ${MOTION.tapMs}ms linear -${lag}ms infinite}`) +
    (lights ? `@keyframes light{0%,24.9%{opacity:1}25%,100%{opacity:0}}.light{animation:light ${round}ms linear infinite}` + prop.lights!.map((_, n) => `.l${n}{animation-delay:-${lag + round - Math.round((n * round) / prop.lights!.length)}ms}`).join('') : '') +
    (needle ? `@keyframes needle{0%,100%{transform:rotate(-55deg)}45%{transform:rotate(48deg)}60%{transform:rotate(36deg)}75%{transform:rotate(50deg)}}.needle{transform-origin:${px + 7}px ${py + 9}px;animation:needle ${round}ms ${EASE.inOut} -${lag}ms infinite}` : '') +
    (spark ? `@keyframes spark{0%{opacity:0;transform:translateY(4px)}30%,60%{opacity:1}100%{opacity:0;transform:translateY(-3px)}}.spark{animation:spark ${round}ms ${EASE.out} -${lag}ms infinite}` : '')
  return { body: body + work, css }
}

/** What an agent's type, or the words it was asked in, say of its trade: the first that matches. */
const TRADES: readonly (readonly [RegExp, string])[] = [
  [/(?<![a-z])(?:secur|vuln|pentest)|ความปลอดภัย/i, 'security'],
  [/(?<![a-z])(?:review|verif|check|audit|debug|bugs?\b|tests?\b|tester|testing)|ตรวจ|รีวิว|ทดสอบ|บั๊ก/i, 'debug-test'],
  [/(?<![a-z])(?:design|ui\b|css\b|layout|style)|ดีไซน์|ออกแบบ/i, 'design'],
  [/(?<![a-z])(?:data|sql|schema|migrat)|ฐานข้อมูล/i, 'data'],
  [/(?<![a-z])(?:perf\b|performance|slow|speed|bench)/i, 'perf'],
  [/(?<![a-z])(?:deploy|docker|release|ci\b)/i, 'devops'],
  [/(?<![a-z])(?:explor|search|find|map|scout|fetch|web|research)|ค้น|สำรวจ/i, 'browser'],
  [/(?<![a-z])(?:plan\b|planning|guide|docs?\b|document|writ|read\b|reading)|วางแผน|เขียน|อ่าน/i, 'lang'],
]
/** With no trade to read, a coder in a hat picked by the agent's id, so two side by side tell apart. */
const CODERS: readonly Look[] = [[null, HUE.sand, 'laptop'], ['cap', HUE.brick, 'laptop'], ['headset', HUE.moss, 'laptop'], ['beret', HUE.plum, 'laptop'], ['hard', HUE.sand, 'laptop']]

/**
 * An agent as one of the crew, for its card: a helper in the colour of what it runs on (`skin`), in
 * the hat and at the work of its trade, read from its type, then its name. A guess, and only a picture:
 * the words on the card are the facts. A hat in the body's own colour takes another, so it always shows.
 */
export const helperArt = (a: { id: string; type: string; name: string }, skin: string) => {
  const trade = TRADES.find(([re]) => re.test(a.type)) ?? TRADES.find(([re]) => re.test(a.name))
  const [hat, tint, tool] = trade ? PARTS[trade[1]]! : CODERS[hashOf(a.id) % CODERS.length]!
  return workerArt(a.id, [hat, tint === skin ? (skin === HUE.sand ? HUE.brick : HUE.sand) : tint, tool], skin)
}

/**
 * A command running in the background, for its card: no bot but the machine it runs on, a terminal
 * in a crew seat with a title bar in the card's colour. While it runs its output prints line by line
 * and its cursor winks; at rest every line is there.
 */
export const terminalArt = (tint: string) => {
  const line = (n: number, body: string) => `<g class="print p${n}">${body}</g>`
  const body =
    // The foot, then the casing with its corners off, the title bar and the screen.
    rect(17, 25, 7, 4, PAINT.g!) + dim(17, 25, 7, 1, 0.3) +
    rect(11, 29, 19, 4, PAINT.G!) + dim(11, 32, 19, 1, 0.3) +
    `<path fill="${PAINT.k}" d="M3 1h35v1h1v23h-1v1h-35v-1h-1v-23h1z"/>` + lit(3, 1, 35, 1) + dim(3, 24, 35, 2, 0.26) +
    rect(4, 3, 33, 4, tint) + lit(4, 3, 33, 1) +
    rect(6, 4, 2, 2, PAINT.W!) + rect(9, 4, 2, 2, PAINT.W!, ' fill-opacity=".6"') + rect(12, 4, 2, 2, PAINT.W!, ' fill-opacity=".35"') +
    rect(4, 7, 33, 16, PAINT.K!) +
    // The prompt and what was typed, two lines of output, and the cursor waiting on the last.
    rect(6, 9, 1, 1, PAINT.m!) + rect(7, 10, 1, 1, PAINT.m!) + rect(6, 11, 1, 1, PAINT.m!) + rect(10, 10, 12, 1, PAINT.W!) + rect(24, 10, 6, 1, PAINT.y!) +
    line(0, rect(6, 13, 9, 1, PAINT.s!) + rect(17, 13, 14, 1, PAINT.g!)) +
    line(1, rect(6, 16, 16, 1, PAINT.g!) + rect(24, 16, 5, 1, PAINT.m!)) +
    `<g class="cursor">${rect(6, 19, 2, 3, PAINT.W!)}</g>`
  const css =
    `@keyframes print{0%,19.9%{opacity:0}20%,100%{opacity:1}}.print{animation:print ${MOTION.codeMs}ms linear infinite}.p1{animation-name:print2}` +
    `@keyframes print2{0%,44.9%{opacity:0}45%,100%{opacity:1}}` +
    `@keyframes cursor{0%,49.9%{opacity:1}50%,100%{opacity:0}}.cursor{animation:cursor ${MOTION.codeMs / 3}ms linear infinite}`
  return { body, css }
}
