// The festival themes: Japan's year from New Year to Christmas, each a scene like those in scenes.ts,
// with the same rules (the edges hold the art, the tones stay near the page, the middle stays open).
import type { ThemeStyle } from 'claude-code'
import { corner, mover, type Pen, put, type Scene, sheet, strew, times, type Tones } from './pen'

export const FESTIVAL_TONES: Record<string, Record<'light' | 'dark', Tones>> = {
  shogatsu: {
    light: { sky: '#fffaf0', far: '#dbe3f0', a: '#f0a294', b: '#f6d58a', c: '#e27f6c', leaf: '#a9c9a4', line: '#c4a46a' },
    dark: { sky: '#3a2a26', far: '#28314c', a: '#a74239', b: '#7d5e19', c: '#aa4133', leaf: '#3c6648', line: '#7a6138' },
  },
  setsubun: {
    light: { sky: '#f8fbf1', far: '#e2e8cc', a: '#ee9d8e', b: '#e8d095', c: '#97bede', leaf: '#b9cf98', line: '#b8a477' },
    dark: { sky: '#2b2f1e', far: '#2e3521', a: '#a2473b', b: '#766127', c: '#386791', leaf: '#4e6432', line: '#74633d' },
  },
  hina: {
    light: { sky: '#fff6f8', far: '#f8dfe4', a: '#f29aa8', b: '#f8cbd8', c: '#ecc374', leaf: '#bcd6ae', line: '#c29aa0' },
    dark: { sky: '#38222b', far: '#402933', a: '#ac3a55', b: '#914e65', c: '#7f5e1f', leaf: '#486543', line: '#875865' },
  },
  koinobori: {
    light: { sky: '#eef8fe', far: '#d2e9d8', a: '#8fb8e8', b: '#f3a293', c: '#f4d37e', leaf: '#a8d0a0', line: '#93adc4' },
    dark: { sky: '#1c3044', far: '#1c3732', a: '#3364a6', b: '#a3463a', c: '#7c5f18', leaf: '#386745', line: '#466885' },
  },
  tanabata: {
    light: { sky: '#f2f1fc', far: '#dcdcf4', a: '#b4b9ee', b: '#f2b6d2', c: '#efd27c', leaf: '#a6d0ba', line: '#a6a8cc' },
    dark: { sky: '#232650', far: '#262a53', a: '#5259b9', b: '#9b4573', c: '#78601c', leaf: '#306758', line: '#59609e' },
  },
  matsuri: {
    light: { sky: '#fff7ee', far: '#eedfe8', a: '#f4998a', b: '#f8d27e', c: '#90c4d8', leaf: '#c7b4e0', line: '#bd9f98' },
    dark: { sky: '#2e2038', far: '#342541', a: '#ac3e30', b: '#835c11', c: '#256b82', leaf: '#694ea1', line: '#7a5b75' },
  },
  hanabi: {
    light: { sky: '#f3f6fd', far: '#d5def2', a: '#f29cba', b: '#eecb6e', c: '#86c6d0', leaf: '#c0aee8', line: '#9fafd0' },
    dark: { sky: '#161e3a', far: '#1b2341', a: '#a9396f', b: '#7d5e15', c: '#1e6d78', leaf: '#634cb3', line: '#4b5f98' },
  },
  obon: {
    light: { sky: '#f8f5f2', far: '#dbdde6', a: '#f4bd84', b: '#f8d9a0', c: '#e89a76', leaf: '#adc4bc', line: '#a9abb8' },
    dark: { sky: '#202438', far: '#24293f', a: '#8e561f', b: '#7e5e1e', c: '#a4462a', leaf: '#3a5f5a', line: '#576285' },
  },
  tsukimi: {
    light: { sky: '#fdf8e6', far: '#e3e2ee', a: '#f2d884', b: '#f7e8bc', c: '#dfa88c', leaf: '#d2c794', line: '#b8a87e' },
    dark: { sky: '#4a401c', far: '#2a2d4b', a: '#76611a', b: '#756124', c: '#8d553c', leaf: '#645e31', line: '#706443' },
  },
  christmas: {
    light: { sky: '#f8fcfb', far: '#dbe8ea', a: '#ee95a0', b: '#f0d384', c: '#e0828d', leaf: '#96c4a8', line: '#a2b8b8' },
    dark: { sky: '#4f6f7c', far: '#1f3a46', a: '#bc3e52', b: '#86681a', c: '#b63a4e', leaf: '#2a7350', line: '#4a727c' },
  },
}

const ALT = 'ease-in-out infinite alternate'
// The app's side panels cover about a sixth of the window at each side, so a corner's art stands inside them.
const inset: typeof corner = (at, w, h, share, body) => `<svg x="17%" width="66%" height="100%" overflow="visible">${corner(at, w, h, Math.round(share / 0.66), body)}</svg>`
// The band and the prompt cover the bottom third of the middle: a subject stands on their top edge.
const raised: typeof corner = (at, w, h, share, body) => `<svg y="-31%" width="100%" height="100%" overflow="visible">${inset(at, w, h, share, body)}</svg>`
const whole = (body: string, at = 'xMidYMax') => `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="${at} slice">${body}</svg>`
/** A group at its place, swinging or bobbing about a point of its own. */
const sway = (p: Pen, name: string, x: number, y: number, secs: number, phase: number, body: string) => `<g transform="translate(${x} ${y})"><g style="${p.move(name, secs, phase, ALT)}">${body}</g></g>`
const STAR = 'M0 -20L5 -6L20 -6L8 3L13 18L0 9L-13 18L-8 3L-20 -6L-5 -6Z'
const star = (x: number, y: number, s: number, tone = 'b') => `<path d="${STAR}" class="${tone}" transform="translate(${x} ${y}) scale(${s})"/>`
const BLOOM = 'M0 0C-12 -6 -13 -20 -5 -23L0 -18L5 -23C13 -20 12 -6 0 0Z'
const bloom = (x: number, y: number, s: number, tone = 'b') => `<g transform="translate(${x} ${y}) scale(${s})">${times(5, i => `<path d="${BLOOM}" class="${tone}" transform="rotate(${i * 72})"/>`).join('')}<circle r="4" class="c"/></g>`
/** A burst of dots in rings: one firework. */
const burst = (s: number, tone: string, other = 'b') =>
  `<g transform="scale(${s})">${([[100, 22, 11, tone], [68, 16, 10, other], [36, 10, 9, tone]] as const).map(([d, n, w, t]) => `<circle r="${d}" pathLength="${n}" stroke-width="${w}" class="dots ${t}s"/>`).join('')}<circle r="8" class="${other}"/></g>`
const lantern = (p: Pen, tone: string, phase: number) =>
  `<path d="M0 -12V6" class="stem"/><rect x="-18" y="4" width="36" height="9" rx="2" class="line"/><ellipse cy="44" rx="31" ry="34" class="${tone}"/><path d="M-27 28Q0 36 27 28M-31 44Q0 52 31 44M-27 60Q0 68 27 60" class="ring"/><ellipse cy="44" rx="13" ry="22" class="sky" opacity=".6" style="${p.move('glow', 3, phase, ALT)}"/><rect x="-18" y="75" width="36" height="9" rx="2" class="line"/>`
