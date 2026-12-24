// Sky and sea: ten scenes from the far stars to the sea's floor. Told in short (pen.ts).
// The app's panels and the band cover the sides and the foot, so subjects stand near x 300-520 and 1100-1320, on y 655.
import { at, belt, C, cloud, E, ground, live, P, R, ripples, shaped, spun, stars, star, strew, sway, type Telling, times, told } from './pen'

const turned = (path: string, how: string) => path.replace('/>', ` transform="${how}"/>`)
const GLINT = 'M0 -16Q0 0 16 0Q0 0 0 16Q0 0 -16 0Q0 0 0 -16Z'
const FLAKE = 'M0 -13V13M-11 -6.5L11 6.5M-11 6.5L11 -6.5'
const fir = (x: number, y: number, k: number, cls = 'leaf') => at(x, y, k, P('M0 -190L40 -120H22L58 -60H32L74 0H10V20H-10V0H-74L-32 -60H-58L-22 -120H-40Z', cls))
const wave = (y: number, cls: string, h: number, k = 0) => P(`M-60 ${y}${times(9, i => `q50 ${(i + k) % 2 ? h : -h} 100 0t100 0`).join('')}V1100H-60Z`, cls)
/** A shooting star with its tail, for any night sky. */
const comet = (tone: string) => P('M0 0L96 -62', 'ring', 'stroke-width:4') + star(0, 0, 0.62, tone)
const bubble = (k = 1) => at(0, 0, k, C(0, 0, 14, 'sky', ' opacity=".6"') + C(0, 0, 14, 'ring') + P('M-8 -4A9 9 0 0 1 -2 -9', 'ring'))

const aurora = told(307, {
  loose: 'Shooting stars', crop: '270 380 450 300', say: 'spark', sprite: 'beat',
  bit: i => P(GLINT, ['a', 'c', 'b'][i % 3]!),
  picture: p => {
    const r = strew(41)
    const curtain = (y: number, tone: string, h: number, k: number, w: number) => times(30, i => at(i * 56 - 10, Math.round(y + Math.sin(i * 0.42 + k) * 58), 1, live(p, 'glow', r(3, 7), r(0, 7), P(`M0 0Q${w / 2} ${-h * 0.6} ${r(20, 40)} ${-h - r(0, 70)}L${w + 20} ${-h * 0.7}Q${w + 6} ${-h * 0.3} ${w} -6Z`, tone, 'opacity:.6')))).join('')
    return `${stars(p, 7, 60, 480, ['sky', 'b', 'a'])}${curtain(300, 'b', 190, 0, 58)}${curtain(400, 'a', 230, 1.4, 60)}${curtain(330, 'c', 90, 3, 50)}${P('M-20 620L160 470L290 560L470 430L640 570L820 500L1010 590L1180 440L1330 560L1480 460L1640 580V1100H-20Z', 'far')}${P('M470 430L430 462L462 470L480 456L504 470L516 466ZM1180 440L1140 472L1172 482L1190 466L1218 482L1226 472Z', 'sky')}${ground(640, 'sky', 28)}${[300, 356, 560, 620, 1110, 1290, 1340, 60, 140, 1470, 1550].map((x, i) => fir(x, 660 + (i % 3) * 8, 0.7 + (i % 3) * 0.2)).join('')}` +
      at(460, 660, 1, `${R(-74, -76, 148, 76, 'line')}${P('M-74 -56H74M-74 -34H74M-74 -14H74', 'ring', 'opacity:.4')}${P('M-98 -70L0 -146L98 -70L84 -58L0 -124L-84 -58Z', 'sky')}${R(-14, -54, 30, 54, 'far')}${live(p, 'glow', 3, 0, R(28, -52, 30, 26, 'c', 2) + R(-58, -52, 30, 26, 'c', 2))}${R(36, -156, 20, 46, 'line')}${times(3, i => at(48 + i * 10, -176 - i * 24, 1, live(p, 'bob', 3, i, C(0, 0, 11 + i * 4, 'sky')))).join('')}`)
  },
  fly: { how: 'shoot', n: 6, secs: [8, 15], size: [0.8, 1.6], band: [60, 420], body: i => comet(['a', 'c', 'b'][i % 3]!) },
  storm: { how: 'shoot', n: 44, secs: [2.4, 5], size: [0.8, 2], body: i => comet(['a', 'c', 'b'][i % 3]!) },
})

