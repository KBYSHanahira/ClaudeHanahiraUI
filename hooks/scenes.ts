// What each theme draws behind the conversation: a place of its own that moves slowly, and stirs
// while Claude writes code. Pure SVG and CSS, drawn here; the art keeps to the edges and to tones near
// the page, as words are read over it (scenes.test.ts holds the tones to that).
import type { ThemeStyle } from 'claude-code'

type Mode = 'light' | 'dark'
/** still, with nobody at work for a while; calm; Claude writes code, and just stopped, so the stir fades; or it writes words, and just stopped. */
export type Stir = 'still' | 'calm' | 'busy' | 'ebb' | 'say' | 'hush'
type Tones = Record<'sky' | 'far' | 'a' | 'b' | 'c' | 'leaf' | 'line', string>

export const TONES: Record<string, Record<Mode, Tones>> = {
  cherry: {
    light: { sky: '#fdf6f7', far: '#f6dfe5', a: '#f4bccb', b: '#f9d3dc', c: '#d98aa2', leaf: '#cfd8b8', line: '#b99a9a' },
    dark: { sky: '#3a2530', far: '#33202a', a: '#7d4358', b: '#93566b', c: '#8d5868', leaf: '#4d5240', line: '#5a3d43' },
  },
  hydrangea: {
    light: { sky: '#d9e5f5', far: '#d3e0f2', a: '#a9c1ea', b: '#c0b9ea', c: '#dcc3e6', leaf: '#b3d0be', line: '#a3b9d8' },
    dark: { sky: '#1a2740', far: '#1c2a45', a: '#36568f', b: '#4c4c92', c: '#6a4c86', leaf: '#2c5247', line: '#46618c' },
  },
  wisteria: {
    light: { sky: '#f8f4ff', far: '#e6def6', a: '#c5b0ec', b: '#d6c6f4', c: '#b39bdf', leaf: '#c4d6b4', line: '#b6abc4' },
    dark: { sky: '#2a2044', far: '#251d3b', a: '#59428f', b: '#6b52a3', c: '#715c9f', leaf: '#3d5240', line: '#4b4263' },
  },
  marigold: {
    light: { sky: '#fff6df', far: '#f6e2b9', a: '#f6bd5c', b: '#fbd48a', c: '#eda14a', leaf: '#c3cf8e', line: '#d0b07a' },
    dark: { sky: '#33260f', far: '#2c2110', a: '#915e0f', b: '#8d6019', c: '#8a4a12', leaf: '#4a5226', line: '#665029' },
  },
  pine: {
    light: { sky: '#f4faf3', far: '#d7e7da', a: '#bfd8c5', b: '#a6c8af', c: '#dfe59a', leaf: '#94bb9f', line: '#b4cdb9' },
    dark: { sky: '#1a2c22', far: '#17271e', a: '#1d3528', b: '#234232', c: '#667033', leaf: '#2b5240', line: '#365745' },
  },
  maple: {
    light: { sky: '#fff5ed', far: '#f3d9c8', a: '#eda184', b: '#f4c38c', c: '#dd8166', leaf: '#e2cf9a', line: '#bb9c89' },
    dark: { sky: '#38231a', far: '#2c1c14', a: '#8a3f22', b: '#8a571f', c: '#93332a', leaf: '#5c4a22', line: '#553c2e' },
  },
  snow: {
    light: { sky: '#ffffff', far: '#d8e4ec', a: '#c2d5e2', b: '#f0dfae', c: '#e4929d', leaf: '#a5c5b5', line: '#a4b6c4' },
    dark: { sky: '#33434f', far: '#1b262e', a: '#40576a', b: '#776a3a', c: '#93364a', leaf: '#2c4a40', line: '#4d6272' },
  },
  lotus: {
    light: { sky: '#f3fbfa', far: '#cde5e1', a: '#efb4c8', b: '#f8d3df', c: '#dfe39a', leaf: '#9ccbb8', line: '#a0cac5' },
    dark: { sky: '#1c3230', far: '#152726', a: '#86435e', b: '#935a72', c: '#6f6c33', leaf: '#1f4a3f', line: '#2f5b56' },
  },
  city: {
    light: { sky: '#f9f9fe', far: '#d6d9e7', a: '#c4c8dc', b: '#f0a9d8', c: '#93d3e4', leaf: '#cbb9ef', line: '#b0b6ce' },
    dark: { sky: '#1f2440', far: '#151929', a: '#20263f', b: '#9a3088', c: '#1e738a', leaf: '#5544a0', line: '#353e68' },
  },
  ink: {
    light: { sky: '#f7f7f7', far: '#e2e2e2', a: '#c4c4c4', b: '#d6d6d6', c: '#e0a39a', leaf: '#b2b2b2', line: '#c0c0c0' },
    dark: { sky: '#1a1a1a', far: '#1c1c1c', a: '#3a3a3a', b: '#2c2c2c', c: '#84423a', leaf: '#454545', line: '#383838' },
  },
}

/** Numbers that look strewn and are the same each time. */
const strew = (seed: number) => {
  let s = seed
  return (from: number, to: number) => {
    s = (s * 16807) % 2147483647
    return Math.round((from + ((s % 10007) / 10007) * (to - from)) * 10) / 10
  }
}
const times = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i))

type Pen = {
  /** An endless movement: its keyframes, how long one round takes, and where in it this one stands. */
  move: (name: string, secs: number, phase?: number, how?: string) => string
  /** What falls, flies or floats over the scene; a person can have it left out. */
  loose: (body: string) => string
}
/** `loose` names what falls or flies in it. */
type Scene = { loose: string; frames: string; calm: (p: Pen) => string; stir: (p: Pen) => string; crop: string; sayFrames: string; say: (t: Once) => string }
/** How one part of a message's arrival plays: its keyframes, when it starts, and what else its style sets. At rest it is unseen. */
type Once = (name: string, delay: number, more?: string) => string

// A corner's art keeps to its corner whatever the window's shape.
const corner = (at: string, w: number, h: number, share: number, body: string) =>
  `<svg x="${at.startsWith('xMin') ? 0 : 100 - share}%" y="${at.endsWith('YMin') ? 0 : 100 - share}%" width="${share}%" height="${share}%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${at} meet" overflow="visible">${body}</svg>`
const sheet = (body: string) => `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">${body}</svg>`
// One thing on its way: it stands at (x, y) when nothing moves, and the movement sets its own place in the column of x.
const mover = (x: number, y: number, move: string, body: string) => `<g transform="translate(${x} 0)"><g transform="translate(0 ${y})" ${move}>${body}</g></g>`

const put = (x: number, y: number, move: string, body: string) => `<g transform="translate(${x} ${y})"><g ${move}>${body}</g></g>`

const PETAL = 'M0 0C-9 -7 -9 -19 -3 -24L0 -20L3 -24C9 -19 9 -7 0 0Z'
const blossom = (x: number, y: number, s: number, turn: number, tone = 'b') =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${times(5, i => `<path d="${PETAL}" class="${tone}" transform="rotate(${i * 72})"/>`).join('')}<circle r="4" class="c"/></g>`
const floret = (x: number, y: number, s: number, turn: number, tone: string) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" ><circle r="7" pathLength="4" stroke-width="13.5" class="dots ${tone}s"/><circle r="2.4" class="sky"/></g>`