const GLOW = '@keyframes glow{from{opacity:.2}to{opacity:.75}}'
const POP = '@keyframes y{from{transform:scale(0) rotate(-60deg);opacity:0}30%{transform:scale(1) rotate(0);opacity:1}65%{opacity:1}to{transform:scale(1.15) rotate(30deg);opacity:0}}'
const row = (t: Parameters<Scene['say']>[0], n: number, gap: number, body: (i: number) => string, step = 0.1) =>
  times(n, i => put(20 + i * gap, [24, 36, 18][i % 3]!, t('y', i * step), body(i))).join('')
/** Things crossing or filling the window, each going `name`'s way in its own time. */
const many = (p: Pen, seed: number, n: number, name: string, secs: [number, number], body: (i: number, r: ReturnType<typeof strew>) => string, how = 'linear infinite') => {
  const r = strew(seed)
  return times(n, i => mover(r(20, 1580), r(60, 940), `style="${p.move(name, r(...secs), r(0, secs[1]), how)}"`, body(i, r))).join('')
}
const FALL = '@keyframes fall{from{transform:translate(60px,-70px)}to{transform:translate(-60px,1070px)}}'
const RISE = '@keyframes rise{from{transform:translate(0,1080px)}50%{transform:translate(60px,500px)}to{transform:translate(-20px,-90px)}}'
const TURN = '@keyframes turn{to{transform:rotate(360deg)}}'
const spun = (p: Pen, secs: number, body: string) => `<g style="${p.move('turn', secs)}">${body}</g>`

const shogatsu: Scene = {
  loose: 'Flying kites',
  crop: '688 0 640 427',
  frames: '@keyframes ray{to{transform:rotate(360deg)}}@keyframes kite{from{transform:translate(-14px,10px) rotate(-7deg)}to{transform:translate(16px,-16px) rotate(8deg)}}@keyframes nod{from{transform:rotate(-1deg)}to{transform:rotate(1.2deg)}}' + FALL + RISE + TURN,
  calm: p => {
    const kite = (s: number, tone: string) => `<g transform="scale(${s})"><path d="M0 -46L36 0L0 52L-36 0Z" class="${tone}"/><path d="M0 -46V52M-36 0H36" class="ring"/><circle r="12" class="sky"/><path d="M0 52C18 76 -16 92 4 118S-8 160 6 180" class="ring"/><path d="M-8 84l16 -8v16zM-4 130l16 -8v16z" class="b"/></g>`
    const bamboo = (x: number, h: number, w: number) => `<path d="M${x} 640V${640 - h + 40}L${x + w} ${640 - h}V640Z" class="leaf"/><ellipse cx="${x + w / 2}" cy="${640 - h + 22}" rx="${w / 3}" ry="14" class="sky"/><path d="M${x} ${700 - h}h${w}M${x} ${590 - h / 4}h${w}" class="ring"/>`
    const tuft = (x: number, y: number) => times(9, i => `<path d="M${x} ${y}l${(i - 4) * 17} ${-70 + Math.abs(i - 4) * 9}" class="cane" style="stroke-width:6"/>`).join('')
    return (
      inset('xMaxYMin', 640, 440, 58, `<g transform="translate(450 190)"><g style="${p.move('ray', 90)}">${times(18, i => `<path d="M-13 -128L0 -250L13 -128Z" class="b" opacity=".55" transform="rotate(${i * 20})"/>`).join('')}</g><circle r="112" class="a"/><circle r="86" class="c" opacity=".55"/></g>`) +
      whole(`<path class="far" d="M180 1000C440 900 620 740 730 660C772 632 828 632 870 660C980 740 1160 900 1420 1000Z"/><path class="sky" d="M730 660C772 632 828 632 870 660L924 702L884 694L856 726L820 696L792 730L756 694L716 718L676 702Z"/><path class="far" d="M-20 920C260 880 480 940 800 946S1340 890 1640 920V1000H-20Z"/>`) +
      raised('xMinYMax', 460, 640, 46, `<g style="transform-origin:200px 640px;${p.move('nod', 9, 0, ALT)}">${tuft(120, 420)}${tuft(280, 440)}${tuft(200, 350)}${bamboo(120, 330, 46)}${bamboo(180, 430, 52)}${bamboo(248, 270, 44)}<path d="M84 500H328L310 640H102Z" class="c"/><path d="M90 530H322M96 562H318M100 594H314" class="branch" style="stroke-width:6"/>${bloom(110, 494, 2, 'a')}${bloom(318, 498, 1.6, 'a')}</g>`) +
      p.loose(sheet(sway(p, 'kite', 210, 190, 7, 1, kite(1.3, 'c')) + sway(p, 'kite', 430, 120, 9, 4, kite(0.8, 'a')) + sway(p, 'kite', 1340, 520, 8, 2, kite(0.9, 'b'))))
    )
  },
  stir: p => sheet(many(p, 101, 48, 'rise', [4, 8], (i, r) => spun(p, r(3, 6), i % 3 ? `<circle r="${r(9, 17)}" class="b"/><rect x="-4" y="-4" width="8" height="8" class="sky"/>` : bloom(0, 0, r(0.8, 1.3), 'a')))),
  sayFrames: POP,
  say: t => row(t, 8, 72, i => (i % 2 ? bloom(0, 0, 0.7, 'a') : '<circle r="14" class="b"/><rect x="-4" y="-4" width="8" height="8" class="sky"/>')),
}