const galaxy = told(311, {
  loose: 'Passing comets', crop: '840 60 540 360', say: 'spin', sprite: 'beat',
  bit: i => star(0, 0, 0.75, ['c', 'b', 'a'][i % 3]),
  picture: p => {
    const r = strew(43)
    const arms = times(4, k => times(30, i => {
      const [d, a] = [24 + i * 9.4, i * 0.135 + k * Math.PI / 2]
      return C(Math.round(d * Math.cos(a) + r(-9, 9)), Math.round(d * Math.sin(a) + r(-9, 9)), r(4, 15 - i * 0.24), ['a', 'b', 'leaf', 'c'][(i + k) % 4]!)
    }).join('')).join('')
    const planet = (size: number, tone: string, other: string) => `${C(0, 0, size, tone)}${belt(size, -size * 0.55, -size * 0.25, other)}${belt(size, size * 0.05, size * 0.2, other)}${belt(size, size * 0.5, size * 0.72, other)}`
    return `${stars(p, 11, 130, 960, ['line', 'b', 'c', 'leaf'])}<g transform="translate(1110 270) rotate(-24) scale(1 .56)">${C(0, 0, 330, 'far', ' opacity=".7"')}${C(0, 0, 200, 'sky', ' opacity=".7"')}${spun(p, 240, arms)}${live(p, 'glow', 5, 0, C(0, 0, 70, 'b', ' opacity=".6"'))}${C(0, 0, 38, 'c')}</g>${at(410, 540, 1, live(p, 'bob', 7, 0, planet(92, 'a', 'b')))}${at(560, 420, 1, live(p, 'bob', 5, 2, planet(24, 'leaf', 'line')))}${at(310, 260, 1, live(p, 'bob', 6, 3, planet(34, 'c', 'b')))}${at(1270, 580, 1, live(p, 'bob', 8, 1, planet(52, 'leaf', 'a')))}${at(140, 760, 1.6, planet(80, 'c', 'b'))}`
  },
  fly: { how: 'shoot', n: 7, secs: [9, 17], size: [0.9, 1.8], band: [80, 700], body: i => comet(['c', 'b', 'leaf'][i % 3]!) },
  storm: { how: 'pop', n: 54, secs: [2, 4.4], size: [0.8, 3] },
})

const saturn = told(313, {
  loose: 'Tumbling rocks', crop: '840 60 540 360', say: 'flip', sprite: 'swing',
  bit: i => C(0, 0, 10, ['a', 'c', 'leaf'][i % 3]!) + turned(E(0, 0, 19, 5, 'ring bs'), 'rotate(-18)'),
  picture: p => {
    const ring = (rx: number, w: number, cls: string, side: 0 | 1) => P(`M${-rx} 0A${rx} ${rx * 0.26} 0 0 ${side} ${rx} 0`, `ring ${cls}`, `stroke-width:${w}`)
    const rings = (side: 0 | 1) => ring(214, 22, 'bs', side) + ring(246, 14, 'cs', side) + ring(274, 20, 'as', side) + ring(298, 5, '', side)
    const planet = `<g transform="rotate(-18)">${rings(1)}${C(0, 0, 150, 'a')}${([[-128, -96, 'b'], [-74, -52, 'c'], [-30, 4, 'b'], [30, 44, 'c'], [66, 100, 'b']] as const).map(([a, b, t]) => belt(150, a, b, t)).join('')}${C(56, 18, 17, 'c')}${rings(0)}</g>`
    const walker = `${P('M30 20Q120 60 96 150T200 260', 'ring')}${R(-46, -12, 92, 92, 'line', 20)}${P('M-34 0H34V76C34 92 -34 92 -34 76Z', 'sky')}${turned(R(-78, 6, 52, 26, 'sky', 13), 'rotate(-34 -30 18)')}${turned(R(26, 6, 56, 26, 'sky', 13), 'rotate(30 30 18)')}${turned(R(-34, 74, 28, 66, 'sky', 13), 'rotate(14 -20 76)')}${turned(R(6, 74, 28, 66, 'sky', 13), 'rotate(-20 20 76)')}${C(0, -44, 48, 'sky')}${C(0, -44, 48, 'ring')}${E(4, -44, 34, 28, 'leaf')}${E(-8, -54, 9, 6, 'sky')}${R(-18, 24, 36, 24, 'c', 4)}${C(-8, 36, 4, 'b')}${C(8, 36, 4, 'sky')}`
    return `${stars(p, 13, 110, 960, ['line', 'b', 'leaf'])}${at(1100, 270, 1, live(p, 'sway', 12, 0, planet))}${at(440, 470, 0.95, live(p, 'bob', 5, 0, walker), -14)}${at(1250, 575, 1, C(0, 0, 40, 'leaf') + C(-12, -8, 9, 'line') + C(14, 12, 6, 'line'))}${at(640, 170, 1, C(0, 0, 22, 'c') + C(-6, -4, 5, 'line'))}${at(330, 170, 1, C(0, 0, 30, 'line') + C(8, 6, 7, 'far') + C(-10, -8, 5, 'far'))}${P('M-20 1000Q800 720 1640 1000V1100H-20Z', 'far')}`
  },
  fly: { how: 'west', n: 12, secs: [34, 64], size: [0.6, 1.8], body: (i, p) => spun(p, 9 + (i % 4) * 3, P('M-16 -6L-6 -17L10 -14L18 0L8 14L-10 13Z', i % 2 ? 'line' : 'a') + C(-3, -4, 4, 'far')) },
  storm: { how: 'shoot', n: 44, secs: [2.4, 5], size: [0.8, 1.8], body: i => comet(['b', 'c', 'a'][i % 3]!) },
})