const cherry: Scene = {
  loose: 'Falling petals',
  crop: '980 0 620 413',
  frames:
    '@keyframes fall{from{transform:translate(110px,-60px)}to{transform:translate(-190px,1080px)}}@keyframes turn{from{transform:rotate(-50deg) scaleX(1)}50%{transform:rotate(40deg) scaleX(.45)}to{transform:rotate(130deg) scaleX(1)}}' +
    '@keyframes sway{from{transform:rotate(-1.1deg)}to{transform:rotate(1.3deg)}}@keyframes gust{from{transform:translate(900px,-60px) rotate(0)}40%{transform:translate(120px,70px) rotate(260deg)}to{transform:translate(-1000px,-20px) rotate(620deg)}}',
  calm: p => {
    const r = strew(11)
    const spots = [[90, 118, 1.3], [142, 96, 1], [188, 128, 1.5], [236, 92, 1.1], [262, 142, 1.25], [312, 104, 1.6], [352, 150, 1.2], [392, 96, 1.35], [428, 152, 1.65], [470, 108, 1.2], [500, 168, 1.4], [540, 118, 1.5], [330, 214, 1.2], [368, 246, 1.45], [404, 282, 1.1], [446, 238, 1.3], [222, 190, 1], [560, 206, 1.25], [60, 146, 0.9]] as const
    return (
      corner('xMaxYMin', 620, 420, 62, `<circle cx="430" cy="150" r="128" class="sky"/><g style="transform-origin:620px 60px;${p.move('sway', 9, 0, 'ease-in-out infinite alternate')}"><path d="M640 66C560 92 500 128 420 130C330 132 250 108 150 116C110 120 70 132 40 152M452 130C430 190 400 240 392 300M560 96C556 150 566 190 580 230M262 114C240 150 226 176 214 206" class="branch"/>${spots.map(([x, y, s], i) => blossom(x, y, s, i * 31, i % 3 ? 'b' : 'a')).join('')}</g>`) +
      p.loose(sheet(times(20, i => mover(r(80, 1680), r(60, 940), `style="${p.move('fall', r(20, 34), r(0, 34))}"`, `<path d="${PETAL}" class="${i % 2 ? 'a' : 'b'}" style="${p.move('turn', r(5, 9), r(0, 9), 'ease-in-out infinite alternate')}"/>`)).join('')))
    )
  },
  stir: p => {
    const r = strew(29)
    return sheet(times(64, i => mover(r(250, 1350), r(40, 960), `style="${p.move('gust', r(5, 8), r(0, 8), 'cubic-bezier(.4,.2,.5,.9) infinite')}"`, `<g transform="translate(0 ${r(40, 960)}) scale(${r(0.9, 1.6)})"><path d="${PETAL}" class="${i % 3 ? 'a' : 'c'}"/></g>`)).join(''))
  },
  sayFrames: '@keyframes y{from{transform:scale(0) rotate(-100deg);opacity:0}25%{transform:scale(1) rotate(0);opacity:1}70%{opacity:1}to{transform:scale(1) rotate(25deg);opacity:0}}@keyframes yp{from{transform:translate(0,0) rotate(0);opacity:0}20%{opacity:1}to{transform:translate(210px,22px) rotate(300deg);opacity:0}}',
  say: t => times(3, i => put([26, 66, 100][i]!, [26, 14, 36][i]!, t('y', i * 0.14), blossom(0, 0, [1.05, 0.7, 0.55][i]!, 0, i ? 'b' : 'a'))).join('') + times(7, i => put(70 + i * 50, 12 + (i % 3) * 9, t('yp', 0.25 + i * 0.07), `<path d="${PETAL}" class="${i % 2 ? 'a' : 'c'}" transform="scale(.62)"/>`)).join(''),
}

const hydrangea: Scene = {
  loose: 'Rain',
  crop: '0 560 660 440',
  frames:
    '@keyframes rain{from{transform:translate(60px,-80px)}to{transform:translate(-110px,1060px)}}@keyframes ring{from{transform:scale(.1);opacity:.9}to{transform:scale(1);opacity:0}}@keyframes nod{from{transform:rotate(-1.4deg)}to{transform:rotate(1.4deg)}}',
  calm: p => {
    const r = strew(5)
    const head = (x: number, y: number, size: number, tones: string[], secs: number) => {
      const q = strew(x + y)
      // Florets on a spiral fill the head evenly.
      const n = 34
      return `<g style="transform-origin:${x}px ${y + 190}px;${p.move('nod', secs, x % 7, 'ease-in-out infinite alternate')}"><path d="M${x} ${y}Q${x - 14} ${y + 90} ${x + 4} ${y + 220}" class="stem"/><path d="M${x - 6} ${y + 84}C${x - 70} ${y + 40} ${x - 130} ${y + 70} ${x - 150} ${y + 120}C${x - 90} ${y + 134} ${x - 40} ${y + 126} ${x - 6} ${y + 84}ZM${x + 4} ${y + 104}C${x + 60} ${y + 56} ${x + 116} ${y + 74} ${x + 140} ${y + 116}C${x + 90} ${y + 146} ${x + 40} ${y + 140} ${x + 4} ${y + 104}Z" class="leaf"/>${times(n, i => {
        const [d, a] = [Math.sqrt((n - i) / n) * size, (n - i) * 2.4]
        return floret(Math.round(x + d * Math.cos(a)), Math.round(y + d * 0.82 * Math.sin(a)), q(1, 1.45), q(0, 90), tones[i % tones.length]!)
      }).join('')}</g>`
    }
    const ring = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y})"><ellipse rx="${s}" ry="${s * 0.26}" class="ring" style="${p.move('ring', r(4, 6.5), r(0, 6), 'ease-out infinite')}"/></g>`
    return (
      p.loose(sheet(times(26, () => mover(r(0, 1700), r(0, 900), `style="${p.move('rain', r(2.2, 3.6), r(0, 3.6))}"`, `<path d="M0 0L-7 ${r(34, 60)}" class="drop"/>`)).join('') + times(12, () => ring(r(500, 1560), r(850, 985), r(50, 100))).join(''))) +
      corner('xMinYMax', 640, 420, 58, head(150, 215, 96, ['a', 'a', 'b'], 8) + head(350, 285, 78, ['b', 'c', 'b'], 10) + head(40, 330, 70, ['c', 'b', 'a'], 9)) +
      corner('xMaxYMax', 420, 300, 34, head(300, 170, 80, ['b', 'a', 'a'], 9.5))
    )
  },
  stir: p => {
    const r = strew(41)
    return sheet(
      times(64, () => mover(r(0, 1720), r(0, 900), `style="${p.move('rain', r(1.1, 1.7), r(0, 1.7))}"`, `<path d="M0 0L-11 ${r(60, 110)}" class="drop"/>`)).join('') +
        times(18, () => `<g transform="translate(${r(60, 1560)} ${r(800, 985)})"><ellipse rx="110" ry="28" class="ring" style="${p.move('ring', r(1.8, 2.8), r(0, 2.8), 'ease-out infinite')}"/></g>`).join(''),
    )
  },
  sayFrames: '@keyframes y{from{transform:translateY(-34px);opacity:0}30%{opacity:1;transform:translateY(0)}34%{opacity:0}to{opacity:0}}@keyframes yr{from{transform:scale(.05);opacity:0}30%{transform:scale(.05);opacity:1}to{transform:scale(1);opacity:0}}',
  say: t => [30, 170, 300, 450].map((x, i) => put(x, 34, t('y', i * 0.16), '<path d="M0 4C-7 -4 -4 -10 0 -18C4 -10 7 -4 0 4Z" class="a"/>') + put(x, 38, t('yr', i * 0.16), '<ellipse rx="84" ry="15" class="ring"/><ellipse rx="46" ry="8" class="ring"/>')).join(''),
}

const wisteria: Scene = {
  loose: 'Drifting pollen',
  crop: '0 0 660 440',
  frames:
    '@keyframes swing{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}@keyframes mote{from{transform:translate(0,40px);opacity:0}30%{opacity:.9}70%{opacity:.7}to{transform:translate(50px,-190px);opacity:0}}@keyframes rise{from{transform:translate(0,1060px)}50%{transform:translate(90px,480px)}to{transform:translate(-30px,-80px)}}',
  calm: p => {
    const r = strew(17)
    const bunch = (x: number, top: number, n: number) => {
      const q = strew(x + n)
      return `<g style="transform-origin:${x}px ${top}px;${p.move('swing', q(6.5, 10), q(0, 10), 'ease-in-out infinite alternate')}"><path d="M${x} ${top - 40}V${top + n * 19}" class="stem"/>${(['b', 'a', 'c'] as const).map((tone, k) => `<path class="${tone}" d="${times(n, i => {
        if ((i < n * 0.35 ? 0 : i < n * 0.75 ? 1 : 2) !== k) return ''
        const w = Math.round(Math.max(5, 30 * Math.sin(((i + 1.6) / (n + 1.6)) * Math.PI) ** 0.7 * (1 - (i / n) * 0.35)))
        const [half, tip] = [Math.round(w * 0.4), Math.round(w * 0.2)]
        // Two petals, drawn from the stem out and back.
        return `M${x} ${top + i * 19}c${-w} -9 ${-w - 7} 13 ${-half} 17c${half - tip} -5 ${half} -9 ${half} -17zM${x} ${top + 6 + i * 19}c${w} -9 ${w + 7} 13 ${half} 17c${tip - half} -5 ${-half} -9 ${-half} -17z`
      }).join('')}"/>`).join('')}</g>`
    }
    const vine = '<path d="M-40 26C200 66 380 6 640 34S1080 70 1300 26S1560 40 1660 22" class="branch"/>'
    const leaves = times(26, i => `<path d="M0 0C10 -16 34 -18 48 -4C34 8 12 10 0 0Z" class="leaf" transform="translate(${i * 64 - 10} ${r(20, 50)}) rotate(${r(-40, 90)})"/>`).join('')
    const bunches = ([[60, 40, 17], [150, 46, 11], [236, 44, 21], [330, 32, 13], [430, 30, 8], [560, 34, 6], [760, 42, 5], [940, 52, 6], [1110, 52, 8], [1210, 42, 13], [1300, 34, 19], [1390, 32, 12], [1480, 36, 22], [1566, 34, 14]] as const).map(([x, top, n]) => bunch(x, top, n)).join('')
    // Kept to the top whatever the height, as a trellis is.
    return (
      `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMin slice">${vine}${bunches}${leaves}</svg>` +
      p.loose(sheet(times(18, () => `<g transform="translate(${r(40, 1560)} ${r(300, 980)})"><circle r="${r(3, 7)}" class="c" opacity=".5" style="${p.move('mote', r(9, 16), r(0, 16), 'ease-in-out infinite')}"/></g>`).join('')))
    )
  },
  stir: p => {
    const r = strew(53)
    return sheet(times(46, i => mover(r(20, 1580), r(60, 960), `style="${p.move('rise', r(4.5, 8), r(0, 8), 'ease-in infinite')}"`, i % 3 ? `<circle r="${r(4, 10)}" class="c"/><circle r="${r(12, 20)}" class="b" opacity=".35"/>` : '<path d="M0 0C-16 -6 -18 12 -5 16C-2 12 0 8 0 0Z" class="a"/>')).join(''))
  },
  sayFrames: '@keyframes y{from{transform:translateY(-16px) scale(0);opacity:0}30%{transform:translateY(0) scale(1);opacity:1}65%{opacity:1}to{transform:translateY(12px) scale(.8);opacity:0}}@keyframes yv{from{stroke-dashoffset:1;opacity:1}45%{stroke-dashoffset:0;opacity:1}to{stroke-dashoffset:0;opacity:0}}',
  say: t => `<path pathLength="1" d="M0 10C120 -4 240 20 360 8S520 4 600 12" class="stem" stroke-dasharray="1" ${t('yv', 0)}/>` + times(13, i => put(14 + i * 45, 14 + (i % 2) * 3, t('y', 0.1 + i * 0.07), times(3, k => `<circle cx="${k % 2 ? 4 : -3}" cy="${k * 9}" r="${7 - k * 1.7}" class="${['b', 'a', 'c'][k]}"/>`).join(''))).join(''),
}