const setsubun: Scene = {
  loose: 'Flying beans',
  crop: '272 560 660 440',
  frames: '@keyframes peek{from{transform:translate(0,8px) rotate(-4deg)}to{transform:translate(0,-10px) rotate(5deg)}}' + GLOW + FALL + RISE + TURN + '@keyframes toss{from{transform:translate(-800px,260px)}50%{transform:translate(0,-160px)}to{transform:translate(800px,320px)}}',
  calm: p => {
    const bean = (s: number) => `<g transform="scale(${s})"><ellipse rx="13" ry="10" class="b"/><path d="M-6 -2Q0 2 6 -2" class="ring" style="stroke-width:2"/></g>`
    // Two round-faced demons of the plugin's own drawing, more shy than fierce.
    const oni = (tone: string) =>
      `<path d="M-46 -64L-34 -122L-12 -76ZM46 -64L34 -122L12 -76Z" class="b"/><path d="M-84 0C-90 -60 -50 -86 0 -86S90 -60 84 0C90 56 46 92 0 92S-90 56 -84 0Z" class="${tone}"/>${times(7, i => `<circle cx="${(i - 3) * 24}" cy="${-78 + Math.abs(i - 3) * 6}" r="17" class="line"/>`).join('')}<circle cx="-30" cy="-12" r="13" class="sky"/><circle cx="30" cy="-12" r="13" class="sky"/><circle cx="-28" cy="-10" r="5" class="line"/><circle cx="28" cy="-10" r="5" class="line"/><path d="M-48 -38L-16 -28M48 -38L16 -28" class="branch"/><path d="M-38 34Q0 62 38 34Z" class="sky"/><path d="M-24 40l7 15 7 -12zM10 43l7 12 7 -15z" class="${tone}"/>`
    const masu = `<path d="M-90 -40H90L74 70H-74Z" class="b"/><path d="M-90 -40L-60 -72H60L90 -40Z" class="line"/>${times(16, i => `<g transform="translate(${(i % 8) * 18 - 63} ${-50 - (i > 7 ? 12 : 0)})">${bean(0.8)}</g>`).join('')}<path d="M-82 -6H82M-78 30H78" class="ring"/>`
    return (
      whole(`<path class="far" d="M-20 850L110 790H470L600 850V1000H-20ZM1060 870L1180 815H1500L1640 870V1000H1060Z"/><path class="line" d="M90 790H490V806H90ZM1165 815H1515V829H1165Z"/>`) +
      raised('xMinYMax', 640, 420, 52, sway(p, 'peek', 150, 270, 6, 0, `<g transform="scale(1.35)">${oni('a')}</g>`) + sway(p, 'peek', 385, 330, 7, 3, oni('c')) + `<g transform="translate(540 350)">${masu}</g>`) +
      inset('xMaxYMin', 520, 320, 34, `<path d="M520 30C420 70 330 60 220 40M400 62C390 100 360 130 320 140" class="branch"/>${([[230, 46], [290, 70], [350, 54], [412, 62], [470, 44], [322, 138], [368, 112]] as const).map(([x, y], i) => bloom(x, y, 1 + (i % 3) * 0.25, i % 2 ? 'a' : 'sky')).join('')}<g transform="translate(470 120)">${lantern(p, 'b', 2)}</g>`) +
      p.loose(sheet(many(p, 103, 34, 'fall', [9, 17], (_, r) => spun(p, r(2, 5), bean(r(0.8, 1.4))))))
    )
  },
  stir: p => {
    const r = strew(107)
    return sheet(times(60, i => `<g transform="translate(800 ${r(140, 900)})"><g style="${p.move('toss', r(2.4, 4.2), r(0, 4.2))}">${i % 2 ? `<ellipse rx="15" ry="11" class="b"/>` : `<circle r="${r(8, 14)}" class="${i % 4 ? 'a' : 'leaf'}"/>`}</g></g>`).join(''))
  },
  sayFrames: '@keyframes y{from{transform:translate(-70px,20px);opacity:0}20%{opacity:1}45%{transform:translate(0,-18px)}70%{transform:translate(34px,14px);opacity:1}to{transform:translate(60px,4px);opacity:0}}',
  say: t => row(t, 11, 48, i => `<ellipse rx="${11 - (i % 3)}" ry="8" class="${i % 4 ? 'b' : 'a'}"/>`, 0.07),
}

const hina: Scene = {
  loose: 'Peach blossoms',
  crop: '272 520 720 480',
  frames: '@keyframes nod{from{transform:rotate(-2deg)}to{transform:rotate(2deg)}}@keyframes sway{from{transform:rotate(-1deg)}to{transform:rotate(1.3deg)}}' + GLOW + FALL + RISE + TURN,
  calm: p => {
    const doll = (robe: string, under: string) => `<path d="M-58 0C-52 -46 -26 -70 0 -70S52 -46 58 0Z" class="${robe}"/><path d="M-20 -66L0 -30L20 -66Z" class="${under}"/><path d="M-30 0L0 -30L30 0Z" class="sky"/><circle cy="-92" r="24" class="sky"/><path d="M-26 -90C-30 -126 30 -126 26 -90C14 -108 -14 -108 -26 -90Z" class="line"/><path d="M-9 -90h6M3 -90h6" class="ring"/><path d="M-4 -81h8" class="ring"/>`
    const bonbori = `<path d="M-6 0V-70" class="branch"/><path d="M-22 -70L-32 -140H32L22 -70Z" class="sky"/><path d="M-32 -140L0 -166L32 -140Z" class="c"/><path d="M-22 -70H22" class="branch"/>${bloom(0, -106, 0.8, 'b')}`
    const small = (i: number) => `<path d="M-22 0C-18 -30 18 -30 22 0Z" class="${i % 2 ? 'b' : 'leaf'}"/><circle cy="-34" r="12" class="sky"/><path d="M-13 -34C-14 -52 14 -52 13 -34C6 -44 -6 -44 -13 -34Z" class="line"/>`
    return (
      raised('xMinYMax', 720, 480, 56, `<path d="M60 260H600V340H660V420H700V480H0V420H30V340H60Z" class="a"/><path d="M60 260H600M30 340H660M0 420H700" class="tassel"/><rect x="100" y="80" width="460" height="180" class="b" opacity=".6"/><path d="M215 80V260M330 80V260M445 80V260" class="ring"/>${sway(p, 'nod', 230, 260, 7, 0, doll('c', 'a'))}${sway(p, 'nod', 430, 260, 8, 3, doll('b', 'leaf'))}${times(3, i => `<g transform="translate(${200 + i * 130} 340)">${small(i)}</g>`).join('')}${times(5, i => `<g transform="translate(${110 + i * 120} 420)"><path d="M-24 -16H24L16 0H-16Z" class="c"/><path d="M-20 -16h40v-9h-40z" class="leaf"/><path d="M-16 -25h32v-9h-32z" class="b"/></g>`).join('')}<g transform="translate(86 260)">${bonbori}</g><g transform="translate(574 260)">${bonbori}</g>`) +
      inset('xMaxYMin', 620, 420, 38, `<g style="transform-origin:620px 40px;${p.move('sway', 10, 0, ALT)}"><path d="M640 50C520 90 420 70 300 100S180 120 100 90M470 84C450 150 420 200 370 230M330 96C300 140 260 160 230 210" class="branch"/>${([[110, 92], [160, 108], [222, 96], [290, 112], [348, 90], [410, 78], [480, 96], [548, 70], [452, 140], [430, 186], [382, 226], [292, 152], [250, 190], [232, 222], [580, 100]] as const).map(([x, y], i) => bloom(x, y, 1.2 + (i % 3) * 0.3, i % 3 ? 'b' : 'a')).join('')}</g>`) +
      p.loose(sheet(many(p, 109, 18, 'fall', [20, 32], (i, r) => spun(p, r(7, 12), bloom(0, 0, r(0.5, 0.9), i % 2 ? 'b' : 'a')))))
    )
  },
  stir: p => sheet(many(p, 113, 28, 'rise', [5, 9], (i, r) => spun(p, r(3, 6), i % 4 ? `<path d="${BLOOM}" class="${i % 3 ? 'b' : 'a'}" transform="scale(${r(0.9, 1.8)})"/>` : bloom(0, 0, r(0.8, 1.3), 'a')))),
  sayFrames: POP,
  say: t => row(t, 9, 60, i => (i % 3 === 1 ? bloom(0, 0, 0.75, 'a') : `<circle r="11" class="${['b', 'leaf', 'c'][i % 3]}"/>`)),
}