const rocket = (flame: string) => `${P('M-18 0L-10 52L0 30L10 52L18 0Z', 'b')}${flame}${P('M0 -180C46 -130 50 -60 34 0H-34C-50 -60 -46 -130 0 -180Z', 'sky')}${P('M0 -180C20 -158 32 -134 38 -110H-38C-32 -134 -20 -158 0 -180Z', 'c')}${P('M-38 -54L-74 4L-34 -2ZM38 -54L74 4L34 -2Z', 'c')}${C(0, -78, 17, 'a')}${C(0, -78, 11, 'leaf')}${P('M-34 -20H34', 'ring')}`
const moonbase = told(317, {
  loose: 'Passing satellites', crop: '290 400 420 280', say: 'lift', sprite: 'bob',
  bit: i => at(0, 6, 0.13, rocket('')).replace(/class="c"/g, `class="${['c', 'leaf', 'b'][i % 3]}"`),
  picture: p => {
    const crater = (x: number, y: number, w: number) => E(x, y, w, w * 0.22, 'line', ' opacity=".5"') + E(x, y + w * 0.05, w * 0.8, w * 0.14, 'far')
    const dome = (w: number) => `${P(`M${-w} 0A${w} ${w * 0.86} 0 0 1 ${w} 0Z`, 'leaf', 'opacity:.55')}${P(`M${-w} 0A${w} ${w * 0.86} 0 0 1 ${w} 0M${-w * 0.5} 0Q${-w * 0.46} ${-w * 0.6} 0 ${-w * 0.86}Q${w * 0.46} ${-w * 0.6} ${w * 0.5} 0M${-w * 0.86} ${-w * 0.44}H${w * 0.86}`, 'ring')}${R(-w - 8, -8, w * 2 + 16, 18, 'line', 4)}`
    const rover = `${R(-60, -50, 96, 26, 'c', 6)}${P('M36 -50H66L56 -24H36Z', 'b')}${times(3, i => C(-44 + i * 42, -12, 14, 'line') + C(-44 + i * 42, -12, 5, 'sky')).join('')}${P('M-30 -50V-92M-30 -92L-4 -104', 'ring', 'stroke-width:5')}${R(-56, -110, 40, 20, 'leaf', 3)}`
    return `${stars(p, 17, 90, 600, ['line', 'sky', 'b'])}${at(1110, 215, 1, `${C(0, 0, 122, 'leaf')}${P('M-70 -86C-30 -110 10 -96 6 -66C2 -40 -40 -50 -44 -20C-48 6 -90 0 -104 -26C-104 -50 -92 -72 -70 -86ZM30 -20C60 -40 104 -24 112 6C104 54 70 84 44 76C20 66 34 40 18 22C6 6 14 -10 30 -20ZM-60 44C-40 36 -14 50 -20 74C-28 96 -52 86 -66 70Z', 'sky', 'opacity:.75')}${P('M-96 -10Q-30 -26 20 8T116 24', 'stem', 'stroke-width:7;opacity:.4')}`)}${P('M-20 640Q260 590 560 634T1080 622T1640 640V1100H-20Z', 'line')}${P('M-20 662Q400 630 800 664T1640 660V1100H-20Z', 'a')}${crater(660, 690, 90)}${crater(320, 780, 60)}${crater(1290, 760, 70)}${crater(900, 660, 46)}${crater(120, 880, 90)}${crater(1500, 880, 80)}${at(440, 640, 1.35, live(p, 'bob', 5, 0, rocket(live(p, 'glow', 0.7, 0, P('M-12 4L0 86L12 4Z', 'c')))))}${at(1220, 652, 1, dome(104) + R(-24, -44, 48, 44, 'sky', 20) + live(p, 'glow', 3, 0, C(-58, -22, 9, 'b') + C(58, -22, 9, 'b')))}${at(1050, 656, 1, dome(52))}${at(770, 654, 0.85, live(p, 'ripple', 14, 0, rover))}${at(590, 656, 1, P('M0 0V-104', 'stem') + live(p, 'sway', 3, 0, P('M2 -104H64L52 -84L64 -64H2Z', 'c')))}`
  },
  fly: { how: 'east', n: 6, secs: [30, 56], size: [0.8, 1.4], band: [80, 460], body: (i, p) => live(p, 'swing', 5, i, `${R(-12, -14, 24, 28, 'sky', 4)}${R(-58, -10, 40, 20, 'leaf', 2)}${R(18, -10, 40, 20, 'leaf', 2)}${P('M-18 0H-12M12 0H18M-45 -10V10M-31 -10V10M31 -10V10M45 -10V10M0 -14V-28', 'ring')}${C(0, -30, 4, 'c')}`) },
  storm: { how: 'rise', n: 38, secs: [3, 6], size: [1, 2.2] },
})