const marigold: Scene = {
  loose: 'Rising lanterns',
  crop: '0 0 660 440',
  frames:
    '@keyframes lift{from{transform:translate(0,1120px)}25%{transform:translate(26px,820px)}50%{transform:translate(-14px,520px)}75%{transform:translate(24px,210px)}to{transform:translate(0,-140px)}}@keyframes swing{from{transform:rotate(-3.5deg)}to{transform:rotate(3.5deg)}}@keyframes glow{from{opacity:.55}to{opacity:1}}@keyframes ember{from{transform:translate(0,1040px) scale(1.2)}45%{transform:translate(46px,560px) scale(1)}to{transform:translate(-40px,-40px) scale(.2)}}',
  calm: p => {
    const r = strew(23)
    // A marigold head: rings of frilled petals.
    const head = (x: number, y: number, s: number) =>
      `<g transform="translate(${Math.round(x)} ${Math.round(y)}) scale(${s})">${([[17, 13, 'c'], [11, 9, 'a'], [5, 5, 'b']] as const).map(([d, n, tone]) => `<circle r="${d}" pathLength="${n}" stroke-width="12.4" class="dots ${tone}s"/>`).join('')}<circle r="4" class="c"/></g>`
    const swag = (x0: number, x1: number, sag: number, n: number) => times(n + 1, i => {
      const t = i / n
      return head(x0 + (x1 - x0) * t, 10 + sag * 4 * t * (1 - t), 0.86)
    }).join('')
    const drop = (x: number, n: number) => `<g style="transform-origin:${x}px 0;${p.move('swing', r(6, 9), r(0, 9), 'ease-in-out infinite alternate')}"><path d="M${x} 0V${40 + n * 34}" class="stem"/>${times(n, i => head(x, 38 + i * 34, 0.92 - i * 0.05)).join('')}<path d="M${x} ${30 + n * 34}l-15 44M${x} ${30 + n * 34}l-5 50M${x} ${30 + n * 34}l5 50M${x} ${30 + n * 34}l15 44" class="tassel"/></g>`
    const lantern = (s: number) => `<g transform="scale(${s})"><path d="M-30 -34C-40 -10 -34 26 -22 40H22C34 26 40 -10 30 -34C16 -46 -16 -46 -30 -34Z" class="b"/><path d="M-13 -42C-20 -10 -16 24 -9 40H9C16 24 20 -10 13 -42Z" class="sky" style="${p.move('glow', r(2.5, 4), r(0, 4), 'ease-in-out infinite alternate')}"/><path d="M-22 40H22L18 47H-18Z" class="c"/></g>`
    return (
      p.loose(sheet(times(9, i => mover([90, 1510, 260, 1370, 520, 1120, 760, 1580, 20][i]!, r(120, 900), `style="${p.move('lift', r(38, 62), r(0, 62))}"`, lantern(r(0.45, 1.05)))).join(''))) +
      `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMin slice">${swag(-10, 330, 74, 11)}${swag(330, 800, 46, 15)}${swag(800, 1270, 46, 15)}${swag(1270, 1610, 74, 11)}${drop(330, 6)}${drop(1270, 6)}${drop(40, 9)}${drop(1560, 9)}${drop(800, 2)}</svg>`
    )
  },
  stir: p => {
    const r = strew(61)
    return sheet(times(56, i => mover(r(20, 1580), r(80, 960), `style="${p.move('ember', r(2.8, 5.4), r(0, 5.4), 'cubic-bezier(.3,.1,.7,1) infinite')}"`, `<circle r="${r(3, 8)}" class="${i % 2 ? 'a' : 'c'}"/><circle r="${r(10, 18)}" class="b" opacity=".3"/>`)).join(''))
  },
  sayFrames: '@keyframes y{from{transform:translateX(0) scale(.4);opacity:0}15%{opacity:1}to{transform:translateX(74px) scale(.7);opacity:0}}@keyframes yr{from{transform:scale(0);opacity:1}60%{opacity:.8}to{transform:scale(1.2);opacity:0}}',
  say: t => [[34, 1], [300, 0.7]].map(([x, s], k) => `<g transform="translate(${x} 26) scale(${s})"><g ${t('yr', k * 0.2)}><circle r="16" class="b"/></g>${times(9, i => `<g transform="rotate(${i * 40})"><path d="M0 -3L18 0L0 3Z" class="${i % 2 ? 'a' : 'c'}" ${t('y', k * 0.2 + 0.05)}/></g>`).join('')}</g>`).join(''),
}

const pine: Scene = {
  loose: 'Fireflies',
  crop: '0 500 750 500',
  frames:
    '@keyframes mist{from{transform:translateX(-160px)}to{transform:translateX(160px)}}@keyframes fly{from{transform:translate(0,0)}25%{transform:translate(46px,-34px)}50%{transform:translate(88px,10px)}75%{transform:translate(30px,40px)}to{transform:translate(0,0)}}@keyframes wink{from{opacity:.1}to{opacity:1}}@keyframes wake{from{transform:translate(0,1040px)}30%{transform:translate(90px,720px)}60%{transform:translate(-60px,380px)}to{transform:translate(60px,-60px)}}',
  calm: p => {
    const r = strew(37)
    const tree = (x: number, y: number, s: number, tone: string) => `<path transform="translate(${x} ${y}) scale(${s})" class="${tone}" d="M0 -190L22 -140L12 -143L36 -92L20 -97L52 -40L28 -47L64 8H8V34H-8V8H-64L-28 -47L-52 -40L-20 -97L-36 -92L-12 -143L-22 -140Z"/>`
    const row = (n: number, y: number, s: number, tone: string, seed: number) => {
      const q = strew(seed)
      // The middle stays low, for the words and the message box.
      return times(n, i => {
        const x = (i / (n - 1)) * 1680 - 40
        const edge = Math.abs(x - 800) / 840
        return tree(Math.round(x + q(-24, 24)), Math.round(y - edge * edge * 90 + q(-10, 10)), Math.round(s * (0.5 + edge * 0.75) * q(0.85, 1.15) * 100) / 100, tone)
      }).join('')
    }
    const fog = (y: number, h: number, secs: number) => `<path style="${p.move('mist', secs, y % 20, 'ease-in-out infinite alternate')}" class="sky" opacity=".62" d="M-300 ${y}C0 ${y - h} 260 ${y + h * 0.4} 560 ${y - h * 0.3}S1100 ${y - h} 1360 ${y}S1760 ${y - h * 0.4} 1960 ${y}V${y + h}C1500 ${y + h * 1.5} 1100 ${y + h * 0.7} 700 ${y + h * 1.3}S0 ${y + h * 0.8} -300 ${y + h}Z"/>`
    return `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice"><circle cx="1290" cy="230" r="96" class="sky"/><path class="far" d="M-20 760L180 560L320 660L500 610L760 770L1000 690L1190 560L1330 620L1480 510L1640 640V1000H-20Z"/>${fog(720, 60, 34)}<path class="a" d="M-20 850C200 760 420 830 700 880S1200 830 1640 770V1000H-20Z"/>${row(23, 890, 0.85, 'a', 3)}${fog(860, 50, 26)}${row(17, 985, 1.15, 'b', 9)}${fog(975, 34, 21)}${p.loose(times(16, () => `<g transform="translate(${r(30, 1570)} ${r(420, 960)})"><g style="${p.move('fly', r(12, 20), r(0, 20), 'ease-in-out infinite')}"><circle r="${r(3, 5)}" class="c" style="${p.move('wink', r(1.8, 3.4), r(0, 6), 'ease-in-out infinite alternate')}"/></g></g>`).join(''))}</svg>`
  },
  stir: p => {
    const r = strew(71)
    return sheet(times(54, () => mover(r(20, 1580), r(80, 960), `style="${p.move('wake', r(6, 11), r(0, 11), 'ease-in-out infinite')}"`, `<circle r="${r(4, 7)}" class="c"/><circle r="${r(13, 22)}" class="c" opacity=".22"/>`)).join(''))
  },
  sayFrames: '@keyframes y{from{transform:translateX(-90px);opacity:0}35%{opacity:.9}to{transform:translateX(130px);opacity:0}}@keyframes yr{from{transform:translateY(16px);opacity:0}35%{opacity:1}55%{opacity:.4}75%{opacity:1}to{transform:translateY(-18px);opacity:0}}',
  say: t => times(3, i => put(120 + i * 170, 20 + i * 8, t('y', i * 0.18), '<ellipse rx="150" ry="14" class="a" opacity=".7"/><ellipse cx="40" cy="6" rx="110" ry="9" class="sky"/>')).join('') + times(9, i => put(24 + i * 62, 14 + (i % 3) * 13, t('yr', 0.15 + i * 0.06), '<circle r="9" class="c" opacity=".3"/><circle r="3.6" class="c"/>')).join(''),
}