const koinobori: Scene = {
  loose: 'Iris petals',
  crop: '272 0 720 480',
  frames: '@keyframes flow{from{transform:rotate(-4deg) scaleX(.94)}to{transform:rotate(5deg) scaleX(1.05)}}@keyframes drift{from{transform:translateX(-90px)}to{transform:translateX(90px)}}@keyframes gust{from{transform:translateX(-900px)}to{transform:translateX(1900px)}}' + FALL + TURN,
  calm: p => {
    const carp = (tone: string, s: number) => `<g transform="scale(${s})"><path d="M0 -34C60 -48 140 -30 210 -14L272 -40L250 0L272 40L210 14C140 30 60 48 0 34Z" class="${tone}"/><ellipse cy="0" rx="10" ry="34" class="line"/><circle cx="38" cy="-8" r="15" class="sky"/><circle cx="36" cy="-8" r="7" class="line"/><path d="M68 -34Q92 0 68 34M104 -24q18 14 0 28M132 -16q18 14 0 28M160 -20q18 14 0 28M106 4q18 14 0 24M134 8q18 14 0 18" class="ring"/></g>`
    const cloud = (x: number, y: number, s: number, secs: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g style="${p.move('drift', secs, x % 11, ALT)}"><path d="M-90 24C-120 24 -112 -16 -78 -12C-74 -44 -26 -52 -8 -24C16 -52 70 -36 62 -6C100 -14 112 24 80 24Z" class="sky"/></g></g>`
    return (
      whole(`<path class="far" d="M-20 860C220 740 420 850 620 880S1100 760 1340 820S1560 800 1640 780V1000H-20Z"/><path class="leaf" d="M-20 950C300 880 560 960 860 955S1350 900 1640 940V1000H-20Z"/>`) +
      sheet(cloud(960, 110, 1, 16) + cloud(1400, 300, 1.4, 21) + cloud(640, 60, 0.7, 13)) +
      inset('xMinYMin', 720, 480, 54, `<path d="M96 520V34" class="branch"/><circle cx="96" cy="26" r="17" class="c"/>${sway(p, 'flow', 102, 82, 3, 0, times(4, i => `<path d="M0 ${i * 9 - 18}C60 ${i * 9 - 34} 110 ${i * 9 + 6} 190 ${i * 9 - 14}" class="ring ${['a', 'b', 'c', 'leaf'][i]}s" style="stroke-width:7"/>`).join(''))}${sway(p, 'flow', 104, 158, 3.6, 1, carp('line', 1.3))}${sway(p, 'flow', 104, 260, 3.2, 2, carp('b', 1.1))}${sway(p, 'flow', 104, 346, 2.8, 3, carp('a', 0.85))}`) +
      inset('xMaxYMax', 420, 360, 30, times(5, i => `<g transform="translate(${90 + i * 68} ${360 - (i % 2) * 30})"><path d="M0 0V-170M0 0C-10 -60 -34 -90 -46 -110M0 0C12 -70 30 -100 48 -124" class="stem leafs" style="stroke-width:9"/><path d="M0 -168C-44 -186 -40 -216 -4 -184C-18 -224 18 -224 4 -184C40 -216 44 -186 0 -168Z" class="a"/><path d="M0 -168C-24 -150 -18 -128 0 -154C18 -128 24 -150 0 -168Z" class="a"/><circle cy="-170" r="5" class="c"/></g>`).join('')) +
      p.loose(sheet(many(p, 127, 16, 'fall', [18, 30], (i, r) => spun(p, r(6, 11), `<path d="${BLOOM}" class="${i % 2 ? 'a' : 'leaf'}" transform="scale(${r(0.8, 1.3)})"/>`))))
    )
  },
  stir: p => {
    const r = strew(131)
    return sheet(times(34, i => mover(0, r(60, 940), `style="${p.move('gust', r(2.6, 5), r(0, 5))}"`, i % 4 ? `<path d="M0 0C60 -14 120 14 ${r(180, 320)} 0" class="ring" style="stroke-width:4"/>` : `<path d="M90 0C60 -22 34 -18 10 -6L-16 -20L-6 0L-16 20L10 6C34 18 60 22 90 0Z" class="${i % 8 ? 'b' : 'a'}"/>`)).join(''))
  },
  sayFrames: '@keyframes y{from{stroke-dashoffset:1;opacity:1}45%{stroke-dashoffset:0;opacity:1}to{stroke-dashoffset:0;opacity:0}}',
  say: t => ([[14, 'a', 7], [28, 'b', 4], [42, 'c', 6]] as const).map(([y, c, w], i) => `<path pathLength="1" d="M6 ${y}C120 ${y - 14} 220 ${y + 16} 340 ${y}S520 ${y - 14} 610 ${y + 4}" class="sweep ${c}s" stroke-width="${w}" ${t('y', i * 0.14)}/>`).join(''),
}

const tanabata: Scene = {
  loose: 'Shooting stars',
  crop: '272 520 660 440',
  frames: '@keyframes swing{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}@keyframes bow{from{transform:rotate(-1.2deg)}to{transform:rotate(1.6deg)}}@keyframes wink{from{opacity:.2}to{opacity:1}}@keyframes shoot{from{transform:translate(500px,-300px);opacity:0}8%{opacity:1}30%{transform:translate(-500px,330px);opacity:0}to{transform:translate(-500px,330px);opacity:0}}',
  calm: p => {
    const r = strew(137)
    const slip = (x: number, y: number, tone: string, secs: number) => sway(p, 'swing', x, y, secs, x % 6, `<path d="M0 0V18" class="ring"/><rect x="-13" y="18" width="26" height="86" rx="2" class="${tone}"/><path d="M-4 34h8M0 42v12M-5 62h10M-2 70v14" class="ring"/>`)
    const leaf = (x: number, y: number, turn: number) => `<path d="M0 0C30 -14 70 -10 96 8C62 14 26 12 0 0Z" class="leaf" transform="translate(${x} ${y}) rotate(${turn})"/>`
    const band = times(70, () => { const t = r(0, 1); return `<circle cx="${Math.round(t * 1600 + r(-60, 60))}" cy="${Math.round(520 - t * 480 + r(-70, 70))}" r="${r(1.5, 4)}" class="${r(0, 1) > 0.7 ? 'c' : 'a'}"/>` }).join('')
    return (
      sheet(`<path d="M-60 600C300 420 560 460 820 300S1300 60 1660 -20" class="sweep" stroke-width="150" opacity=".3"/><path d="M-60 560C300 400 560 420 820 270S1300 40 1660 -50" class="sweep" stroke-width="60" opacity=".35"/>${band}${times(10, () => `<g transform="translate(${r(60, 1540)} ${r(40, 480)})"><path d="M0 -13Q0 0 13 0Q0 0 0 13Q0 0 -13 0Q0 0 0 -13Z" class="c" style="${p.move('wink', r(2, 4), r(0, 4), ALT)}"/></g>`).join('')}`) +
      whole(`<path class="far" d="M-20 900C300 850 620 930 900 920S1340 860 1640 890V1000H-20Z"/>`) +
      inset('xMinYMax', 560, 720, 52, `<g style="transform-origin:80px 720px;${p.move('bow', 9, 0, ALT)}"><path d="M70 720C90 520 80 340 130 100M100 380C200 300 300 280 420 300M108 260C180 180 250 150 350 160M88 520C180 470 250 460 330 490" class="cane"  style="stroke-width:11"/>${([[130, 110, -30], [140, 130, 20], [350, 160, -10], [330, 164, 40], [420, 300, 20], [400, 292, -30], [330, 490, 10], [300, 480, 50], [120, 180, 150], [230, 170, 100], [260, 292, -60], [220, 470, 120], [96, 400, 200], [190, 310, 30]] as const).map(([x, y, turn]) => leaf(x, y, turn)).join('')}${slip(190, 310, 'b', 3)}${slip(280, 286, 'c', 4)}${slip(390, 300, 'a', 3.5)}${slip(250, 168, 'c', 3.8)}${slip(340, 164, 'b', 4.2)}${slip(206, 470, 'a', 3.3)}${slip(316, 490, 'b', 3.9)}</g>`) +
      p.loose(sheet(times(5, i => `<g transform="translate(${260 + i * 290} ${80 + (i % 3) * 130})"><g style="${p.move('shoot', 9 + i, i * 2.3)}"><path d="M0 0L90 -58" class="ring" style="stroke-width:4"/>${star(0, 0, 0.6, 'c')}</g></g>`).join('')))
    )
  },
  stir: p => {
    const r = strew(139)
    return sheet(times(46, i => `<g transform="translate(${r(100, 1700)} ${r(60, 900)})"><g style="${p.move('shoot', r(2.4, 5), r(0, 5))}"><path d="M0 0L110 -70" class="ring" style="stroke-width:${r(2, 6)}"/>${star(0, 0, r(0.5, 1), ['c', 'b', 'a'][i % 3])}</g></g>`).join(''))
  },
  sayFrames: POP,
  say: t => row(t, 10, 54, i => star(0, 0, [0.9, 0.55, 0.7][i % 3]!, ['c', 'b', 'a'][i % 3])),
}

const matsuri: Scene = {
  loose: 'Paper balloons',
  crop: '0 0 480 320',
  frames: '@keyframes swing{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}' + GLOW + RISE + FALL + TURN,
  calm: p => {
    const balloon = (s: number, tone: string) => `<g transform="scale(${s})"><circle r="34" class="${tone}"/><path d="M0 -34C-22 -16 -22 16 0 34C22 16 22 -16 0 -34" class="sky" opacity=".7"/><path d="M0 34q-8 14 4 26t-2 30" class="ring"/></g>`
    const stall = (tone: string, other: string) => `<rect x="30" y="180" width="300" height="160" class="far"/><path d="M40 180V340M320 180V340" class="branch"/>${times(6, i => `<path d="M${10 + i * 56} 100L${36 + i * 48} 40H${84 + i * 48}L${66 + i * 56} 100Z" class="${i % 2 ? 'sky' : tone}"/><path d="M${10 + i * 56} 100q28 34 56 0Z" class="${i % 2 ? 'sky' : tone}"/>`).join('')}<rect x="20" y="260" width="320" height="26" class="${other}"/>${times(6, i => `<circle cx="${66 + i * 46}" cy="246" r="15" class="${['a', 'b', 'c'][i % 3]}"/><path d="M${66 + i * 46} 261v14" class="ring"/>`).join('')}<rect x="120" y="112" width="120" height="46" rx="6" class="${other}"/><path d="M140 135h24M176 122v26M192 135h28" class="ring"/>`
    const swag = (x0: number, x1: number, n: number, k: number) => `<path d="M${x0} 20Q${(x0 + x1) / 2} 120 ${x1} 20" class="stem"/>${times(n, i => {
      const t = (i + 0.5) / n
      return sway(p, 'swing', Math.round(x0 + (x1 - x0) * t), Math.round(20 + 200 * t * (1 - t)) + 8, 3 + ((i + k) % 3), i + k, lantern(p, (i + k) % 3 ? 'a' : 'b', i * 0.7))
    }).join('')}`
    return (
      whole(swag(-20, 520, 6, 0) + swag(520, 1080, 6, 1) + swag(1080, 1620, 6, 2), 'xMidYMin') +
      raised('xMinYMax', 360, 340, 30, stall('a', 'c')) +
      raised('xMaxYMax', 360, 340, 30, stall('c', 'b')) +
      whole(`<path class="far" d="M-20 960H1640V1000H-20Z"/>`) +
      p.loose(sheet(sway(p, 'swing', 500, 860, 4, 1, balloon(0.9, 'c')) + many(p, 149, 9, 'rise', [30, 52], (i, r) => balloon(r(0.5, 0.9), ['a', 'c', 'leaf'][i % 3]!))))
    )
  },
  stir: p => sheet(many(p, 151, 64, 'fall', [3, 6], (i, r) => spun(p, r(1.5, 3.5), `<rect x="-7" y="-11" width="${r(10, 18)}" height="${r(16, 26)}" rx="2" class="${['a', 'b', 'c', 'leaf'][i % 4]}"/>`))),
  sayFrames: POP,
  say: t => row(t, 9, 60, i => `<ellipse rx="14" ry="16" class="${['a', 'b', 'a'][i % 3]}"/><rect x="-8" y="-20" width="16" height="5" class="line"/><rect x="-8" y="15" width="16" height="5" class="line"/><ellipse rx="5" ry="10" class="sky"/>`, 0.12),
}

const hanabi: Scene = {
  loose: 'Fireworks',
  crop: '960 0 640 427',
  frames: '@keyframes bloom{from{transform:scale(.08);opacity:0}8%{opacity:1}45%{transform:scale(1);opacity:1}to{transform:scale(1.12) translateY(30px);opacity:0}}@keyframes ripple{from{transform:translateX(-40px)}to{transform:translateX(40px)}}@keyframes ride{from{transform:translateX(-14px) rotate(-1deg)}to{transform:translateX(14px) rotate(1.5deg)}}' + GLOW,
  calm: p => {
    const r = strew(157)
    const fire = (x: number, y: number, s: number, tone: string, secs: number, other: string) => `<g transform="translate(${x} ${y})"><g style="${p.move('bloom', secs, x % 13, 'ease-out infinite')}">${burst(s, tone, other)}</g></g>`
    const boat = `<path d="M-90 0H90L64 30H-64Z" class="line"/><path d="M-60 0V-34H60V0Z" class="leaf"/><path d="M-72 -34L0 -58L72 -34Z" class="line"/>${times(5, i => `<circle cx="${i * 26 - 52}" cy="-20" r="9" class="${i % 2 ? 'a' : 'b'}" style="${p.move('glow', 3, i * 0.6, ALT)}"/>`).join('')}`
    return (
      whole(`<path class="far" d="M-20 830H1640V1000H-20Z"/>${times(22, () => `<g transform="translate(${r(0, 1560)} ${r(850, 990)})"><path d="M0 0h${r(40, 120)}" class="ring" style="${p.move('ripple', r(4, 8), r(0, 8), ALT)}"/></g>`).join('')}<path class="line" d="M-20 830C130 740 330 740 480 830H450C320 770 140 770 10 830Z"/><path d="M30 815V775M110 790V750M190 778V738M270 778V738M350 790V750M430 815V775M10 775C130 720 330 720 450 775" class="stem"/>${sway(p, 'ride', 1200, 880, 6, 0, boat)}${sway(p, 'ride', 720, 935, 7, 2, `<g transform="scale(.7)">${boat}</g>`)}`) +
      inset('xMaxYMin', 640, 440, 52, `<g transform="translate(420 200)" opacity=".75">${burst(1.5, 'a', 'b')}</g><g transform="translate(190 320)" opacity=".6">${burst(0.7, 'c', 'leaf')}</g><g transform="translate(560 380)" opacity=".6">${burst(0.5, 'b', 'a')}</g>`) +
      p.loose(sheet(fire(230, 210, 1.3, 'c', 7, 'b') + fire(600, 110, 0.8, 'a', 9, 'leaf') + fire(1420, 520, 0.9, 'leaf', 8, 'c') + fire(110, 520, 0.7, 'b', 6, 'a')))
    )
  },
  stir: p => {
    const r = strew(163)
    return sheet(times(16, i => `<g transform="translate(${r(100, 1500)} ${r(90, 760)})"><g style="${p.move('bloom', r(2.4, 4.4), r(0, 4.4), 'ease-out infinite')}">${burst(r(0.6, 1.4), ['a', 'b', 'c', 'leaf'][i % 4]!, ['b', 'c', 'a', 'a'][i % 4]!)}</g></g>`).join(''))
  },
  sayFrames: '@keyframes y{from{transform:scale(.05);opacity:0}15%{opacity:1}55%{transform:scale(1);opacity:1}to{transform:scale(1.15);opacity:0}}',
  say: t => row(t, 6, 110, i => burst([0.44, 0.34, 0.39][i % 3]!, ['a', 'c', 'leaf'][i % 3]!), 0.18),
}

const obon: Scene = {
  loose: 'Floating lanterns',
  crop: '900 420 660 440',
  frames: '@keyframes float{from{transform:translateX(1760px)}to{transform:translateX(-160px)}}@keyframes bob{from{transform:translateY(-4px) rotate(-2deg)}to{transform:translateY(5px) rotate(2deg)}}@keyframes ripple{from{transform:translateX(-40px)}to{transform:translateX(40px)}}@keyframes reed{from{transform:rotate(-3deg)}to{transform:rotate(4deg)}}' + GLOW + RISE,
  calm: p => {
    const r = strew(167)
    const toro = (s: number, tone: string, phase: number) => `<g transform="scale(${s})"><g style="${p.move('bob', 4, phase, ALT)}"><ellipse cy="46" rx="42" ry="7" class="b" opacity=".45"/><path d="M-36 24H36L30 34H-30Z" class="line"/><path d="M-25 -38H25L29 24H-29Z" class="${tone}"/><ellipse cy="-4" rx="12" ry="20" class="sky" style="${p.move('glow', 3, phase, ALT)}"/><path d="M-25 -38H25M-9 -38V24M9 -38V24" class="ring"/></g></g>`
    // A hillside fire in the shape of the character for "great", as on a summer night in Kyoto.
    const fires = times(34, i => {
      const [x, y] = i < 11 ? [1180 + i * 22, 600] : i < 23 ? [1290 - (i - 11) * 9, 560 + (i - 11) * 15] : [1294 + (i - 23) * 11, 612 + (i - 23) * 11]
      return `<circle cx="${x}" cy="${y}" r="6" class="${i % 2 ? 'a' : 'c'}" style="${p.move('glow', r(2, 3), r(0, 3), ALT)}"/>`
    }).join('')
    const reed = (x: number, h: number, secs: number) => `<g style="transform-origin:${x}px 400px;${p.move('reed', secs, x % 5, ALT)}"><path d="M${x} 400Q${x - 6} ${400 - h / 2} ${x + 14} ${400 - h}" class="stem"/><ellipse cx="${x + 12}" cy="${400 - h + 16}" rx="7" ry="26" class="leaf"/></g>`
    return (
      whole(`<path class="far" d="M780 780C960 700 1100 500 1290 480S1520 660 1660 720V1000H780Z"/>${fires}<path class="leaf" opacity=".5" d="M-20 770C160 730 320 760 520 780V800H-20Z"/><path class="far" d="M-20 780H1640V1000H-20Z"/>${times(26, () => `<g transform="translate(${r(0, 1560)} ${r(810, 990)})"><path d="M0 0h${r(40, 110)}" class="ring" style="${p.move('ripple', r(5, 9), r(0, 9), ALT)}"/></g>`).join('')}`) +
      sheet(([[345, 330, 1.3, 'a'], [405, 560, 0.9, 'c'], [1262, 270, 1.1, 'c'], [1215, 520, 0.8, 'a']] as const).map(([x, y, k, tone], i) => `<g transform="translate(${x} ${y})">${toro(k, tone, i * 1.3)}</g>`).join('')) +
      inset('xMinYMax', 420, 400, 28, times(9, i => reed(20 + i * 34, 150 + ((i * 67) % 190), 5 + (i % 4))).join('')) +
      p.loose(sheet(times(8, i => `<g transform="translate(0 ${810 + (i % 4) * 46})"><g style="${p.move('float', 46 + (i % 3) * 12, i * 8.7)}">${toro(0.7 + (i % 4) * 0.14, i % 3 ? 'a' : 'c', i)}</g></g>`).join('')))
    )
  },
  stir: p => sheet(many(p, 173, 42, 'rise', [4.5, 9], (i, r) => (i % 3 ? `<circle r="${r(4, 9)}" class="a"/><circle r="${r(14, 24)}" class="b" opacity=".3"/>` : `<path d="M-13 -18H13L16 18H-16Z" class="${i % 2 ? 'a' : 'c'}"/><ellipse rx="6" ry="11" class="sky"/>`))),
  sayFrames: '@keyframes y{from{transform:translateY(20px) scale(.5);opacity:0}30%{transform:translateY(0) scale(1);opacity:1}65%{opacity:1}to{transform:translateY(-16px);opacity:0}}',
  say: t => row(t, 8, 72, i => `<path d="M-11 -15H11L14 13H-14Z" class="${i % 3 ? 'a' : 'c'}"/><ellipse rx="5" ry="9" class="sky"/><path d="M-20 18h40" class="ring"/>`, 0.13),
}

const tsukimi: Scene = {
  loose: 'Passing clouds',
  crop: '688 0 640 427',
  frames: '@keyframes halo{from{opacity:.35}to{opacity:.8}}@keyframes reed{from{transform:rotate(-4deg)}to{transform:rotate(5deg)}}@keyframes hop{from{transform:translateY(0)}to{transform:translateY(-22px)}}@keyframes drift{from{transform:translateX(1900px)}to{transform:translateX(-400px)}}@keyframes seed{from{transform:translate(1700px,120px)}50%{transform:translate(700px,-80px)}to{transform:translate(-200px,100px)}}' + TURN,
  calm: p => {
    const r = strew(179)
    const grass = (x: number, h: number, secs: number) => `<g style="transform-origin:${x}px 600px;${p.move('reed', secs, x % 7, ALT)}"><path d="M${x} 600Q${x - 10} ${600 - h * 0.6} ${x + 30} ${600 - h}" class="stem leafs" style="stroke-width:5"/>${times(7, i => `<path d="M${x + 30 - i * 3} ${600 - h + i * 7}q${30 - i} ${4 + i * 3} ${44 - i * 2} ${34 + i * 3}" class="ring" style="stroke-width:5"/>`).join('')}</g>`
    const dango = `<path d="M-90 40H90L70 70H-70ZM-48 70H48L60 130H-60Z" class="c"/>${([[4, 14], [3, -30], [2, -72], [1, -110]] as const).map(([n, y]) => times(n, i => `<circle cx="${(i - (n - 1) / 2) * 44}" cy="${y}" r="23" class="sky"/><circle cx="${(i - (n - 1) / 2) * 44}" cy="${y}" r="23" class="ring"/>`).join('')).join('')}`
    const rabbit = `<ellipse cx="-20" cy="-96" rx="11" ry="34" class="line" transform="rotate(-14 -20 -96)"/><ellipse cx="14" cy="-100" rx="11" ry="34" class="line" transform="rotate(10 14 -100)"/><circle cy="-50" r="34" class="line"/><ellipse cx="6" cy="6" rx="44" ry="40" class="line"/><circle cx="48" cy="18" r="14" class="line"/><circle cx="-14" cy="-54" r="4" class="sky"/>`
    const cloud = `<path d="M-160 0h250M-110 22h260M-60 -20h150" class="ring" style="stroke-width:18"/>`
    return (
      inset('xMaxYMin', 640, 460, 58, `<g transform="translate(420 210)"><circle r="190" class="b" style="${p.move('halo', 5, 0, ALT)}"/><circle r="140" class="sky"/><circle r="128" class="a"/><circle cx="-40" cy="-30" r="30" class="b"/><circle cx="44" cy="34" r="20" class="b"/><circle cx="20" cy="-62" r="12" class="b"/></g>`) +
      whole(`<path class="far" d="M-20 880C200 790 420 860 640 900S1060 830 1300 860S1540 840 1640 820V1000H-20Z"/>`) +
      raised('xMinYMax', 560, 600, 48, `${times(9, i => grass(14 + i * 30, 260 + ((i * 89) % 260), 5 + (i % 4))).join('')}<g transform="translate(410 460)">${dango}</g>`) +
      raised('xMaxYMax', 460, 420, 32, `<g transform="translate(0 -180)">${times(6, i => grass(250 + i * 38, 230 + ((i * 71) % 180), 6 + (i % 3))).join('')}</g>${sway(p, 'hop', 150, 340, 2, 0, rabbit)}`) +
      p.loose(sheet(times(5, i => `<g transform="translate(0 ${110 + i * 97}) "><g style="${p.move('drift', 60 + i * 14, i * 17 + r(0, 9))}"><g transform="scale(${0.6 + (i % 3) * 0.3})" opacity=".8">${cloud}</g></g></g>`).join('')))
    )
  },
  stir: p => {
    const r = strew(181)
    return sheet(times(48, () => `<g transform="translate(0 ${r(80, 940)})"><g style="${p.move('seed', r(5, 9), r(0, 9), 'ease-in-out infinite')}">${spun(p, r(3, 7), times(5, i => `<path d="M0 0L0 -${r(14, 24)}" class="ring" transform="rotate(${i * 72})"/>`).join('') + '<circle r="4" class="c"/>')}</g></g>`).join(''))
  },
  sayFrames: POP,
  say: t => row(t, 9, 60, i => (i % 3 === 2 ? '<circle r="13" class="a"/>' : '<circle r="13" class="sky"/><circle r="13" class="ring"/>'), 0.11),
}

const christmas: Scene = {
  loose: 'Falling snow',
  crop: '0 520 720 480',
  frames: '@keyframes wink{from{opacity:.25}to{opacity:1}}@keyframes swing{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}@keyframes flurry{from{transform:translate(30px,-60px)}30%{transform:translate(-30px,280px)}65%{transform:translate(36px,680px)}to{transform:translate(-20px,1070px)}}' + RISE + TURN,
  calm: p => {
    const r = strew(191)
    const lamp = (x: number, y: number, s: number, tone: string) => `<circle cx="${x}" cy="${y}" r="${s}" class="${tone}" style="${p.move('wink', r(1.6, 3), r(0, 3), ALT)}"/>`
    const tree = `<rect x="-18" y="-84" width="36" height="84" class="line"/>${([[-300, 90], [-240, 130], [-160, 170]] as const).map(([y, w]) => `<path d="M0 ${y - 80}L${w} ${y + 100}Q0 ${y + 64} ${-w} ${y + 100}Z" class="leaf"/>`).join('')}<path d="M-70 -250Q0 -220 70 -270M-110 -160Q0 -110 110 -190M-140 -80Q10 -30 150 -110" class="tassel"/>${([[-40, -300], [30, -270], [-70, -210], [20, -190], [70, -220], [-100, -110], [-30, -90], [50, -120], [110, -90], [0, -330]] as const).map(([x, y], i) => lamp(x, y, 11, ['a', 'b', 'sky'][i % 3]!)).join('')}${star(0, -392, 1.8)}`
    const gift = (w: number, h: number, tone: string, bow: string) => `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="4" class="${tone}"/><rect x="-7" y="${-h}" width="14" height="${h}" class="${bow}"/><path d="M0 ${-h}C-40 ${-h - 34} -30 ${-h + 6} 0 ${-h}C30 ${-h + 6} 40 ${-h - 34} 0 ${-h}Z" class="${bow}"/>`
    const cake = `<ellipse cy="4" rx="92" ry="12" class="line"/><path d="M-72 0V-56H72V0Z" class="sky"/><path d="M-72 -28H72" class="tassel"/><ellipse cy="-56" rx="72" ry="13" class="sky"/>${times(5, i => `<g transform="translate(${i * 30 - 60} -68)"><path d="M0 -16C14 -6 12 10 0 12S-14 -6 0 -16Z" class="a"/><circle cy="-15" r="4" class="leaf"/></g>`).join('')}`
    const bauble = (x: number, h: number, tone: string) => sway(p, 'swing', x, 0, 3 + (x % 3), x % 5, `<path d="M0 0V${h}" class="ring"/><rect x="-8" y="${h}" width="16" height="10" class="line"/><circle cy="${h + 34}" r="26" class="${tone}"/><circle cx="-9" cy="${h + 25}" r="7" class="sky" opacity=".7"/>`)
    return (
      whole(`<path d="M-20 30Q200 120 420 40T860 40T1300 40T1640 30" class="branch leafs" style="stroke-width:16"/>${times(24, i => lamp(i * 68 + 20, 62 + Math.round(Math.sin(i * 1.3) * 16), 9, ['a', 'b', 'sky'][i % 3]!)).join('')}${bauble(150, 90, 'a')}${bauble(240, 40, 'b')}${bauble(1360, 50, 'b')}${bauble(1462, 110, 'c')}`, 'xMidYMin') +
      whole(`<path class="far" d="M-20 900C240 850 480 930 780 920S1300 860 1640 890V1000H-20Z"/>`) +
      sheet(([[345, 935, 1.05], [1262, 930, 1.2], [455, 925, 0.5], [1150, 925, 0.55]] as const).map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})">${tree}</g>`).join('') +
        ([[318, 190, 'a'], [392, 330, 'b'], [1222, 290, 'b'], [1300, 170, 'c']] as const).map(([x, h, tone]) => bauble(x, h, tone)).join('') +
        ([[300, 470, 0.9], [398, 120, 0.6], [1210, 110, 0.7], [1318, 420, 0.9]] as const).map(([x, y, k], i) => `<g style="${p.move('wink', 2.4 + i * 0.4, i, ALT)}">${star(x, y, k)}</g>`).join('')) +
      sheet(([[392, 950, 0.95], [1212, 948, 0.85]] as const).map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><circle cy="-42" r="46" class="sky"/><circle cy="-112" r="32" class="sky"/><circle cy="-164" r="24" class="sky"/><path d="M-24 -184H24M-15 -186V-214H15V-186Z" class="branch"/><circle cx="-8" cy="-170" r="3.5" class="line"/><circle cx="8" cy="-170" r="3.5" class="line"/><path d="M0 -162l20 5-20 4Z" class="b"/><path d="M-22 -142Q0 -130 22 -142" class="tassel" style="stroke-width:10"/><circle cy="-116" r="4" class="line"/><circle cy="-100" r="4" class="line"/></g>`).join('')) +
      corner('xMinYMax', 640, 520, 46, `<g transform="translate(200 500)">${tree}</g><g transform="translate(330 506)">${gift(84, 70, 'a', 'b')}</g><g transform="translate(410 510)">${gift(60, 48, 'c', 'sky')}</g><g transform="translate(70 508)">${gift(70, 52, 'b', 'c')}</g>`) +
      corner('xMaxYMax', 420, 340, 30, `<g transform="translate(230 240)">${cake}</g><path d="M110 254H350M140 254V340M320 254V340" class="branch"/>`) +
      p.loose(sheet(many(p, 193, 56, 'flurry', [18, 34], (i, r) => (i % 4 ? `<circle r="${r(7, 15)}" class="sky"/>` : `<path d="M0 -12V12M-10 -6L10 6M-10 6L10 -6" class="ring" transform="scale(${r(0.9, 1.6)})"/>`))))
    )
  },
  stir: p => sheet(many(p, 197, 26, 'rise', [4, 8], (i, r) => spun(p, r(2.5, 6), star(0, 0, r(0.4, 1.1), ['b', 'a', 'sky'][i % 3])))),
  sayFrames: POP,
  say: t => row(t, 9, 60, i => (i % 2 ? `<circle r="13" class="${i % 4 === 1 ? 'a' : 'c'}"/><rect x="-4" y="-18" width="8" height="6" class="line"/>` : star(0, 0, 0.75))),
}

export const FESTIVALS: Record<string, Scene> = { shogatsu, setsubun, hina, koinobori, tanabata, matsuri, hanabi, obon, tsukimi, christmas }

/** What stands beside the words that say Claude is at work: keyframes and drawing, 40 by 22. */
export const FESTIVAL_SPRITES: Record<string, [string, string]> = {
  shogatsu: ['@keyframes s{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}', `<g transform="translate(20 11)"><g style="animation:s 1.6s ease-in-out infinite alternate"><circle r="9" class="c"/><rect x="-3" y="-3" width="6" height="6" class="sky"/></g></g>`],
  setsubun: ['@keyframes h{from{transform:translateY(5px)}to{transform:translateY(-6px)}}', [9, 20, 31].map((x, i) => `<g transform="translate(${x} 12)"><g style="animation:h .6s ${i * -0.2}s ease-out infinite alternate"><ellipse rx="4.6" ry="3.6" class="c"/></g></g>`).join('')],
  hina: ['@keyframes s{to{transform:rotate(360deg)}}', `<g transform="translate(20 11)"><g style="animation:s 7s linear infinite">${bloom(0, 0, 0.44, 'a')}</g></g>`],
  koinobori: ['@keyframes s{from{transform:rotate(-9deg) scaleX(.85)}to{transform:rotate(9deg) scaleX(1.05)}}', '<path d="M2 1V21" class="stem"/><g transform="translate(3 9)"><g style="animation:s 1.2s ease-in-out infinite alternate"><path d="M0 -6C12 -9 22 -4 27 -2L35 -7L31 0L35 7L27 2C22 4 12 9 0 6Z" class="c"/><circle cx="6" cy="-1" r="2.4" class="sky"/></g></g>'],
  tanabata: ['@keyframes w{from{transform:scale(.4) rotate(-30deg);opacity:.3}to{transform:scale(1) rotate(10deg);opacity:1}}', [10, 24, 34].map((x, i) => `<g transform="translate(${x} ${[12, 8, 15][i]})"><g style="animation:w 1.1s ${i * -0.4}s ease-in-out infinite alternate">${star(0, 0, [0.42, 0.3, 0.24][i]!, 'c')}</g></g>`).join('')],
  matsuri: ['@keyframes s{from{transform:rotate(-13deg)}to{transform:rotate(13deg)}}', [11, 29].map((x, i) => `<g transform="translate(${x} 1)"><g style="animation:s 1.4s ${i * -0.7}s ease-in-out infinite alternate"><path d="M0 0V5" class="stem" style="stroke-width:1.4"/><ellipse cy="12" rx="7" ry="8" class="c"/><rect x="-4" y="3" width="8" height="3" class="line"/><rect x="-4" y="18" width="8" height="3" class="line"/></g></g>`).join('')],
  hanabi: ['@keyframes b{from{transform:scale(.1);opacity:0}20%{opacity:1}to{transform:scale(1);opacity:0}}', [11, 29].map((x, i) => `<g transform="translate(${x} 11)"><g style="animation:b 1.7s ${i * 0.85}s ease-out infinite both">${burst(0.095, i ? 'b' : 'c', 'a')}</g></g>`).join('')],
  obon: ['@keyframes s{from{transform:translateY(-1.5px) rotate(-5deg)}to{transform:translateY(1.5px) rotate(5deg)}}', [11, 29].map((x, i) => `<g transform="translate(${x} 11)"><g style="animation:s 1.6s ${i * -0.8}s ease-in-out infinite alternate"><path d="M-5 -8H5L6 6H-6Z" class="c"/><ellipse rx="2" ry="4" class="sky"/><path d="M-8 8H8" class="ring"/></g></g>`).join('')],
  tsukimi: ['@keyframes h{from{transform:translateY(3px)}to{transform:translateY(-3px)}}', [9, 20, 31].map((x, i) => `<g transform="translate(${x} 11)"><g style="animation:h .9s ${i * -0.3}s ease-in-out infinite alternate"><circle r="5" class="${['a', 'c', 'leaf'][i]}"/></g></g>`).join('')],
  christmas: ['@keyframes w{from{opacity:.25}to{opacity:1}}', `<path d="M20 2L27 10H24L30 18H22V21H18V18H10L16 10H13Z" class="leaf"/>${[[17, 14, 'c'], [23, 12, 'a'], [20, 7, 'b']].map(([x, y, c], i) => `<circle cx="${x}" cy="${y}" r="2" class="${c}" style="animation:w .9s ${i * -0.3}s ease-in-out infinite alternate"/>`).join('')}`],
}

/** The conversation's own rows, shaped to each festival. */
const shaped = (user: [number, number, number, number], tool: number, width: number, serif = true): ThemeStyle => ({
  ...(serif ? { Heading: { fontFamily: ['serif'] } } : {}),
  UserMessage: { color: 'text-primary', backgroundColor: 'surface-2', radius: user, borderColor: 'border-accent', borderWidth: width, paddingX: 18, paddingY: 10 },
  ToolUse: { backgroundColor: 'surface-1', radius: tool, paddingX: 10 },
})
export const FESTIVAL_STYLES: Record<string, ThemeStyle> = {
  shogatsu: shaped([6, 6, 6, 6], 4, 2),
  setsubun: shaped([16, 16, 6, 6], 8, 2, false),
  hina: shaped([26, 26, 26, 4], 14, 1),
  koinobori: shaped([4, 26, 26, 4], 10, 1, false),
  tanabata: shaped([2, 2, 18, 18], 6, 1),
  matsuri: shaped([24, 24, 24, 24], 12, 2, false),
  hanabi: shaped([20, 4, 20, 20], 12, 1, false),
  obon: shaped([10, 10, 14, 14], 8, 1),
  tsukimi: shaped([30, 30, 30, 6], 16, 1),
  christmas: shaped([14, 14, 4, 14], 10, 2),
}