const fish = (tone: string, other: string) => `${P('M-22 0C-10 -22 24 -22 38 0C24 22 -10 22 -22 0Z', tone)}${P('M-16 0L-42 -18Q-34 0 -42 18Z', tone)}${P('M-2 -16Q6 0 -2 16L8 16.5Q16 0 8 -16.5Z', other)}${P('M0 -15Q14 -32 24 -14Z', tone)}${C(25, -4, 3.4, 'line')}`
const reef = told(331, {
  loose: 'Swimming fish', crop: '270 400 420 280', say: 'pass', sprite: 'swing',
  bit: i => at(-1, 0, 0.5, fish(['a', 'c', 'b'][i % 3]!, 'sky')),
  picture: p => {
    const branchy = (tone: string) => P('M0 0V-70M0 -30Q-46 -44 -50 -110M0 -50Q44 -60 50 -132M-46 -84Q-74 -96 -78 -136M48 -96Q74 -104 84 -150M0 -70Q-8 -120 6 -164M0 -110Q-24 -130 -26 -160', `branch ${tone}s`, 'stroke-width:17')
    const fan = (tone: string) => `${P('M0 0C-90 -40 -110 -130 -60 -170C-20 -200 60 -190 88 -150C116 -100 70 -30 0 0Z', tone)}${P('M0 0L-66 -140M0 0L-20 -176M0 0L30 -178M0 0L74 -138M-54 -60Q0 -90 58 -62M-80 -106Q0 -146 88 -108', 'ring', 'opacity:.6')}`
    const weed = (x: number, y: number, h: number, i: number) => sway(p, 'swing', x, y, 4 + (i % 3), i, P(`M-9 0C-30 ${-h * 0.3} 22 ${-h * 0.5} -8 ${-h}C30 ${-h * 0.6} 0 ${-h * 0.3} 12 0Z`, 'leaf'))
    const anemone = times(11, i => sway(p, 'swing', -60 + i * 12, 0, 2 + (i % 3) * 0.6, i, P(`M0 0Q${(i - 5) * 3} -40 ${(i - 5) * 6} ${-74 + Math.abs(i - 5) * 5}`, 'branch bs', 'stroke-width:13'))).join('') + E(0, 8, 76, 22, 'b')
    return `${times(6, i => live(p, 'glow', 5 + i, i, P(`M${200 + i * 240} -40L${60 + i * 220} 760H${200 + i * 226}L${280 + i * 240} -40Z`, 'sky', 'opacity:.4'))).join('')}${ground(610, 'far', 60)}${weed(620, 664, 190, 1)}${weed(660, 664, 130, 2)}${weed(1080, 664, 210, 3)}${weed(1050, 664, 140, 4)}${weed(300, 664, 260, 5)}${weed(1330, 664, 270, 6)}${ground(664, 'c', 16)}${at(390, 664, 1.4, branchy('c'))}${at(500, 668, 0.9, branchy('a'))}${at(1240, 664, 1.25, fan('a'))}${at(1130, 668, 0.75, fan('b'))}${at(590, 664, 0.9, anemone)}${E(960, 664, 56, 28, 'leaf')}${E(1010, 668, 36, 20, 'a')}${at(460, 350, 1.7, live(p, 'bob', 3, 0, fish('a', 'sky')))}${at(610, 440, 1.1, live(p, 'bob', 2.4, 1, fish('a', 'sky')))}${at(1160, 300, 1.4, `<g transform="scale(-1 1)">${live(p, 'bob', 3, 2, fish('leaf', 'c'))}</g>`)}${[80, 180, 1450, 1540].map((x, i) => weed(x, 760, 300 - i * 20, i)).join('')}${at(110, 860, 1.8, branchy('a'))}${at(1500, 860, 1.8, fan('b'))}${times(9, i => star(330 + i * 118, 706 + (i % 3) * 20, 0.7, i % 2 ? 'a' : 'b')).join('')}`
  },
  fly: { how: 'east', n: 12, secs: [22, 44], size: [0.6, 1.4], band: [100, 640], body: i => fish(['c', 'b', 'leaf'][i % 3]!, 'sky') },
  storm: { how: 'rise', n: 56, secs: [3, 6.4], size: [0.6, 2], body: () => bubble() },
})