const ink: Scene = {
  loose: 'Swimming koi',
  crop: '960 0 640 427',
  frames:
    '@keyframes swim{from{transform:rotate(0)}to{transform:rotate(-360deg)}}@keyframes tail{from{transform:rotate(-15deg)}to{transform:rotate(15deg)}}@keyframes brush{from{stroke-dashoffset:1}22%{stroke-dashoffset:0}86%{stroke-dashoffset:0;opacity:1}to{stroke-dashoffset:0;opacity:0}}@keyframes bow{from{transform:rotate(-1deg)}to{transform:rotate(1.6deg)}}@keyframes stroke{from{stroke-dashoffset:1;opacity:1}38%{stroke-dashoffset:0;opacity:1}to{stroke-dashoffset:0;opacity:0}}@keyframes blot{from{transform:scale(0);opacity:1}30%{transform:scale(1);opacity:.9}to{transform:scale(1.25);opacity:0}}',
  calm: p => {
    const koi = (s: number, tone: string) =>
      `<g transform="scale(${s})"><g style="transform-origin:0 44px;${p.move('tail', 1.5, s, 'ease-in-out infinite alternate')}"><path d="M0 34C-6 62 -26 78 -30 96C-14 92 -4 84 0 74C4 84 14 92 30 96C26 78 6 62 0 34Z" class="a"/></g><path d="M0 -62C20 -50 24 -14 14 20C10 36 4 46 0 52C-4 46 -10 36 -14 20C-24 -14 -20 -50 0 -62Z" class="a"/><path d="M-19 -20C-40 -14 -48 4 -46 18C-32 12 -22 4 -17 -4ZM19 -20C40 -14 48 4 46 18C32 12 22 4 17 -4Z" class="b"/><path d="M-10 -44C2 -52 12 -42 10 -28C2 -22 -12 -28 -10 -44ZM-12 -4C-2 -14 12 -6 10 8C2 16 -10 12 -12 -4Z" class="${tone}"/></g>`
    const pond = (cx: number, cy: number, radius: number, secs: number, phase: number, fish: string) => `<g transform="translate(${cx} ${cy})"><g style="${p.move('swim', secs, phase)}"><g transform="translate(${radius} 0)">${fish}</g></g></g>`
    const bamboo = (x: number, lean: number, h: number, secs: number) =>
      `<g style="transform-origin:${x}px 640px;${p.move('bow', secs, x % 9, 'ease-in-out infinite alternate')}">${times(Math.floor(h / 100), i => `<path d="M${x + lean * i} ${632 - i * 100}L${x + lean * (i + 0.94)} ${540 - i * 100}" class="cane"/>`).join('')}${times(Math.floor(h / 100) - 1, i => `<path transform="translate(${x + lean * (i + 1)} ${536 - i * 100}) rotate(${i % 2 ? 150 : -8})" class="leaf" d="M0 0C30 -16 74 -14 104 6C70 12 30 14 0 0ZM4 2C24 14 50 36 62 66C36 54 12 30 4 2Z"/>`).join('')}</g>`
    return (
      corner('xMaxYMin', 640, 480, 62, `<path pathLength="1" d="M330 74C224 78 168 170 196 262C226 356 340 392 430 340C520 288 532 168 456 104C424 78 388 66 352 70" class="enso" style="${p.move('brush', 30, 9, 'ease-in-out infinite')}"/>`) +
      p.loose(sheet(pond(1270, 235, 92, 34, 5, koi(0.72, 'c')) + pond(1240, 760, 190, 58, 20, koi(0.95, 'c')) + pond(1240, 760, 120, 46, 40, koi(0.7, 'leaf')))) +
      corner('xMinYMax', 460, 640, 66, bamboo(60, 7, 620, 9) + bamboo(130, 12, 480, 11) + bamboo(20, 3, 400, 8))
    )
  },
  stir: p => {
    const r = strew(83)
    const strokes = ['M80 300C420 160 700 380 1080 220S1460 200 1560 300', 'M1540 520C1200 420 980 640 620 520S200 460 60 560', 'M120 820C360 700 640 900 900 780S1320 740 1540 840', 'M60 640C420 560 760 660 1100 610S1420 560 1570 640', 'M1500 130C1200 60 900 200 560 110S240 90 90 170']
    return sheet(
      strokes.map((d, i) => `<path pathLength="1" d="${d}" class="sweep" stroke-width="${[26, 18, 30, 14, 20][i]}" style="${p.move('stroke', 5.5, i * 1.1, 'ease-in-out infinite')}"/>${times(3, k => `<path pathLength="1" d="${d}" transform="translate(${(k - 1) * 9} ${26 + k * 9})" class="sweep" stroke-width="${5 - k * 1.4}" style="${p.move('stroke', 5.5, i * 1.1 - k * 0.07 + 5.5, 'ease-in-out infinite')}"/>`).join('')}`).join('') +
        times(22, i => `<g transform="translate(${r(40, 1560)} ${r(60, 940)})"><circle r="${r(6, 26)}" class="${i % 5 ? 'b' : 'c'}" style="${p.move('blot', r(3, 5), r(0, 5), 'ease-out infinite')}"/></g>`).join(''),
    )
  },
  sayFrames: '@keyframes y{from{stroke-dashoffset:1;opacity:1}40%{stroke-dashoffset:0;opacity:1}to{stroke-dashoffset:0;opacity:0}}',
  say: t => [[0, 26], [17, 5], [23, 3], [-18, 4]].map(([y, w], i) => `<path pathLength="1" d="M6 30C120 14 260 40 400 24S560 20 610 30" transform="translate(0 ${y})" class="sweep" stroke-width="${w}" ${t('y', i * 0.06)}/>`).join(''),
}

const LEAF = 'M0 26V12C-6 15 -11 14 -15 16L-13 10L-25 7L-20 2L-28 -7L-18 -6L-17 -12L-9 -5L-11 -20L-5 -17L0 -28L5 -17L11 -20L9 -5L17 -12L18 -6L28 -7L20 2L25 7L13 10L15 16C11 14 6 15 0 12Z'
const maple: Scene = {
  loose: 'Flying leaves',
  crop: '0 0 600 400',
  frames:
    '@keyframes drop{from{transform:translate(-60px,-70px)}25%{transform:translate(50px,220px)}50%{transform:translate(-40px,500px)}75%{transform:translate(70px,790px)}to{transform:translate(-20px,1080px)}}@keyframes spin{from{transform:rotate(-60deg) scaleY(1)}50%{transform:rotate(80deg) scaleY(.4)}to{transform:rotate(200deg) scaleY(1)}}@keyframes sway{from{transform:rotate(-1deg)}to{transform:rotate(1.2deg)}}@keyframes whirl{from{transform:rotate(0)}to{transform:rotate(360deg)}}',
  calm: p => {
    const r = strew(19)
    const leaf = (x: number, y: number, s: number, turn: number, tone: string) => `<path d="${LEAF}" class="${tone}" transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"/>`
    const tones = ['a', 'b', 'c', 'a']
    const spots = [[70, 60], [120, 112], [60, 150], [172, 70], [214, 128], [150, 176], [262, 84], [300, 146], [246, 190], [346, 96], [392, 152], [430, 104], [466, 160], [508, 122], [90, 216], [40, 262], [130, 268], [70, 326], [330, 52], [208, 36], [424, 48], [20, 100], [190, 232], [36, 392]] as const
    return (
      corner('xMinYMin', 620, 460, 60, `<g style="transform-origin:0 60px;${p.move('sway', 10, 0, 'ease-in-out infinite alternate')}"><path d="M-20 80C120 60 260 110 400 96S500 120 540 130M-20 120C40 180 60 260 44 400M180 78C200 140 180 190 196 240M60 170C100 210 120 240 134 280" class="branch"/>${spots.map(([x, y], i) => leaf(x, y, r(0.95, 1.6), r(120, 240), tones[i % 4]!)).join('')}</g>`) +
      sheet(
        p.loose(times(16, i => mover(r(60, 1560), r(60, 900), `style="${p.move('drop', r(20, 32), r(0, 32), 'ease-in-out infinite')}"`, `<g style="${p.move('spin', r(5, 9), r(0, 9), 'ease-in-out infinite alternate')}">${leaf(0, 0, r(0.5, 0.95), 0, tones[i % 4]!)}</g>`)).join('')) +
          times(30, i => leaf(i * 56 + r(-20, 20), r(968, 1000), r(0.7, 1.2), r(0, 360), tones[i % 4]!)).join(''),
      )
    )
  },
  // A whirlwind: each leaf rides a ring of its own round the middle.
  stir: p => {
    const r = strew(47)
    return sheet(times(44, i => `<g transform="translate(800 ${r(380, 620)}) scale(1 .55)"><g style="${p.move('whirl', r(5, 10), r(0, 10))}"><path d="${LEAF}" class="${['a', 'c', 'b'][i % 3]}" transform="translate(${r(300, 860)} 0) rotate(${r(0, 360)}) scale(${r(0.7, 1.4)})"/></g></g>`).join(''))
  },
  sayFrames: '@keyframes y{from{transform:translate(-40px,-14px) rotate(-80deg);opacity:0}25%{opacity:1}50%{transform:translate(70px,16px) rotate(90deg)}to{transform:translate(200px,-4px) rotate(290deg);opacity:0}}',
  say: t => times(5, i => put(20 + i * 86, 24, t('y', i * 0.13), `<path d="${LEAF}" class="${['c', 'a', 'b'][i % 3]}" transform="scale(${0.75 - i * 0.07})"/>`)).join(''),
}