const deepsea = told(337, {
  loose: 'Rising bubbles', crop: '900 60 480 320', say: 'lift', sprite: 'bob',
  bit: i => P('M-15 2C-15 -20 15 -20 15 2Q8 7 0 3Q-8 7 -15 2Z', ['b', 'a', 'c'][i % 3]!) + P('M-9 5Q-12 12 -8 19M0 5Q-3 12 1 20M9 5Q6 12 10 18', 'ring', 'stroke-width:2.4'),
  picture: p => {
    const jelly = (tone: string, other: string, i: number) => live(p, 'bob', 4 + i, i, `${live(p, 'glow', 4, i, C(0, -20, 112, tone, ' opacity=".22"'))}${times(7, k => sway(p, 'swing', -54 + k * 18, 6, 4 + (k % 3), k + i, P(`M0 0C-18 50 18 90 -4 ${130 + (k % 3) * 36}`, `stem ${k % 2 ? 'as' : 'bs'}`, 'stroke-width:5'))).join('')}${P('M-78 8C-82 -96 82 -96 78 8Q58 24 39 8Q20 24 0 8Q-20 24 -39 8Q-58 24 -78 8Z', tone)}${P('M-48 -4C-46 -60 46 -60 48 -4Q24 8 0 -2Q-24 8 -48 -4Z', other, 'opacity:.75')}${C(-20, -44, 7, 'sky', ' opacity=".7"')}${C(10, -52, 5, 'sky', ' opacity=".7"')}`)
    const angler = `${P('M-92 0C-80 -78 30 -96 86 -34C104 -10 104 26 84 44C30 92 -70 70 -92 0Z', 'line')}${P('M-84 0L-150 -44Q-134 0 -150 48Z', 'line')}${P('M100 6C70 -2 40 10 26 34C50 46 84 44 96 26Z', 'far')}${P('M34 28l7 -13 6 13zM52 24l6 -14 7 13zM72 20l6 -13 7 12zM44 40l6 -11 6 11zM64 41l6 -12 6 10z', 'sky')}${C(44, -26, 13, 'sky')}${C(48, -26, 6, 'far')}${P('M10 -70C20 -130 90 -140 116 -96', 'stem')}${live(p, 'glow', 2, 0, C(118, -86, 46, 'c', ' opacity=".4"'))}${C(118, -86, 14, 'c')}${P('M-20 20Q-50 60 -8 62Z', 'a')}`
    return `${stars(p, 19, 70, 640, ['line', 'c', 'a'])}${ground(640, 'far', 60)}${P('M-20 760Q300 700 620 750T1200 730T1640 760V1100H-20Z', 'sky')}${at(1130, 230, 1.25, jelly('b', 'c', 0))}${at(370, 190, 0.95, jelly('a', 'b', 2))}${at(720, 210, 0.5, jelly('c', 'b', 1))}${at(1290, 470, 0.6, jelly('a', 'c', 3))}${at(440, 565, 1, live(p, 'bob', 5, 0, angler))}${times(8, i => sway(p, 'swing', [560, 600, 990, 1030, 1200, 1240, 1280, 1330][i]!, 664, 5 + (i % 3), i, P(`M-7 0C-20 -40 14 -70 -5 ${-90 - (i % 4) * 26}C18 -70 0 -40 9 0Z`, 'leaf'))).join('')}${at(140, 400, 1.6, jelly('b', 'a', 4))}${at(1500, 620, 1.4, jelly('c', 'b', 2))}`
  },
  fly: { how: 'rise', n: 30, secs: [16, 34], size: [0.3, 1.2], body: () => bubble() },
  storm: { how: 'pop', n: 46, secs: [2.4, 5], size: [0.6, 2.4], body: i => C(0, 0, 9, ['c', 'a', 'b'][i % 3]!) + C(0, 0, 20, ['c', 'a', 'b'][i % 3]!, ' opacity=".3"') },
})

const BOLT = 'M4 -20L-12 4H-1L-6 20L13 -5H2Z'
const storm = told(347, {
  loose: 'Driving rain', crop: '270 380 450 300', say: 'spark', sprite: 'beat',
  bit: i => P(BOLT, i % 3 === 1 ? 'a' : 'b'),
  picture: p => {
    const bank = (x: number, y: number, k: number, cls: string, secs: number) => at(x, y, k, live(p, 'drift', secs, x % 13, P('M-250 40C-300 40 -290 -30 -230 -28C-230 -90 -140 -104 -110 -60C-80 -130 40 -130 60 -62C110 -110 200 -80 190 -26C260 -34 280 40 220 40Z', cls)))
    const tower = `${P('M-190 40C-150 -30 -100 -14 -70 -40H76C110 -20 150 -24 196 40Z', 'line')}${P('M-48 -40L-32 -262H32L48 -40Z', 'sky')}${[0, 1, 2].map(i => P(`M${-46 + i * 5} ${-66 - i * 70}L${-43.5 + i * 5} ${-101 - i * 70}H${43.5 - i * 5}L${46 - i * 5} ${-66 - i * 70}Z`, 'c')).join('')}${R(-46, -274, 92, 14, 'line', 3)}${R(-26, -322, 52, 48, 'far')}${live(p, 'glow', 1.6, 0, C(0, -298, 60, 'b', ' opacity=".35"'))}${C(0, -298, 17, 'b')}${P('M-26 -322V-274M0 -322V-274M26 -322V-274', 'ring')}${P('M-38 -320L0 -362L38 -320Z', 'c')}${R(-11, -82, 22, 42, 'far', 10)}`
    return `${live(p, 'glow', 3.6, 0, P('M432 354L1660 150V520L432 366Z', 'b', 'opacity:.35') + P('M408 354L-60 240V470L408 366Z', 'b', 'opacity:.35'))}${bank(300, 150, 1.1, 'far', 26)}${bank(760, 120, 1.3, 'line', 31)}${bank(1240, 160, 1.3, 'a', 27)}${bank(1010, 100, 1, 'far', 22)}${bank(520, 90, 1, 'a', 24)}${bank(40, 110, 1.2, 'line', 29)}${bank(1560, 100, 1.2, 'far', 25)}${at(1190, 330, 7, live(p, 'wink', 1.7, 0, P(BOLT, 'b')))}${at(850, 260, 4.6, live(p, 'wink', 2.3, 1, P(BOLT, 'b')))}${wave(600, 'line', 20)}${at(420, 660, 1, tower)}${at(1010, 640, 0.9, live(p, 'swing', 3, 0, `${P('M-120 -20H124L92 34H-90Z', 'c')}${P('M0 -20V-176', 'branch')}${P('M8 -170Q86 -110 92 -36H8ZM-8 -150Q-60 -100 -74 -36H-8Z', 'sky')}`))}${wave(650, 'leaf', 24, 1)}${wave(740, 'line', 26)}${wave(850, 'leaf', 28, 1)}`
  },
  fly: { how: 'rain', n: 34, secs: [2, 3.4], size: [0.9, 1.5], body: () => P('M0 0L-9 46', 'drop') },
  storm: { how: 'rain', n: 60, secs: [1, 1.8], size: [1.2, 2.4], body: i => (i % 12 ? P('M0 0L-10 54', 'drop') : at(0, 0, 1.6, P(BOLT, 'b'))) },
})

const desert = told(349, {
  loose: 'Blowing sand', crop: '940 420 420 280', say: 'pass', sprite: 'beat',
  bit: i => times(8, k => P('M-3 -9L0 -18L3 -9Z', i % 2 ? 'c' : 'a').replace('/>', ` transform="rotate(${k * 45})"/>`)).join('') + C(0, 0, 8, 'b'),
  picture: p => {
    const cactus = `${P('M-24 0V-210C-24 -246 24 -246 24 -210V0ZM-24 -86H-54C-74 -86 -84 -98 -84 -116V-160C-84 -184 -50 -184 -50 -160V-124H-24ZM24 -60H56C78 -60 88 -74 88 -92V-150C88 -174 54 -174 54 -150V-98H24Z', 'leaf')}${P('M-8 -10V-206M8 -10V-206M-67 -150V-112M71 -140V-90', 'ring', 'opacity:.6')}${C(0, -238, 12, 'c')}${C(-67, -180, 9, 'c')}`
    const camel = `${P('M-70 -74C-66 -100 -46 -100 -38 -118C-28 -138 -10 -138 0 -114C6 -104 14 -104 20 -118C30 -138 50 -134 56 -108C62 -96 74 -92 82 -104L96 -146C100 -160 130 -162 138 -146L136 -134L114 -130L100 -80C92 -58 74 -52 62 -48V0H48V-48H-44V0H-58V-50C-68 -56 -72 -64 -70 -74Z', 'line')}${P('M-30 -116L34 -112L42 -72H-36Z', 'c')}${P('M-34 -88H40', 'ring bs')}${P('M-70 -76q-12 14 -6 32', 'ring')}`
    return `${live(p, 'glow', 6, 0, C(760, 420, 190, 'b', ' opacity=".4"'))}${C(760, 430, 126, 'a')}${stars(p, 23, 44, 360, ['line', 'b'])}${P('M-20 560Q180 440 400 520T820 540T1240 480T1640 560V1100H-20Z', 'far')}${P('M-20 640C200 560 360 560 520 620C700 690 900 560 1120 600S1460 660 1640 600V1100H-20Z', 'b')}${P('M520 620C420 640 360 700 300 780C420 720 640 700 700 652C640 660 580 644 520 620ZM1120 600C1050 630 1020 690 980 760C1100 700 1260 690 1330 640C1260 640 1180 624 1120 600Z', 'a')}${P('M-20 860C300 740 600 830 860 850S1360 760 1640 830V1100H-20Z', 'a')}${at(380, 664, 1.15, cactus)}${at(520, 660, 0.5, cactus)}${at(1290, 640, 0.6, cactus)}${[0, 1, 2].map(i => at(960 + i * 128, 616 - i * 6, 0.8, live(p, 'sway', 2, i * 0.7, camel))).join('')}${at(1240, 230, 1, live(p, 'bob', 4, 0, P('M-60 0C-34 -20 -14 -10 0 6C14 -10 34 -20 60 0C34 -8 14 4 0 20C-14 4 -34 -8 -60 0Z', 'line')))}`
  },
  fly: { how: 'east', n: 20, secs: [9, 18], size: [0.8, 1.6], band: [420, 940], body: i => P(`M0 0Q40 -12 80 0T${150 + (i % 3) * 40} 0`, i % 2 ? 'ring as' : 'ring', 'stroke-width:3;opacity:.8') },
  storm: { how: 'east', n: 56, secs: [2.4, 4.6], size: [0.8, 2], body: i => (i % 4 ? P('M0 0Q50 -14 100 0T200 0', i % 2 ? 'ring as' : 'ring bs', 'stroke-width:4') : C(0, 0, 9, 'c')) },
})