const FLAKE = 'M0 -12V12M-10.4 -6L10.4 6M-10.4 6L10.4 -6M-3 -10L0 -7L3 -10M-3 10L0 7L3 10M-10 -2L-6 -3.5L-7 -8M10 2L6 3.5L7 8M-10 2L-6 3.5L-7 8M10 -2L6 -3.5L7 -8'
const snow: Scene = {
  loose: 'Falling snow',
  crop: '960 590 610 407',
  frames:
    '@keyframes flurry{from{transform:translate(30px,-60px)}30%{transform:translate(-30px,280px)}65%{transform:translate(36px,680px)}to{transform:translate(-20px,1070px)}}@keyframes turn{to{transform:rotate(360deg)}}@keyframes storm{from{transform:translate(1000px,-160px)}to{transform:translate(-1000px,240px)}}@keyframes nod{from{transform:rotate(-.8deg)}to{transform:rotate(.9deg)}}',
  calm: p => {
    const r = strew(31)
    const flower = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})">${times(6, i => `<circle cx="0" cy="-15" r="15" class="c" transform="rotate(${i * 60})"/>`).join('')}<circle r="17" class="far" opacity=".35"/><circle r="8" class="b"/><path d="M-22 -24C-14 -40 16 -40 24 -22C10 -28 -8 -28 -22 -24Z" class="sky"/></g>`
    const leaf = (x: number, y: number, turn: number) => `<path d="M0 0C14 -22 46 -24 66 0C46 18 16 18 0 0Z" class="leaf" transform="translate(${x} ${y}) rotate(${turn})"/>`
    return (
      sheet(
        `<path class="far" d="M-20 880C240 800 480 900 780 910S1300 820 1640 860V1000H-20Z"/>` +
          p.loose(times(36, i => mover(r(20, 1580), r(30, 940), `style="${p.move('flurry', r(18, 36), r(0, 36))}"`, i % 3 ? `<circle r="${r(3, 7)}" class="${i % 2 ? 'sky' : 'a'}"/>` : `<path d="${FLAKE}" class="flake" transform="scale(${r(0.7, 1.5)})" />`)).join('')) +
          '<path class="sky" d="M-20 950C300 880 620 960 900 962S1360 900 1640 930V1000H-20Z"/>',
      ) +
      corner('xMaxYMax', 620, 440, 56, `<g style="transform-origin:420px 440px;${p.move('nod', 9, 0, 'ease-in-out infinite alternate')}"><path d="M430 450C420 340 380 280 300 220M424 380C480 300 500 240 560 190M410 330C360 330 300 340 240 350" class="branch"/>${([[300, 220, 190], [306, 226, 60], [340, 262, -30], [372, 292, 170], [470, 306, -20], [500, 262, 190], [560, 190, -60], [540, 214, 20], [300, 342, 200], [330, 338, 40], [240, 350, 150], [420, 380, 10], [414, 400, 190], [450, 330, 200]] as const).map(l => leaf(l[0], l[1], l[2])).join('')}${flower(296, 206, 1.7)}${flower(548, 176, 1.9)}${flower(236, 350, 1.4)}${flower(432, 306, 2.1)}</g>`) +
      sheet('<path class="sky" d="M900 1000C1100 950 1300 946 1640 960V1000Z"/>')
    )
  },
  stir: p => {
    const r = strew(59)
    return sheet(times(70, i => mover(r(300, 1300), r(20, 960), `style="${p.move('storm', r(2.6, 5), r(0, 5))}"`, i % 4 ? `<circle cy="${r(-20, 20)}" r="${r(3, 8)}" class="${i % 2 ? 'sky' : 'a'}"/>` : `<g style="${p.move('turn', r(2, 4))}"><path d="${FLAKE}" class="flake" transform="scale(${r(1.2, 2.2)})"/></g>`)).join(''))
  },
  sayFrames: '@keyframes y{from{transform:scale(0) rotate(-70deg);opacity:0}30%{transform:scale(1) rotate(0);opacity:1}65%{opacity:1}to{transform:scale(1.1) rotate(35deg);opacity:0}}',
  say: t => times(9, i => put(16 + i * 58, [22, 38, 14][i % 3]!, t('y', i * 0.09), `<path d="${FLAKE}" class="flake" transform="scale(${[1.6, 1, 1.3][i % 3]})"/>`)).join(''),
}

const LOTUS = 'M0 0C-14 -12 -11 -32 0 -44C11 -32 14 -12 0 0Z'
const lotusFlower = (s: number) => `<g transform="scale(${s})">${[-74, 74, -50, 50, -26, 26, 0].map((a, i) => `<path d="${LOTUS}" class="${i % 4 < 2 ? 'a' : 'b'}" transform="rotate(${a})"/>`).join('')}<path d="${LOTUS}" class="a" transform="rotate(-14) scale(.7)"/><path d="${LOTUS}" class="a" transform="rotate(14) scale(.7)"/></g>`
const lotus: Scene = {
  loose: 'Dragonflies',
  crop: '0 590 610 407',
  frames:
    '@keyframes bob{from{transform:translateY(5px) rotate(-1.5deg)}to{transform:translateY(-5px) rotate(1.5deg)}}@keyframes ring{from{transform:scale(.1);opacity:.9}to{transform:scale(1);opacity:0}}@keyframes glide{from{transform:translate(-500px,40px)}20%{transform:translate(-120px,-40px)}35%{transform:translate(-90px,-30px)}65%{transform:translate(420px,50px)}75%{transform:translate(440px,40px)}to{transform:translate(1500px,-60px)}}@keyframes flap{from{transform:scaleY(1)}to{transform:scaleY(.35)}}@keyframes float{from{transform:translate(0,1060px) rotate(-30deg)}50%{transform:translate(100px,500px) rotate(80deg)}to{transform:translate(-40px,-80px) rotate(200deg)}}',
  calm: p => {
    const r = strew(43)
    const pad = (x: number, y: number, w: number) => `<path class="leaf" transform="translate(${x} ${y}) scale(${w} ${w * 0.32})" d="M0 0L.94 -.34A1 1 0 1 0 1 .06Z"/>`
    const bloom = (x: number, y: number, s: number, secs: number) => `<g transform="translate(${x} ${y})"><g style="${p.move('bob', secs, x % 9, 'ease-in-out infinite alternate')}">${lotusFlower(s)}</g></g>`
    const fly = (x: number, y: number, s: number, secs: number) => `<g transform="translate(${x} ${y})"><g style="${p.move('glide', secs, x % 40, 'ease-in-out infinite')}"><g transform="scale(${s})"><g style="${p.move('flap', 0.7, 0, 'ease-in-out infinite alternate')}"><path d="M4 0C-6 -26 -16 -34 -22 -30C-24 -20 -10 -6 4 0ZM8 0C10 -26 4 -40 -4 -38C-8 -26 0 -8 8 0ZM4 0C-6 26 -16 34 -22 30C-24 20 -10 6 4 0ZM8 0C10 26 4 40 -4 38C-8 26 0 8 8 0Z" class="line"/></g><path d="M20 0C16 -5 8 -4 2 -2L-44 -1V1L2 2C8 4 16 5 20 0Z" class="leaf"/></g></g></g>`
    return (
      sheet(`<path class="far" d="M-20 800C400 770 1100 790 1640 760V1000H-20Z"/>${times(9, () => `<g transform="translate(${r(560, 1240)} ${r(830, 980)})"><ellipse rx="${r(60, 110)}" ry="${r(14, 24)}" class="ring" style="${p.move('ring', r(5, 8), r(0, 8), 'ease-out infinite')}"/></g>`).join('')}${p.loose(fly(300, 240, 1.1, 34) + fly(700, 560, 0.8, 47))}`) +
      corner('xMinYMax', 640, 420, 58, pad(70, 390, 130) + pad(330, 372, 118) + pad(200, 300, 90) + pad(500, 404, 80) + pad(430, 306, 56) + bloom(150, 292, 2.3, 6) + bloom(352, 366, 1.9, 7.5) + bloom(30, 384, 1.5, 6.8)) +
      corner('xMaxYMax', 520, 340, 42, pad(400, 300, 130) + pad(210, 316, 90) + pad(330, 226, 70) + bloom(410, 292, 2.1, 7) + bloom(236, 312, 1.3, 6.2))
    )
  },
  stir: p => {
    const r = strew(67)
    return sheet(
      times(16, () => `<g transform="translate(${r(60, 1540)} ${r(120, 980)})"><ellipse rx="150" ry="40" class="ring" style="${p.move('ring', r(2.4, 4), r(0, 4), 'ease-out infinite')}"/></g>`).join('') +
        times(32, i => mover(r(20, 1580), r(60, 960), `style="${p.move('float', r(5, 9), r(0, 9), 'ease-in-out infinite')}"`, `<path d="${LOTUS}" class="${i % 2 ? 'a' : 'b'}" transform="scale(${r(0.6, 1.1)})"/>`)).join(''),
    )
  },
  sayFrames: '@keyframes y{from{transform:rotate(0) scale(.3);opacity:0}40%{transform:rotate(var(--r)) scale(1);opacity:1}70%{opacity:1}to{transform:rotate(var(--r)) scale(1);opacity:0}}@keyframes yr{from{transform:scale(.1);opacity:1}to{transform:scale(1);opacity:0}}',
  say: t => [[44, 1], [300, 0.7]].map(([x, s], k) => `<g transform="translate(${x} 46) scale(${s})">${[-64, 64, -34, 34, 0].map((a, i) => `<path d="${LOTUS}" class="${i < 2 ? 'a' : 'b'}" ${t('y', k * 0.25 + 0.1, `--r:${a}deg`)}/>`).join('')}<ellipse rx="150" ry="12" class="ring" ${t('yr', k * 0.25)}/></g>`).join(''),
}

const city: Scene = {
  loose: 'Passing lights',
  crop: '0 560 660 440',
  frames:
    '@keyframes wink{from{opacity:.25}60%{opacity:.35}to{opacity:1}}@keyframes ride{from{transform:translateX(-700px)}to{transform:translateX(2300px)}}@keyframes data{from{transform:translateY(-260px)}to{transform:translateY(1060px)}}@keyframes hum{from{opacity:.6}to{opacity:1}}',
  calm: p => {
    const r = strew(73)
    // Towers stand tall at the sides and leave the middle open.
    const row = (n: number, base: number, tall: number, tone: string, lit: number) => times(n, i => {
      const w = 1640 / n
      const x = Math.round(i * w - 20)
      const edge = Math.abs(x + w / 2 - 800) / 820
      const h = Math.round(tall * (0.22 + edge * 0.78) * r(0.7, 1.1))
      const roof = i % 3 === 0 ? `<path d="M${x + w / 2} ${base - h}v-34" class="mast"/>` : ''
      const windows = edge > 0.3 ? times(lit, () => `<rect x="${Math.round(x + r(10, w - 20))}" y="${Math.round(base - h + r(14, h * 0.7))}" width="9" height="13" class="${['b', 'c', 'leaf'][Math.floor(r(0, 2.9))]}" style="${p.move('wink', r(3, 7), r(0, 7), 'ease-in-out infinite alternate')}"/>`).join('') : ''
      return `${roof}<rect x="${x}" y="${base - h}" width="${Math.round(w - 5)}" height="${h + 20}" class="${tone}"/>${windows}`
    }).join('')
    const sign = (x: number, y: number, h: number, tone: string, secs: number) => `<g style="${p.move('hum', secs, x % 5, 'ease-in-out infinite alternate')}"><rect x="${x}" y="${y}" width="26" height="${h}" rx="5" class="${tone}"/>${times(Math.floor(h / 26), i => `<path d="M${x + 7} ${y + 12 + i * 25}h12M${x + 13} ${y + 8 + i * 25}v12" class="mark"/>`).join('')}</g>`
    const ride = (y: number, secs: number, tone: string) => `<g style="${p.move('ride', secs, y % 13)}"><rect y="${y}" width="360" height="5" rx="2.5" class="${tone}" opacity=".45"/><rect x="270" y="${y}" width="90" height="5" rx="2.5" class="${tone}"/></g>`
    return `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice"><circle cx="1240" cy="210" r="104" class="sky"/><path d="M1130 232H1350M1138 258H1342M1154 284H1326" class="slit"/>${row(19, 960, 470, 'far', 2)}${p.loose(ride(806, 17, 'c'))}${row(13, 1000, 330, 'a', 4)}${sign(92, 720, 130, 'b', 3)}${sign(330, 800, 84, 'c', 4)}${sign(1490, 700, 150, 'c', 3.6)}${sign(1264, 806, 80, 'b', 2.8)}${p.loose(ride(968, 11, 'b') + ride(982, 14, 'c'))}</svg>`
  },
  // Columns of light run down the window.
  stir: p => {
    const r = strew(79)
    return sheet(times(44, i => {
      const x = Math.round(i * 37 + 8)
      const n = Math.round(r(4, 9))
      return mover(x, r(0, 800), `style="${p.move('data', r(2.4, 5.2), r(0, 5.2))}"`, times(n, k => `<rect y="${k * 24}" width="${k === n - 1 ? 15 : 11}" height="16" class="${i % 3 ? 'c' : 'b'}" opacity="${(0.2 + (0.8 * k) / n).toFixed(2)}"/>`).join(''))
    }).join(''))
  },
  sayFrames: '@keyframes y{from{transform:scaleY(0);opacity:0}25%{transform:scaleY(1);opacity:1}55%{transform:scaleY(.5);opacity:.8}to{transform:scaleY(0);opacity:0}}@keyframes yr{from{transform:translateX(-140px);opacity:0}15%{opacity:1}to{transform:translateX(600px);opacity:0}}',
  say: t => times(20, i => put(i * 30 + 4, 28, t('y', i * 0.05), `<rect y="-${[16, 9, 22, 12][i % 4]}" width="16" height="${[32, 18, 44, 24][i % 4]}" class="${i % 3 ? 'c' : 'b'}"/>`)).join('') + `<rect y="49" width="140" height="4" rx="2" class="b" ${t('yr', 0)}/>`,
}

const SCENES: Record<string, Scene> = { cherry, hydrangea, wisteria, marigold, pine, ink, maple, snow, lotus, city }
export const SCENE_IDS = Object.keys(SCENES)
/** What falls or flies in a scene, in words. */
export const looseName = (id: string) => SCENES[id]?.loose ?? null

const paint = (t: Tones) =>
  `.sky{fill:${t.sky}}.far{fill:${t.far}}.a{fill:${t.a}}.b{fill:${t.b}}.c{fill:${t.c}}.leaf{fill:${t.leaf}}.branch,.stem,.drop,.ring,.tassel,.cane,.enso,.sweep,.flake,.mast{fill:none;stroke:${t.line};stroke-linecap:round;stroke-linejoin:round}.cane{stroke:${t.leaf}}.enso{stroke:${t.a}}.sweep{stroke:${t.a}}.tassel{stroke:${t.c}}.flake{stroke:${t.a}}.line{fill:${t.line}}.slit,.mark{fill:none;stroke:${t.far};stroke-width:7}.mark{stroke:${t.sky};stroke-width:2.6}.dots{fill:none;stroke-linecap:round;stroke-dasharray:0 1}.as{stroke:${t.a}}.bs{stroke:${t.b}}.cs{stroke:${t.c}}`
const WIDTHS = '.branch{stroke-width:9}.stem{stroke-width:4}.drop{stroke-width:2.6}.ring{stroke-width:3}.tassel{stroke-width:4}.cane{stroke-width:17;stroke-linecap:butt}.enso{stroke-width:30;stroke-dasharray:1}.sweep{stroke-dasharray:1}.flake{stroke-width:1.7}.mast{stroke-width:4}'
const STIR = '@keyframes in{from{opacity:0}to{opacity:1}}@keyframes out{from{opacity:1}to{opacity:0}}'
// A picture drawn anew starts its movements over, so each is told how far it has come: `at`, in seconds.
const pen = (at: number, isStill: boolean, hasLoose = true): Pen => ({
  loose: body => (hasLoose ? body : ''),
  move: (name, secs, phase = 0, how = 'linear infinite') => (isStill ? '' : `animation:${name} ${secs}s ${how};animation-delay:-${((at + phase) % (secs * 2)).toFixed(2)}s`),
})