const FLAME = 'M0 17C-15 13 -14 -2 -5 -9C-5 -3 -1 -2 1 -5C3 -10 0 -16 -1 -20C10 -14 16 0 12 9C10 14 5 17 0 17Z'
const volcano = told(353, {
  loose: 'Flying embers', crop: '270 400 420 280', say: 'hop', sprite: 'beat',
  bit: i => (i % 3 === 2 ? P('M0 -16C10 -10 13 2 11 8C8 18 -8 18 -11 8C-13 2 -10 -10 0 -16Z', 'sky') + C(-3, 2, 3, 'leaf') + C(5, -4, 2.4, 'leaf') + C(3, 9, 3, 'leaf') : P(FLAME, i % 2 ? 'b' : 'a')),
  picture: p => {
    const fern = (x: number, k: number, i: number) => sway(p, 'sway', x, 660, 6 + i, i, at(0, 0, k, `${P('M-10 0Q-4 -100 6 -190H20Q12 -100 12 0Z', 'line')}${times(8, j => P('M0 0C26 -40 80 -46 124 -4C86 -14 40 0 0 0Z', 'leaf').replace('/>', ` transform="translate(12 -190) rotate(${-205 + j * 34})"/>`)).join('')}`))
    const longneck = `${P('M-150 -30C-210 -34 -240 -10 -262 14C-226 12 -190 14 -150 4C-130 -4 -120 -4 -112 0V0H-76V-34H20V0H56V-46C76 -66 80 -100 86 -150C90 -190 92 -214 110 -220C124 -210 158 -212 164 -226C168 -246 140 -262 112 -260C66 -256 54 -218 46 -170C40 -130 20 -116 -20 -116C-80 -116 -110 -90 -150 -30Z', 'leaf')}${C(124, -240, 5, 'line')}${times(6, i => C(-100 + i * 26, -76 - (i % 2) * 18, 9, 'c', ' opacity=".6"')).join('')}`
    return `${stars(p, 29, 34, 330, ['line', 'b'])}${times(9, i => at(1090 + [0, 46, -30, 70, 10, 100, -10, 130, 60][i]!, 330 - i * 30, 1, live(p, 'bob', 4 + (i % 3), i, C(0, 0, 34 + i * 7, i % 2 ? 'c' : 'far', ' opacity=".8"')))).join('')}${P('M700 664C880 600 980 470 1040 350H1150C1210 470 1330 600 1480 664Z', 'line')}${E(1095, 350, 56, 15, 'a')}${live(p, 'glow', 2, 0, C(1095, 344, 86, 'a', ' opacity=".35"'))}${P('M1048 352C1060 420 1020 470 1040 540C1050 590 1010 620 1000 664H1050C1056 620 1090 590 1080 540C1070 480 1100 470 1092 400C1100 460 1130 500 1126 560C1124 600 1160 630 1166 664H1210C1200 610 1160 590 1164 540C1166 480 1140 420 1142 352Z', 'a')}${P('M1066 354C1070 430 1040 470 1056 540C1062 590 1030 620 1024 664H1040C1040 620 1072 590 1068 540C1058 470 1084 430 1080 354Z', 'b')}${ground(664, 'far', 18)}${at(500, 664, 1, live(p, 'sway', 6, 0, longneck))}${fern(310, 1.2, 0)}${fern(668, 0.7, 2)}${fern(1320, 1.1, 1)}${fern(120, 1.7, 3)}${fern(1520, 1.6, 2)}${P('M-20 760Q400 720 800 770T1640 750V1100H-20Z', 'leaf', 'opacity:.7')}`
  },
  fly: { how: 'rise', n: 30, secs: [9, 18], size: [0.3, 0.9], body: i => C(0, 0, 9, i % 2 ? 'a' : 'b') + C(0, 0, 18, 'a', ' opacity=".25"') },
  storm: { how: 'toss', n: 52, secs: [2.2, 4.4], size: [0.8, 2], body: i => P(FLAME, i % 2 ? 'b' : 'a') },
})