// A moving scene has the whole window painted again, on the processor where there is no strong graphics
// card, and left alone it asks for that as often as the screen can show it. So its parts move in one beat,
// `fps` times a second: every round and every keyframe is cut to that beat, and all step at the same moments.
const NUMBER = /-?\d*\.?\d+/g
/** What stands between two keyframes, `t` of the way; null where they do not say the same things. */
const between = (a: string, b: string, t: number) => {
  // `rotate(0)` to `rotate(9deg)`: the bare nought takes the other's unit.
  const like = (v: string) => v.replace(/(-?\d*\.?\d+)(?:deg|px)?/g, '#')
  if (!a || like(a) !== like(b)) return null
  const from = a.match(NUMBER) ?? []
  let i = 0
  const longer = b.length >= a.length && /deg|px/.test(b) ? b : a
  const to = b.match(NUMBER) ?? []
  return longer.replace(NUMBER, () => String(+(Number(from[i]) + (Number(to[i]) - Number(from[i++])) * t).toFixed(2)))
}
const paced = (svg: string, fps: number) => {
  const frames = new Map<string, [number, string][]>()
  for (const [, name, body] of svg.matchAll(/@keyframes (\w+)\{((?:[^{}]*\{[^{}]*\})*)\}/g)) {
    const stops = [...body!.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, at, set]) => at!.split(',').map((a): [number, string] => [a === 'from' ? 0 : a === 'to' ? 1 : parseFloat(a) / 100, set!]))
    if (!stops.some(([at]) => at === 0)) stops.push([0, ''])
    frames.set(name!, stops.sort((a, b) => a[0] - b[0]))
  }
  const cut = new Map<string, string>()
  const out = svg.replace(/animation:(\w+) ([\d.]+)s ([^;"]*)infinite( alternate)?;animation-delay:-([\d.]+)s/g, (_, name: string, secs: string, how: string, back = '', delay: string) => {
    // Rounds of a few lengths only, so that parts share their keyframes.
    const grain = Number(secs) < 3 ? 0.5 : Number(secs) < 6 ? 1 : 2
    const beats = Math.max(1, Math.round(Number(secs) / grain)) * grain * fps
    const isSwing = Boolean(back) && how.startsWith('ease')
    const id = `${name}${beats}${isSwing ? 'e' : ''}`
    if (!cut.has(id)) {
      // A swing slows towards its ends, told in four even stretches; whatever travels goes evenly.
      const stops = frames.get(name)!.flatMap(([at, set], i, all): [number, string][] => {
        const next = all[i + 1]
        const turns = isSwing && next ? [0.25, 0.5, 0.75].map((j): [number, string | null] => [at + (next[0] - at) * j, between(set, next[1], (1 - Math.cos(Math.PI * j)) / 2)]) : []
        return [[at, set], ...turns.filter((t): t is [number, string] => t[1] !== null)]
      }).map(([at, set]): [number, string] => [Math.round(at * beats), set])
      cut.set(id, `@keyframes ${id}{${stops.map(([at, set], i) => {
        const n = (stops[i + 1]?.[0] ?? at) - at
        return `${+((at / beats) * 100).toFixed(3)}%{${set}${n < 1 ? '' : `;animation-timing-function:steps(${n})`}}`
      }).join('')}}`)
    }
    return `animation:${id} ${beats / fps}s -${+(Math.round(Number(delay) * fps) / fps).toFixed(4)}s infinite${back}`
  })
  // The keyframes as written are left out where a cut set stands for them.
  const used = [...frames.keys()].filter(name => out.includes(`animation:${name} `))
  return out.replace(/@keyframes (\w+)\{(?:[^{}]*\{[^{}]*\})*\}/g, (all, name: string) => (used.includes(name) ? all : '')).replace('</style>', `${[...cut.values()].join('')}</style>`)
}

// Where words stir the window: one side, then the other.
const PLACES = [[20, 190], [900, 470], [60, 760]] as const