const penguin = `${P('M-34 0C-46 -50 -36 -104 0 -112C36 -104 46 -50 34 0Z', 'c')}${P('M-22 0C-30 -40 -24 -74 0 -78C24 -74 30 -40 22 0Z', 'sky')}${P('M-38 -66Q-66 -40 -56 -14Q-42 -26 -34 -44ZM38 -66Q66 -40 56 -14Q42 -26 34 -44Z', 'c')}${P('M-24 -88C-20 -104 -4 -102 0 -90C4 -102 20 -104 24 -88C22 -74 -22 -74 -24 -88Z', 'sky')}${C(-9, -88, 3.4, 'line')}${C(9, -88, 3.4, 'line')}${P('M-7 -82H7L0 -72Z', 'b')}${E(-14, 2, 15, 6, 'b')}${E(14, 2, 15, 6, 'b')}`
const arctic = told(359, {
  loose: 'Falling snow', crop: '270 400 420 280', say: 'hop', sprite: 'swing',
  bit: i => (i % 3 === 1 ? at(0, 13, 0.25, penguin) : P(FLAKE, 'flake', 'stroke-width:3')),
  picture: p => {
    const berg = (k: number) => at(0, 0, k, `${P('M-190 0L-150 -110L-96 -96L-40 -210L30 -240L74 -150L120 -160L190 0Z', 'a')}${P('M-190 0L-150 -110L-120 -40L-60 0ZM-40 -210L30 -240L0 -130L-50 -60ZM74 -150L120 -160L130 -70L96 0Z', 'sky')}`)
    const whale = `${P('M-150 30C-150 -60 -60 -92 30 -80C100 -70 130 -20 176 -30C196 -40 196 -74 186 -90C214 -92 226 -64 220 -50C244 -56 262 -40 258 -22C230 -24 214 -8 196 6C170 28 130 34 100 34Z', 'c')}${P('M-148 14C-90 34 -20 34 30 22C10 40 -60 48 -146 34Z', 'sky')}${C(-92, -10, 6, 'sky')}${live(p, 'glow', 2, 0, P('M-40 -90C-40 -130 -80 -140 -84 -118M-40 -90C-40 -138 4 -144 4 -118M-40 -90V-150', 'branch as', 'stroke-width:7'))}`
    const igloo = `${P('M-100 0A100 92 0 0 1 100 0Z', 'sky')}${P('M-100 0A100 92 0 0 1 100 0ZM-88 -40H88M-58 -74H58M-50 0V-40M0 -40V-74M50 0V-40M-30 -74V-90M26 -74V-90M-70 -40V-60M64 -40V-66', 'ring')}${P('M46 0V-34C46 -62 104 -62 104 -34V0Z', 'a')}${P('M58 0V-30C58 -48 92 -48 92 -30V0Z', 'line')}`
    return `${C(1180, 170, 60, 'b', ' opacity=".7"')}${cloud(p, 420, 130, 1.1, 21)}${cloud(p, 900, 170, 0.9, 25)}${at(690, 590, 1.1, berg(0.9))}${at(1230, 590, 1, berg(1.15))}${at(330, 590, 1, berg(0.8))}${at(1500, 600, 1, berg(1.3))}${P('M-20 588H1640V1100H-20Z', 'leaf')}${ripples(p, 29, 30, 600, 720)}${at(1050, 630, 0.95, live(p, 'bob', 5, 0, whale))}${P('M-20 640C120 610 420 626 640 640Q720 650 700 668C500 700 200 690 -20 720Z', 'sky')}${P('M-20 740Q500 700 900 760T1640 730V1100H-20Z', 'sky')}${at(330, 640, 0.95, igloo)}${at(480, 654, 0.95, live(p, 'sway', 2, 0, penguin))}${at(556, 658, 0.72, live(p, 'sway', 1.6, 1, penguin))}${at(616, 660, 0.56, live(p, 'sway', 1.4, 0.5, penguin))}${at(1290, 860, 1, live(p, 'sway', 2, 1, penguin))}`
  },
  fly: { how: 'sink', n: 36, secs: [16, 32], size: [0.6, 1.4], body: i => (i % 3 ? C(0, 0, 6, i % 2 ? 'sky' : 'a') : P(FLAKE, 'flake')) },
  storm: { how: 'west', n: 60, secs: [2.4, 5], size: [0.8, 2], body: i => (i % 4 ? C(0, 0, 7, i % 2 ? 'sky' : 'a') : P(FLAKE, 'flake')) },
})

export const SKIES: Record<string, Telling> = { aurora, galaxy, saturn, moonbase, reef, deepsea, storm, desert, volcano, arctic }
export const SKY_STYLES = {
  aurora: shaped([18, 18, 18, 2], 10, 1),
  galaxy: shaped([32, 32, 32, 32], 18, 1),
  saturn: shaped([34, 12, 34, 12], 16, 2),
  moonbase: shaped([12, 12, 12, 12], 6, 2, 'mono'),
  reef: shaped([28, 16, 28, 4], 16, 2),
  deepsea: shaped([32, 32, 14, 14], 16, 1),
  storm: shaped([3, 14, 3, 14], 5, 2),
  desert: shaped([36, 36, 4, 4], 14, 1, 'serif'),
  volcano: shaped([10, 26, 2, 26], 8, 2),
  arctic: shaped([4, 16, 28, 16], 12, 1),
}