/** The whole window's scene; `was` is what it showed before, `fps` how often it is drawn: 12, a little more while stirred, and 0 as often as the screen can. Without `hasLoose` nothing falls or flies, so nothing stirs either. */
export const sceneSvg = (id: string, stir: Stir, at: number, was: Stir = 'calm', fps = 12, hasLoose = true): string | null => {
  const s = SCENES[id]
  const tones = TONES[id]
  if (!s || !tones) return null
  const p = pen(at, false, hasLoose)
  const layer = (isOn: boolean, body: string) => `<g opacity="${isOn ? 1 : 0}" style="animation:${isOn ? 'in 1.6s ease-out' : 'out 2.4s ease-in'} both">${body}</g>`
  const isSaying = stir === 'say' || stir === 'hush' || (stir === 'busy' && was === 'say')
  const extra = !hasLoose ? '' :
    (stir === 'busy' || stir === 'ebb' ? layer(stir === 'busy', s.stir(p)) : '') +
    (isSaying ? layer(stir === 'say', sheet(PLACES.map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(1.15)">${s.say((name, delay, more = '') => `opacity="0" style="animation:${name} 5.4s ease-out infinite;animation-delay:-${((at + i * 1.8 + 5.4 - delay * 2) % 5.4).toFixed(2)}s;${more}"`)}</g>`).join(''))) : '')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><style>${paint(tones.light)}@media (prefers-color-scheme:dark){${paint(tones.dark)}}${WIDTHS}${s.frames}${extra ? STIR : ''}${isSaying ? s.sayFrames : ''}${stir === 'still' ? '*{animation-play-state:paused!important}' : ''}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${s.calm(p)}${extra}</svg>`
  return fps ? paced(svg, fps === 12 && extra ? 16 : fps) : svg
}

/** How long a message's arrival plays, in seconds, with its last part's delay. */
export const ARRIVAL = 3.4
/** What plays once behind a message's first lines as it arrives. */
export const arrivalSvg = (id: string) => {
  const s = SCENES[id]
  const t = TONES[id]
  if (!s || !t) return null
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="56" viewBox="0 0 640 56"><style>${paint(t.light)}@media (prefers-color-scheme:dark){${paint(t.dark)}}${WIDTHS}${s.sayFrames}</style>${s.say((name, delay, more = '') => `opacity="0" style="animation:${name} 2.4s ease-out ${delay.toFixed(2)}s both;${more}"`)}</svg>`, width: 640, height: 56 }
}

/** The scene's best corner in small, by day or by night, with a question and an answer over it. */
export const sceneCard = (id: string, mode: Mode, c: { page: string; card: string; ink: string; quiet: string }, accent: string, scale = 1) => {
  const s = SCENES[id]
  const art = s ? `<svg width="90" height="60" viewBox="${s.crop}" preserveAspectRatio="xMidYMid slice"><svg width="1600" height="1000" viewBox="0 0 1600 1000">${s.calm(pen(0, true))}</svg></svg>` : ''
  const words = s ? '' : `<rect x="8" y="30" width="58" height="3" rx="1.5" fill="${c.ink}"/><rect x="8" y="37" width="44" height="3" rx="1.5" fill="${c.quiet}"/>`
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${90 * scale}" height="${60 * scale}" viewBox="0 0 90 60"><style>${TONES[id] ? paint(TONES[id][mode]) + WIDTHS : ''}</style><rect width="90" height="60" fill="${c.page}"/>${art}${words}<rect x="8" y="47" width="22" height="7" rx="3.5" fill="${accent}"/></svg>`,
    width: 90 * scale,
    height: 60 * scale,
  }
}

/** What stands beside the words that say Claude is at work: a thing from the scene, never at rest. */
export const spriteSvg = (id: string) => {
  const t = TONES[id]
  if (!t) return null
  const parts: Record<string, [string, string]> = {
    cherry: ['@keyframes s{to{transform:rotate(360deg)}}@keyframes d{from{transform:translate(0,-6px);opacity:0}30%{opacity:1}to{transform:translate(-10px,18px);opacity:0}}', `<g transform="translate(13 11)"><g style="animation:s 9s linear infinite">${blossom(0, 0, 0.42, 0, 'a')}</g></g>${[26, 33].map((x, i) => `<g transform="translate(${x} 6)"><g style="animation:d 2.4s ${i * 1.2}s ease-in infinite both"><path d="${PETAL}" class="c" transform="scale(.3)"/></g></g>`).join('')}`],
    hydrangea: ['@keyframes d{from{transform:translateY(-8px);opacity:0}40%{opacity:1}to{transform:translateY(13px);opacity:0}}@keyframes r{from{transform:scale(.1);opacity:1}to{transform:scale(1);opacity:0}}', [9, 20, 31].map((x, i) => `<g transform="translate(${x} 3)"><path d="M0 0C-4 5 -4 9 0 9S4 5 0 0Z" class="c" style="animation:d 1.5s ${i * 0.5}s ease-in infinite both"/></g><g transform="translate(${x} 19)"><ellipse rx="7" ry="2" class="ring" style="stroke-width:1.2;animation:r 1.5s ${0.1 + i * 0.5}s ease-out infinite both"/></g>`).join('')],
    wisteria: ['@keyframes s{from{transform:rotate(-11deg)}to{transform:rotate(11deg)}}', [9, 20, 31].map((x, i) => `<g style="transform-origin:${x}px 0;animation:s 1.7s ${i * -0.5}s ease-in-out infinite alternate">${[0, 1, 2, 3].map(j => `<circle cx="${x}" cy="${3 + j * 4.6}" r="${4.4 - j * 0.9}" class="${j % 2 ? 'a' : 'c'}"/>`).join('')}</g>`).join('')],
    marigold: ['@keyframes s{from{transform:translateY(2.5px)}to{transform:translateY(-2.5px)}}@keyframes g{from{opacity:.4}to{opacity:1}}', [10, 28].map((x, i) => `<g style="animation:s 1.8s ${i * -0.9}s ease-in-out infinite alternate"><path d="M${x - 6} 5C${x - 8} 10 ${x - 6} 15 ${x - 4} 17H${x + 4}C${x + 6} 15 ${x + 8} 10 ${x + 6} 5C${x + 3} 3 ${x - 3} 3 ${x - 6} 5Z" class="c"/><circle cx="${x}" cy="11" r="3.4" class="b" style="animation:g 1.1s ${i * -0.6}s ease-in-out infinite alternate"/></g>`).join('')],
    pine: ['@keyframes f{from{transform:translate(0,3px);opacity:.15}50%{opacity:1}to{transform:translate(4px,-4px);opacity:.15}}', `<path d="M9 1L14 9H12L17 16H10V20H8V16H1L6 9H4Z" class="leaf"/>${[21, 28, 35].map((x, i) => `<circle cx="${x}" cy="${[12, 7, 14][i]}" r="2.4" class="c" style="animation:f 2s ${i * -0.7}s ease-in-out infinite alternate"/>`).join('')}`],
    ink: ['@keyframes w{from{stroke-dashoffset:1}55%{stroke-dashoffset:0;opacity:1}to{stroke-dashoffset:0;opacity:0}}', '<path pathLength="1" d="M4 13C9 3 14 4 14 11S20 18 24 9S33 4 36 13" class="enso" style="stroke-width:3.4;animation:w 2.6s ease-in-out infinite"/>'],
    maple: ['@keyframes s{from{transform:rotate(-35deg) scaleX(1)}50%{transform:rotate(25deg) scaleX(.4)}to{transform:rotate(60deg) scaleX(1)}}', [11, 29].map((x, i) => `<g transform="translate(${x} 11)"><g style="animation:s 2.2s ${i * -1.1}s ease-in-out infinite alternate"><path d="${LEAF}" class="${i ? 'b' : 'c'}" transform="scale(${i ? 0.26 : 0.36})"/></g></g>`).join('')],
    snow: ['@keyframes s{to{transform:rotate(360deg)}}@keyframes d{from{transform:translateY(-12px)}to{transform:translateY(13px)}}', `<g transform="translate(12 11)"><path d="${FLAKE}" class="flake" style="stroke-width:2;animation:s 7s linear infinite"/></g>${[27, 35].map((x, i) => `<g transform="translate(${x} 11)"><circle r="2.2" class="a" style="animation:d 1.9s ${i * -0.9}s linear infinite"/></g>`).join('')}`],
    lotus: ['@keyframes s{from{transform:scale(.7) translateY(2px)}to{transform:scale(1)}}@keyframes r{from{transform:scale(.2);opacity:1}to{transform:scale(1);opacity:0}}', `<g transform="translate(20 18)"><ellipse rx="19" ry="3" class="ring" style="stroke-width:1.3;animation:r 1.8s ease-out infinite"/><g style="animation:s 1.8s ease-in-out infinite alternate">${lotusFlower(0.36)}</g></g>`],
    city: ['@keyframes s{from{transform:scaleY(.25)}to{transform:scaleY(1)}}', times(6, i => `<g transform="translate(${3 + i * 6} 20)"><rect y="-${[12, 17, 9, 15, 18, 10][i]}" width="4" height="${[12, 17, 9, 15, 18, 10][i]}" class="${i % 2 ? 'c' : 'b'}" style="animation:s ${[0.9, 1.2, 0.8, 1.1, 1, 1.3][i]}s ${i * -0.3}s ease-in-out infinite alternate"/></g>`).join('')],
  }
  const [frames, body] = parts[id]!
  // At its full tone: nothing is read over it.
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="22" viewBox="0 0 40 22"><style>${paint(t.light)}@media (prefers-color-scheme:dark){${paint(t.dark)}}.enso{stroke-dasharray:1}${frames}</style>${body}</svg>`, width: 40, height: 22 }
}

/** The conversation's own rows, shaped to the scene. Colours by name, so that they follow day and night. */
export const STYLES: Record<string, ThemeStyle> = {
  cherry: {
    Heading: { fontFamily: ['serif'] },
    UserMessage: { color: 'text-primary', backgroundColor: 'surface-2', radius: [22, 22, 4, 22], borderColor: 'border-accent', borderWidth: 1, paddingX: 16, paddingY: 10 },
    ToolUse: { backgroundColor: 'surface-1', radius: 12, paddingX: 10 },
  },
  hydrangea: {
    UserMessage: { color: 'text-primary', backgroundColor: 'surface-2', radius: 26, borderColor: 'border-accent', borderWidth: 2, paddingX: 18, paddingY: 10 },
    ToolUse: { backgroundColor: 'surface-1', radius: 16, paddingX: 12 },
  },
  wisteria: {
    Heading: { fontFamily: ['serif'], italic: true },
    UserMessage: { color: 'text-primary', backgroundColor: 'surface-2', radius: [2, 28, 28, 28], borderColor: 'border-accent', borderWidth: 1, paddingX: 18, paddingY: 10 },
    ToolUse: { backgroundColor: 'surface-1', radius: [2, 14, 14, 14], paddingX: 10 },
  },
  marigold: {
    UserMessage: { color: 'text-primary', backgroundColor: 'surface-2', radius: [18, 18, 30, 30], borderColor: 'border-accent', borderWidth: 2, shadow: { y: 2, blur: 10, color: 'border-warning' }, paddingX: 18, paddingY: 10 },
    ToolUse: { backgroundColor: 'surface-1', radius: [8, 8, 16, 16], paddingX: 12 },
  },
  pine: {
    UserMessage: { color: 'text-primary', backgroundColor: 'surface-2', radius: [20, 4, 20, 4], borderColor: 'border-accent', borderWidth: 1, paddingX: 16, paddingY: 10 },
    ToolUse: { backgroundColor: 'surface-1', radius: [12, 3, 12, 3], paddingX: 10 },
  },
  maple: {
    Heading: { fontFamily: ['serif'] },
    UserMessage: { color: 'text-primary', backgroundColor: 'surface-2', radius: [4, 24, 4, 24], borderColor: 'border-accent', borderWidth: 2, paddingX: 18, paddingY: 10 },
    ToolUse: { backgroundColor: 'surface-1', radius: [3, 14, 3, 14], paddingX: 10 },
  },
  snow: {
    UserMessage: { color: 'text-primary', backgroundColor: 'surface-2', radius: 14, borderColor: 'border-stronger', borderWidth: 1, shadow: { y: 3, blur: 12, color: 'border-strong' }, paddingX: 16, paddingY: 10 },
    ToolUse: { backgroundColor: 'surface-1', radius: 10, paddingX: 10 },
  },
  lotus: {
    Heading: { fontFamily: ['serif'] },
    UserMessage: { color: 'text-primary', backgroundColor: 'surface-2', radius: [30, 30, 12, 12], borderColor: 'border-accent', borderWidth: 1, paddingX: 20, paddingY: 10 },
    ToolUse: { backgroundColor: 'surface-1', radius: [16, 16, 6, 6], paddingX: 12 },
  },
  city: {
    Heading: { fontFamily: ['mono'] },
    UserMessage: { color: 'text-primary', backgroundColor: 'surface-2', radius: 3, borderColor: 'border-accent', borderWidth: 1, shadow: { blur: 14, color: 'border-accent' }, paddingX: 16, paddingY: 10 },
    ToolUse: { fontFamily: ['mono'], backgroundColor: 'surface-1', radius: 3, borderColor: 'border-strong', paddingX: 10 },
  },
  ink: {
    Heading: { fontFamily: ['serif'], letterSpacing: 0.4 },
    UserMessage: { color: 'text-primary', backgroundColor: 'surface-2', radius: 1, borderColor: 'text-primary', borderWidth: 1, shadow: { x: 4, y: 4, color: 'border-stronger' }, paddingX: 16, paddingY: 10 },
    ToolUse: { backgroundColor: 'surface-1', radius: 0, borderColor: 'border-strong', paddingX: 10 },
  },
}
