// Storybook: ten made-up places, from a house of cats to a dragon's castle. Told in short (pen.ts).
// The app's panels and the band cover the sides and the foot, so subjects stand near x 300-520 and 1100-1320, on y 655.
import { at, belt, C, cloud, E, ground, live, P, R, shaped, spun, stars, star, strew, sway, type Telling, times, told } from './pen'

const FLAME = 'M0 17C-15 13 -14 -2 -5 -9C-5 -3 -1 -2 1 -5C3 -10 0 -16 -1 -20C10 -14 16 0 12 9C10 14 5 17 0 17Z'
/** A picture in squares, a letter a tone, a dot for nothing. */
const pixels = (rows: string[], size: number, tones: Record<string, string>) => {
  const [w, h] = [rows[0]!.length, rows.length]
  return Object.entries(tones).map(([letter, cls]) => P(rows.flatMap((line, y) => [...line.matchAll(new RegExp(`${letter}+`, 'g'))].map(m => `M${(m.index - w / 2) * size} ${(y - h / 2) * size}h${m[0].length * size}v${size}h${-m[0].length * size}z`)).join(''), cls)).join('')
}

const paw = (tone: string) => `${P('M0 -2C9 -2 14 7 11 13C8 18 4 14 0 14S-8 18 -11 13C-14 7 -9 -2 0 -2Z', tone)}${E(-13, -4, 4.4, 6, tone)}${E(-5, -12, 4.6, 6.4, tone)}${E(5, -12, 4.6, 6.4, tone)}${E(13, -4, 4.4, 6, tone)}`
const cats = told(401, {
  loose: 'Floating yarn', crop: '290 400 420 280', say: 'hop', sprite: 'beat',
  bit: i => paw(['a', 'c', 'b'][i % 3]!),
  picture: p => {
    const face = (y: number, ear: string) => `${P(`M-40 ${y}L-44 ${y - 58}L-12 ${y - 34}H12L44 ${y - 58}L40 ${y}Z`, 'inherit')}${P(`M-36 ${y - 26}L-38 ${y - 46}L-22 ${y - 32}ZM36 ${y - 26}L38 ${y - 46}L22 ${y - 32}Z`, ear)}${E(0, y, 47, 38, 'inherit')}${P(`M-24 ${y - 2}q8 8 16 0M8 ${y - 2}q8 8 16 0M-6 ${y + 14}q3 5 6 0q3 5 6 0`, 'ring')}${P(`M-5 ${y + 8}h10l-5 6z`, ear)}${P(`M-34 ${y + 10}l-26 -4M-34 ${y + 17}l-26 5M34 ${y + 10}l26 -4M34 ${y + 17}l26 5`, 'ring', 'stroke-width:2')}`
    const sitting = (tone: string, stripe: string, i: number) => `${sway(p, 'swing', 50, -14, 2.6, i, P('M0 0C70 10 96 -40 70 -78C58 -92 76 -108 92 -92C122 -44 88 36 4 26Z', tone))}${P('M-66 0C-84 -70 -50 -140 0 -140S84 -70 66 0Z', tone)}${P('M-26 -2C-30 -60 -16 -84 0 -84S30 -60 26 -2Z', 'sky')}${P('M-66 -56l28 6M-62 -34l26 2M66 -56l-28 6M62 -34l-26 2', `stem ${stripe}s`, 'stroke-width:8')}${E(-24, -2, 22, 11, tone)}${E(24, -2, 22, 11, tone)}${face(-168, 'c').replaceAll('inherit', tone)}`
    const loaf = (tone: string) => `${P('M-104 0C-116 -56 -70 -78 0 -78S124 -60 114 0Z', tone)}${P('M100 -12C150 -10 156 -52 130 -60C150 -76 180 -40 164 -8C150 14 110 8 96 4Z', tone)}${at(-64, -20, 0.86, face(-52, 'c').replaceAll('inherit', tone))}`
    const yarn = (tone: string) => `${C(0, 0, 30, tone)}${P('M-27 -10Q0 -30 24 -18M-30 4Q0 -18 29 -4M-24 18Q4 -4 29 10M-8 -28Q-22 0 -4 29M10 -28Q-2 0 16 25', 'ring', 'stroke-width:2.6')}`
    return `${times(28, i => at(60 + (i % 7) * 240 + (Math.floor(i / 7) % 2) * 120, 110 + Math.floor(i / 7) * 150, 1.5, paw('far'), (i * 47) % 60 - 30)).join('')}${R(650, 90, 250, 290, 'line', 14)}${R(664, 104, 222, 262, 'far', 8)}${C(820, 176, 34, 'b')}${star(706, 150, 0.5, 'b')}${star(740, 230, 0.4, 'b')}${P('M664 330Q730 280 790 320T886 306V366H664Z', 'leaf')}${P('M775 104V366M664 236H886', 'stem', 'stroke-width:9')}${R(636, 376, 278, 18, 'line', 5)}${R(1040, 300, 300, 18, 'line', 5)}${P('M1080 318V360M1300 318V360', 'stem')}${at(1190, 300, 1, live(p, 'sway', 4, 0, loaf('b')))}${at(455, 655, 1.15, sitting('a', 'b', 0))}${at(640, 656, 0.72, sitting('c', 'b', 2).replaceAll('class="c"', 'class="line"'))}${at(1110, 632, 1, `${P('M26 14Q80 40 130 20T230 26', 'stem cs')}${yarn('c')}`)}${at(1230, 655, 1, `${P('M-90 0C-96 -46 -70 -56 0 -56S96 -46 90 0Z', 'leaf')}${E(0, -50, 74, 15, 'sky')}`)}${ground(664, 'far', 6)}${at(330, 460, 1, `${R(-12, 0, 24, 200, 'line')}${R(-60, -14, 120, 20, 'leaf', 8)}`)}${at(1500, 660, 1.5, sitting('b', 'a', 1))}${at(100, 660, 1.5, sitting('b', 'a', 3))}`
  },
  fly: { how: 'hover', n: 9, secs: [14, 24], size: [0.5, 1], band: [90, 600], body: (i, p) => spun(p, 9 + (i % 4), `${C(0, 0, 24, ['a', 'c', 'leaf'][i % 3]!)}${P('M-21 -8Q0 -24 19 -14M-24 3Q0 -14 23 -3M-19 14Q3 -3 23 8M22 8q14 20 34 12', 'ring', 'stroke-width:2.4')}`) },
  storm: { how: 'pop', n: 46, secs: [2, 4], size: [1, 2.6] },
})

const donut = (tone: string) => `${C(0, 0, 16, 'a')}${P('M-14 -3C-12 -18 12 -18 14 -2C16 8 8 8 6 12C2 16 -3 10 -7 13C-14 12 -17 5 -14 -3Z', tone)}${C(0, 0, 5, 'sky')}${P('M-9 -5l4 -3M5 -10l3 3M9 1l-4 3M-9 5l3 2', 'ring', 'stroke-width:2.2')}`
const bakery = told(409, {
  loose: 'Falling sugar', crop: '280 370 450 300', say: 'spin', sprite: 'swing',
  bit: i => donut(['c', 'b', 'leaf'][i % 3]!),
  picture: p => {
    const loaf = `${P('M-52 0C-66 -20 -56 -50 -28 -48C-14 -60 14 -60 28 -48C56 -50 66 -20 52 0Z', 'a')}${P('M-28 -36q8 12 2 24M0 -42q8 14 2 28M28 -36q8 12 2 24', 'stem bs')}`
    const croissant = `${P('M-54 -2C-56 -50 56 -50 54 -2C44 6 36 -4 28 -10C10 -20 -10 -20 -28 -10C-36 -4 -44 6 -54 -2Z', 'b')}${P('M-24 -36L-14 -16M0 -38V-18M24 -36L14 -16', 'ring')}`
    const baguette = P('M-70 -4C-70 -24 -50 -26 0 -26S70 -24 70 -4C70 2 -70 2 -70 -4Z', 'a') + P('M-42 -22l14 16M-14 -24l14 18M14 -24l14 18M40 -22l12 14', 'stem bs')
    const cupcake = (t: string) => `${P('M-22 0L-28 -30H28L22 0Z', 'line')}${P('M-32 -28C-40 -50 -16 -54 -14 -62C-6 -78 10 -76 14 -62C20 -52 40 -48 32 -28Z', t)}${C(0, -76, 7, 'c')}`
    const shelf = (x: number, y: number, w: number, goods: string[]) => `${goods.map((g, i) => at(x + ((i + 0.5) / goods.length) * w, y, 0.9, g)).join('')}${R(x - 10, y, w + 20, 14, 'line', 4)}${P(`M${x + 20} ${y + 14}l0 26M${x + w - 20} ${y + 14}l0 26`, 'stem')}`
    const cake = `${E(0, 0, 150, 16, 'line')}${R(-12, 0, 24, 64, 'line')}${E(0, 70, 70, 12, 'line')}${P('M-116 -4V-84H116V-4Z', 'b')}${P('M-116 -84C-116 -104 116 -104 116 -84V-62Q96 -34 77 -62Q58 -40 39 -62Q19 -30 0 -62Q-19 -40 -39 -62Q-58 -32 -77 -62Q-96 -42 -116 -62Z', 'c')}${P('M-80 -92V-154H80V-92Z', 'sky')}${P('M-80 -154C-80 -170 80 -170 80 -154V-138Q60 -114 40 -138Q20 -116 0 -138Q-20 -112 -40 -138Q-60 -118 -80 -138Z', 'a')}${times(5, i => at(-60 + i * 30, -172, 0.8, `${P('M0 14C-16 2 -12 -12 0 -10C12 -12 16 2 0 14Z', 'c')}${P('M-6 -10L0 -18L6 -10Z', 'leaf')}`)).join('')}${times(9, i => C(-96 + i * 24, -20, 5, 'sky')).join('')}`
    const lamp = (x: number, h: number, i: number) => sway(p, 'sway', x, 100, 6 + i, i, `${P(`M0 0V${h}`, 'stem')}${live(p, 'glow', 4, i, P(`M-30 ${h + 40}L-90 ${h + 210}H90L30 ${h + 40}Z`, 'b', 'opacity:.3'))}${C(0, h + 42, 14, 'b')}${P(`M-46 ${h + 40}C-44 ${h - 6} 44 ${h - 6} 46 ${h + 40}Z`, 'c')}`)
    return `${times(15, i => { const x = -50 + i * 116; return P(`M${x} 0H${x + 116}V108A58 44 0 0 1 ${x} 108Z`, i % 2 ? 'sky' : 'c') }).join('')}${P('M-20 90H1640', 'ring')}${lamp(470, 70, 0)}${lamp(800, 40, 1)}${lamp(1130, 70, 2)}${shelf(1080, 400, 240, [loaf, croissant])}${shelf(1060, 530, 270, [baguette, loaf])}${at(1110, 656, 1, cupcake('c'))}${at(1180, 656, 1, cupcake('leaf'))}${at(1250, 656, 1, cupcake('b'))}${at(1316, 656, 1, cupcake('c'))}${at(455, 584, 1.05, cake)}${at(640, 656, 1.1, croissant)}${at(740, 656, 0.9, donut('c'))}${R(-20, 656, 1660, 444, 'far')}${P('M-20 662H1640', 'branch')}${shelf(20, 420, 220, [loaf, baguette])}${shelf(1380, 420, 220, [croissant, loaf])}`
  },
  fly: { how: 'sink', n: 34, secs: [16, 30], size: [0.3, 0.9], body: i => (i % 4 ? C(0, 0, 7, 'sky') : P('M0 9C-10 1 -8 -8 0 -5C8 -8 10 1 0 9Z', 'c')) },
  storm: { how: 'toss', n: 42, secs: [2.8, 5], size: [1, 2] },
})

const bar = (tone: string, turn: number) => `<rect x="-10" y="-3.5" width="20" height="7" rx="3.5" class="${tone}" transform="rotate(${turn % 180})"/>`
const candy = told(419, {
  loose: 'Falling sprinkles', crop: '280 330 480 320', say: 'flip', sprite: 'swing',
  bit: i => { const t = ['a', 'b', 'c', 'leaf'][i % 4]!; return `${P('M-10 0L-22 -9V9ZM10 0L22 -9V9Z', t)}${C(0, 0, 12, t)}${P('M-6 -9Q2 0 -4 10M4 -11Q10 0 5 11', 'ring', 'opacity:.4;stroke-width:3')}` },
  picture: p => {
    const lolly = (x: number, y: number, k: number, tone: string, other: string, i: number) => sway(p, 'sway', x, y, 5 + i, i, at(0, 0, k, `${R(-8, -210, 16, 210, 'sky', 7)}${C(0, -262, 78, tone)}${P('M0 -262C16 -282 40 -262 26 -240C6 -214 -40 -232 -38 -268C-34 -312 30 -322 54 -282C76 -236 44 -196 4 -192', `branch ${other}s`, 'stroke-width:15')}${P('M-24 -196L-44 -176L-40 -206ZM24 -196L44 -176L40 -206Z', other)}`))
    const cane = (x: number, y: number, k: number, flip = 1) => `<g transform="translate(${x} ${y}) scale(${k * flip} ${k})">${P('M0 0V-150C0 -200 70 -200 70 -150V-134', 'branch', 'stroke-width:30')}${times(6, i => P(`M-14 ${-12 - i * 26}l28 -14`, 'stem as', 'stroke-width:11')).join('')}${P('M4 -176l20 18M34 -188l4 24M66 -172l-14 16M56 -142h28', 'stem as', 'stroke-width:11')}</g>`
    const gum = (x: number, y: number, k: number, tone: string) => at(x, y, k, P('M-40 0C-40 -70 -26 -86 0 -86S40 -70 40 0Q0 14 -40 0Z', tone) + times(8, i => C(-24 + (i % 4) * 16, -24 - Math.floor(i / 4) * 28, 3, 'sky')).join(''))
    const icecream = `${P('M-60 -120L0 60L60 -120Z', 'c')}${P('M-46 -80L20 0M-20 -110L36 -46M46 -80L-20 0M20 -110L-36 -46', 'ring')}${C(-32, -140, 44, 'a')}${C(34, -140, 44, 'b')}${C(0, -196, 46, 'leaf')}${P('M-74 -128Q-60 -104 -44 -122Q-28 -98 -8 -122Q10 -100 28 -122Q46 -100 76 -128Z', 'a')}${C(0, -246, 13, 'c')}`
    return `${P('M100 560A700 560 0 0 1 1500 560', 'branch as', 'stroke-width:34;opacity:.5')}${P('M136 560A664 524 0 0 1 1464 560', 'branch cs', 'stroke-width:34;opacity:.5')}${P('M172 560A628 488 0 0 1 1428 560', 'branch bs', 'stroke-width:34;opacity:.5')}${cloud(p, 560, 190, 1.4, 21)}${cloud(p, 1010, 160, 1.2, 17)}${cloud(p, 1320, 260, 1, 24)}${ground(570, 'b', 70)}${ground(640, 'a', 40)}${lolly(380, 664, 1.05, 'c', 'a', 0)}${lolly(520, 664, 0.72, 'leaf', 'b', 1)}${lolly(1260, 664, 1.1, 'b', 'a', 2)}${gum(620, 664, 0.9, 'c')}${gum(690, 668, 0.7, 'leaf')}${cane(1070, 668, 0.9)}${gum(1160, 664, 0.8, 'leaf')}${at(960, 600, 0.55, icecream)}${ground(664, 'far', 12)}${lolly(120, 760, 1.5, 'b', 'c', 2)}${lolly(1500, 760, 1.5, 'leaf', 'c', 1)}`
  },
  fly: { how: 'sink', n: 40, secs: [14, 26], size: [0.7, 1.5], body: i => bar(['a', 'b', 'c', 'leaf'][i % 4]!, i * 40) },
  storm: { how: 'fall', n: 60, secs: [2.6, 5], size: [0.8, 1.7] },
})

const COIN = ['..xxx..', '.xxoxx.', 'xxoxxxx', 'xxoxxxx', 'xxoxxxx', '.xxoxx.', '..xxx..']
const GEM = ['.xxxxx.', 'xooxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...']
const arcade = told(421, {
  loose: 'Floating coins', crop: '280 330 480 320', say: 'hop', sprite: 'beat',
  bit: i => [P('M-15 -9H-11V-13H-4V-9H4V-13H11V-9H15V0H11V4H7V9H3V13H-3V9H-7V4H-11V0H-15Z', 'c') + P('M-11 -9H-6V-4H-11Z', 'sky'), P('M-9 -15H9V-9H15V9H9V15H-9V9H-15V-9H-9Z', 'b') + P('M-2 -9H2V9H-2Z', 'sky'), P('M-11 -13H11V-9H15V-3H11V2H7V7H3V13H-3V7H-7V2H-11V-3H-15V-9H-11Z', 'leaf') + P('M-9 -9H-3V-5H-9Z', 'sky')][i % 3]!,
  picture: p => {
    const cloudy = ['....xxxx....', '..xxxxxxxx..', '.xxxxxxxxxx.', 'xxxxxxxxxxxx', 'xxxxxxxxxxxx']
    // A saucer, and a sprout with a leaf on its head: both this game's own.
    const visitor = (tone: string) => pixels(['....ooo....', '...ooooo...', '.xxxxxxxxx.', 'xxoxxoxxoxx', '.xxxxxxxxx.', '...x...x...'], 9, { x: tone, o: 'sky' })
    const hero = pixels(['..gg..gg..', '...gggg...', '....gg....', '..ssssss..', '.ssssssss.', '.ssossoss.', '.ssssssss.', '.sccsccss.', '..ssssss..', '..ll..ll..'], 13, { g: 'leaf', s: 'b', o: 'line', c: 'c', l: 'line' })
    const block = (x: number, y: number, tone: string) => `${R(x, y, 44, 44, tone)}${P(`M${x + 6} ${y + 38}V${y + 6}H${x + 38}`, 'ring', 'opacity:.6')}${R(x + 17, y + 17, 10, 10, 'sky')}`
    const tree = pixels(['...xxx...', '..xxxxx..', '.xxxxoxx.', 'xxoxxxxxx', 'xxxxxxxxx', '.xxxxxxx.', '....t....', '....t....', '....t....'], 17, { x: 'leaf', o: 'b', t: 'line' })
    return `${at(420, 170, 9, pixels(cloudy, 1.6, { x: 'far' }))}${at(840, 130, 7, pixels(cloudy, 1.6, { x: 'far' }))}${at(1270, 440, 7, pixels(cloudy, 1.6, { x: 'far' }))}${times(26, i => R((i * 353) % 1600, 60 + ((i * 197) % 420), 7, 7, i % 2 ? 'line' : 'b')).join('')}${at(1130, 190, 1, live(p, 'ripple', 4, 0, visitor('c')))}${at(1270, 190, 1, live(p, 'ripple', 4, 0, visitor('leaf')))}${at(1200, 290, 1, live(p, 'ripple', 4, 0, visitor('a')))}${at(690, 220, 0.8, live(p, 'ripple', 5, 2, visitor('a')))}${block(500, 420, 'b')}${block(548, 420, 'a')}${block(596, 420, 'b')}${block(1040, 470, 'a')}${block(1088, 470, 'b')}${block(1136, 470, 'a')}${[522, 618, 1110].map((x, i) => at(x, [376, 376, 426][i]!, 1.2, live(p, 'bob', 1.2, i, pixels(COIN, 5, { x: 'b', o: 'sky' })))).join('')}${at(400, 590, 1, live(p, 'bob', 1.4, 0, hero))}${at(1270, 583, 1, tree)}${at(570, 604, 0.7, tree)}${times(24, i => `${R(i * 68 - 10, 660, 66, 30, 'leaf')}${R(i * 68 - 10, 690, 66, 60, i % 2 ? 'a' : 'far')}${R(i * 68 - 10, 750, 66, 60, i % 2 ? 'far' : 'a')}`).join('')}${R(-20, 810, 1660, 300, 'far')}${at(960, 600, 1, live(p, 'glow', 2, 0, pixels(GEM, 14, { x: 'c', o: 'sky' })))}${at(130, 540, 2, tree)}${at(1500, 540, 2, tree)}`
  },
  fly: { how: 'rise', n: 16, secs: [18, 32], size: [0.6, 1.2], body: i => pixels(COIN, 5, { x: i % 3 ? 'b' : 'a', o: 'sky' }) },
  storm: { how: 'fall', n: 44, secs: [2, 4.4], size: [0.9, 1.9], body: i => (i % 2 ? pixels(['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'], 4.4, { x: 'c' }) : P('M-15 -9H-9V-15H9V-9H15V9H9V15H-9V9H-15Z', ['b', 'a', 'leaf'][(i / 2) % 3]!)) },
})

const vapor = told(431, {
  loose: 'Shooting stars', crop: '580 180 440 293', say: 'spark', sprite: 'beat',
  bit: i => [P('M0 -16L15 11H-15Z', 'c'), C(0, 0, 13, 'a') + C(0, 0, 6, 'sky'), P('M-12 -12H12V12H-12Z', 'b')][i % 3]!,
  picture: p => {
    const palm = (x: number, k: number, i: number) => sway(p, 'sway', x, 660, 7 + i, i, at(0, 0, k, `${P('M-9 0Q30 -170 6 -330H20Q50 -170 12 0Z', 'line')}${times(9, j => P('M0 0C34 -40 96 -38 138 14C96 -8 46 4 0 0Z', 'leaf').replace('/>', ` transform="translate(13 -330) rotate(${-212 + j * 30})"/>`)).join('')}`))
    return `${stars(p, 37, 70, 460, ['c', 'a', 'b'])}${live(p, 'glow', 6, 0, C(800, 400, 260, 'a', ' opacity=".25"'))}<g transform="translate(800 410)">${([[-190, -90, 'b'], [-84, -40, 'b'], [-30, 6, 'a'], [18, 50, 'a'], [64, 92, 'a'], [108, 132, 'a'], [150, 168, 'a']] as const).map(([a, b, t]) => belt(190, a, b, t)).join('')}</g>${P('M-20 640L120 500L230 600L380 440L520 610L640 540L740 640ZM860 640L980 530L1090 610L1230 430L1370 590L1480 480L1640 640Z', 'far')}${P('M120 500L150 640M380 440L330 640M380 440L450 640M1230 430L1180 640M1230 430L1300 640M1480 480L1500 640M-20 640L120 500L230 600L380 440L520 610L640 540L740 640M860 640L980 530L1090 610L1230 430L1370 590L1480 480L1640 640', 'ring cs')}${R(-20, 640, 1660, 470, 'sky')}${times(33, i => P(`M${800 + (i - 16) * 34} 640L${800 + (i - 16) * 210} 1100`, 'ring as')).join('')}${times(11, i => P(`M-20 ${Math.round(640 + 5 * i + 3.6 * i * i)}H1640`, 'ring as')).join('')}${palm(380, 1, 0)}${palm(480, 0.7, 1)}${palm(1230, 1, 2)}${palm(100, 1.5, 1)}${palm(1500, 1.5, 0)}`
  },
  fly: { how: 'shoot', n: 6, secs: [8, 15], size: [0.8, 1.7], band: [60, 460], body: i => P('M0 0L110 -70', `ring ${['cs', 'as', 'bs'][i % 3]}`, 'stroke-width:5') + star(0, 0, 0.6, ['c', 'a', 'b'][i % 3]) },
  storm: { how: 'east', n: 44, secs: [1.8, 4], size: [0.8, 2], body: i => R(-90, -3, 180, 7, ['a', 'c', 'b', 'leaf'][i % 4]!, 3) + R(100, -3, 16, 7, ['a', 'c', 'b', 'leaf'][i % 4]!, 3) },
})

const dragon = told(433, {
  loose: 'Flying embers', crop: '270 160 540 360', say: 'lift', sprite: 'beat',
  bit: i => (i % 3 === 1 ? P('M0 -16L14 -4L0 16L-14 -4Z', 'a') + P('M-14 -4H14M0 -16L-5 -4L0 16L5 -4Z', 'ring', 'stroke-width:2') : P(FLAME, i % 3 ? 'c' : 'b')),
  picture: p => {
    const tower = (x: number, w: number, h: number, roof: string, i: number) => at(x, 0, 1, `${R(-w / 2, -h, w, h, 'line')}${times(4, k => R(-w / 2 - 6 + k * ((w + 12 - 14) / 3), -h - 16, 14, 20, 'line')).join('')}${P(`M${-w / 2 - 12} ${-h - 14}L0 ${-h - 14 - w * 1.5}L${w / 2 + 12} ${-h - 14}Z`, roof)}${P(`M0 ${-h - 14 - w * 1.5}V${-h - 60 - w * 1.5}`, 'ring')}${sway(p, 'swing', 0, Math.round(-h - 60 - w * 1.5), 2 + i * 0.4, i, P('M0 0L40 11L0 24Z', 'c'))}${live(p, 'glow', 3 + i, i, P(`M-9 ${-h + 60}V${-h + 36}Q0 ${-h + 20} 9 ${-h + 36}V${-h + 60}Z`, 'b'))}`)
    const castle = `${tower(-70, 60, 260, 'c', 0)}${tower(70, 64, 310, 'leaf', 1)}${tower(0, 74, 200, 'c', 2)}${R(-128, -120, 256, 120, 'line')}${times(8, i => R(-128 + i * 34, -138, 20, 22, 'line')).join('')}${tower(-134, 50, 150, 'leaf', 1)}${tower(136, 50, 170, 'c', 2)}${P('M-32 0V-56Q0 -96 32 -56V0Z', 'far')}${P('M-18 0V-66M0 0V-76M18 0V-66M-32 -30H32', 'ring')}`
    const wing = P('M0 0C-20 -70 -60 -130 -130 -150C-118 -124 -122 -104 -138 -92C-112 -88 -102 -72 -108 -50C-84 -52 -66 -40 -62 -16C-40 -24 -16 -16 0 0Z', 'c') + P('M0 0L-130 -150M-6 -8L-138 -92M-12 -8L-108 -50', 'ring')
    const beast = `<g transform="translate(20 -20)">${live(p, 'swing', 1.6, 1, `<g transform="scale(-.8 .9)">${wing}</g>`)}</g>${P('M-60 30C-140 40 -190 0 -240 40C-256 54 -276 44 -286 28C-280 66 -250 78 -228 60C-180 24 -140 90 -50 68Z', 'a')}${P('M-280 30L-306 14L-300 48Z', 'c')}${P('M-70 50C-66 -10 0 -30 50 -14C90 -4 96 -60 130 -86C146 -100 170 -102 190 -92L226 -78C236 -70 230 -58 216 -58L176 -56C158 -50 150 -20 128 10C100 60 30 84 -20 80C-50 78 -72 70 -70 50Z', 'a')}${P('M-40 66C10 74 80 56 112 12C100 56 50 80 0 80C-20 80 -36 76 -40 66Z', 'b')}${P('M140 -92L128 -124L156 -100ZM160 -100L158 -132L178 -98Z', 'b')}${C(172, -82, 5, 'sky')}${times(6, i => P('M-9 0L0 -18L9 0Z', 'c').replace('/>', ` transform="translate(${[-46, -14, 20, 54, 84, 104][i]} ${[2, -14, -20, -12, -24, -50][i]}) rotate(${[-24, -14, 0, 8, -34, -40][i]})"/>`)).join('')}${P('M-20 74l-14 34h12l10 -30M60 66l-4 34h12l12 -40', 'a')}<g transform="translate(6 -4)">${live(p, 'swing', 1.6, 0, wing)}</g>${live(p, 'glow', 0.9, 0, P('M230 -66C262 -84 300 -84 336 -66C310 -66 320 -56 340 -48C300 -40 262 -46 230 -62Z', 'c') + P('M232 -65C256 -74 280 -74 300 -64C276 -56 254 -58 232 -62Z', 'b'))}`
    return `${C(760, 210, 74, 'b', ' opacity=".7"')}${stars(p, 41, 50, 430, ['line', 'b'])}${P('M-20 640L150 440L280 560L420 470L600 620L760 520L900 620L1060 470L1200 580L1380 420L1640 620V1100H-20Z', 'far')}${cloud(p, 880, 330, 1, 23)}${cloud(p, 620, 480, 0.8, 19)}${P('M940 670C1000 600 1080 580 1190 580S1360 600 1420 680Z', 'leaf')}${at(1180, 592, 1, castle)}${at(500, 330, 0.95, live(p, 'bob', 3, 0, beast), -6)}${ground(664, 'leaf', 16)}${[330, 400, 470, 610].map((x, i) => at(x, 664, 0.5 + (i % 2) * 0.2, P('M0 -190L58 -40H26L70 20H-70L-26 -40H-58Z', 'leaf') + R(-8, 20, 16, 24, 'line'))).join('')}${at(90, 740, 1.1, castle)}`
  },
  fly: { how: 'rise', n: 26, secs: [9, 18], size: [0.3, 0.8], body: i => C(0, 0, 9, i % 2 ? 'b' : 'c') + C(0, 0, 18, 'c', ' opacity=".25"') },
  storm: { how: 'west', n: 50, secs: [2, 4.4], size: [0.8, 2.2], body: i => P(FLAME, i % 2 ? 'b' : 'c').replace('/>', ' transform="rotate(80)"/>') },
})

const flask = (tone: string) => `${P('M-9 -30H9V-10L30 26C34 36 28 42 20 42H-20C-28 42 -34 36 -30 26L-9 -10Z', 'sky')}${P('M-17 8H17L30 26C34 36 28 42 20 42H-20C-28 42 -34 36 -30 26Z', tone)}${P('M-9 -30H9V-10L30 26C34 36 28 42 20 42H-20C-28 42 -34 36 -30 26L-9 -10Z', 'ring')}${R(-12, -40, 24, 12, 'line', 3)}${C(-6, 26, 4, 'sky')}${C(8, 18, 3, 'sky')}`
const witch = told(439, {
  loose: 'Floating bubbles', crop: '280 380 450 300', say: 'lift', sprite: 'bob',
  bit: i => P('M-4 -15H4V-5L13 11Q15 17 9 17H-9Q-15 17 -13 11L-4 -5Z', 'sky') + P('M-8 3H8L13 11Q15 17 9 17H-9Q-15 17 -13 11Z', ['b', 'a', 'c'][i % 3]!) + P('M-6 -16H6', 'ring'),
  picture: p => {
    const round = (tone: string) => `${C(0, 8, 32, 'sky')}${P('M-32 4H32C32 50 -32 50 -32 4Z', tone)}${C(0, 8, 32, 'ring')}${R(-10, -44, 20, 26, 'sky')}${P('M-10 -44V-22M10 -44V-22', 'ring')}${R(-13, -54, 26, 12, 'line', 3)}`
    const candle = (h: number, i: number) => `${live(p, 'glow', 2 + i * 0.3, i, C(0, -h - 16, 34, 'c', ' opacity=".35"') + at(0, -h - 14, 0.8, P(FLAME, 'c')))}${R(-13, -h, 26, h, 'sky', 4)}${P(`M-13 ${-h + 8}q4 22 8 4q4 26 9 0q5 14 9 -4V${-h}H-13Z`, 'line')}`
    const books = (x: number, y: number, n: number, seed: number) => { const r = strew(seed); let at = x; return times(n, i => { const [w, h] = [r(18, 30), r(62, 98)]; const b = R(at, y - h, w, h, ['a', 'leaf', 'line', 'b'][i % 4]!, 2) + P(`M${at + 5} ${y - h + 14}h${w - 10}`, 'ring'); at += w + 3; return b }).join('') }
    const pot = `${times(7, i => C(-90 + i * 30, -152 - (i % 2) * 12, 24 + (i % 3) * 6, 'b')).join('')}${E(0, -144, 134, 24, 'line')}${E(0, -146, 118, 17, 'b')}${P('M-128 -138C-160 -40 -90 -4 0 -4S160 -40 128 -138Q0 -104 -128 -138Z', 'line')}${P('M-92 -14L-108 16M92 -14L108 16', 'branch')}${P('M-100 -92Q-108 -52 -72 -32', 'stem', 'stroke-width:7;opacity:.5')}${times(5, i => at(-70 + i * 36, 10, 1.5 + (i % 2) * 0.5, live(p, 'glow', 1 + i * 0.2, i, P(FLAME, i % 2 ? 'c' : 'a')))).join('')}${times(4, i => at(-50 + i * 34, -200 - i * 26, 1, live(p, 'bob', 2 + i * 0.4, i, C(0, 0, 14 + (i % 2) * 7, 'b', ' opacity=".7"')))).join('')}`
    const hat = `${E(0, 0, 100, 20, 'a')}${P('M-60 -4C-40 -60 -30 -110 10 -150C24 -164 50 -150 66 -134C40 -138 30 -122 34 -100C40 -60 50 -30 60 -4Q0 16 -60 -4Z', 'a')}${P('M-58 -10C-52 -24 -48 -34 -45 -44Q4 -26 48 -44L58 -10Q0 10 -58 -10Z', 'c')}${R(-12, -36, 26, 24, 'ring', 2)}`
    return `${C(790, 250, 122, 'line')}${C(790, 250, 108, 'far')}${C(810, 230, 56, 'c', ' opacity=".8"')}${C(838, 214, 48, 'far')}${P('M790 142V358M682 250H898', 'stem', 'stroke-width:8')}${stars(p, 43, 26, 420, ['line', 'c'])}${R(1020, 270, 330, 16, 'line', 4)}${R(1020, 440, 330, 16, 'line', 4)}${at(1070, 226, 1, flask('b'))}${at(1160, 226, 1, round('a'))}${at(1240, 227, 1, flask('c'))}${at(1310, 226, 1, round('b'))}${books(1030, 440, 5, 7)}${at(1200, 396, 1, round('c'))}${at(1280, 396, 1, flask('a'))}${at(440, 648, 1.05, pot)}${at(1190, 650, 1, hat)}${at(1050, 656, 1, candle(90, 0))}${at(1300, 656, 1, candle(120, 1))}${at(620, 656, 1, candle(70, 2))}${[[360, 220, 60], [500, 160, 44], [610, 250, 52]].map(([x, y, h], i) => at(x!, y!, 1, live(p, 'bob', 3 + i, i, candle(h!, i)))).join('')}${R(-20, 656, 1660, 450, 'far')}${P('M-20 662H1640', 'branch')}${R(10, 330, 230, 16, 'line')}${books(20, 330, 7, 5)}${R(1390, 330, 200, 16, 'line')}${books(1395, 330, 6, 9)}`
  },
  fly: { how: 'rise', n: 24, secs: [12, 24], size: [0.4, 1.3], body: i => C(0, 0, 14, ['b', 'a', 'c'][i % 3]!, ' opacity=".45"') + C(0, 0, 14, 'ring') + C(-5, -5, 3, 'sky') },
  storm: { how: 'pop', n: 50, secs: [1.8, 4], size: [1, 2.6], body: i => (i % 3 ? star(0, 0, 0.8, ['b', 'c'][i % 2]) : C(0, 0, 9, 'a')) },
})

const page = 'M-22 -26C-8 -34 8 -20 22 -28V22C8 30 -8 16 -22 24Z'
const library = told(443, {
  loose: 'Flying pages', crop: '900 180 480 320', say: 'flip', sprite: 'beat',
  bit: i => `${P('M0 12C-6 4 -16 3 -22 6V-12C-16 -15 -6 -14 0 -6C6 -14 16 -15 22 -12V6C16 3 6 4 0 12Z', ['a', 'c', 'leaf'][i % 3]!)}${P('M0 8C-6 1 -14 0 -19 2V-11C-14 -13 -5 -12 0 -5C5 -12 14 -13 19 -11V2C14 0 6 1 0 8Z', 'sky')}${P('M0 -5V8M-15 -7q6 0 10 3M15 -7q-6 0 -10 3', 'ring', 'stroke-width:1.6')}`,
  picture: p => {
    const cased = (x: number, w: number, top: number, rows: number, seed: number) => {
      const r = strew(seed)
      return `${R(x - 14, top - 14, w + 28, rows * 118 + 22, 'line', 6)}${times(rows, k => {
        const base = top + k * 118 + 104
        const all: Record<string, string> = { a: '', b: '', c: '', leaf: '' }
        for (let at = x + 6, i = 0; at < x + w - 26; i++) {
          const [bw, h] = [Math.round(r(16, 30)), Math.round(r(62, 94))]
          all[['a', 'c', 'b', 'leaf', 'a'][i % 5]!] += `M${at} ${base}v${-h}h${bw}v${h}z`
          at += bw + 3 + (r(0, 9) > 8 ? 22 : 0)
        }
        return R(x, top + k * 118, w, 104, 'far') + Object.entries(all).map(([t, d]) => P(d, t)).join('') + P(`M${x + 6} ${base - 22}H${x + w - 20}`, 'ring', 'opacity:.35;stroke-width:5')
      }).join('')}`
    }
    const lamp = `${live(p, 'glow', 4, 0, P('M-70 -190L-130 0H130L70 -190Z', 'b', 'opacity:.35'))}${E(0, 0, 50, 10, 'line')}${P('M0 0V-190', 'stem', 'stroke-width:9')}${P('M-78 -190C-74 -244 74 -244 78 -190Z', 'leaf')}${P('M50 -190V-150', 'ring')}${C(50, -146, 5, 'b')}`
    const globe = `${P('M-44 0H44L30 -14H-30ZM0 -14V-30', 'line')}${P('M0 -30V-14', 'stem')}${C(0, -92, 60, 'c')}${P('M-40 -120C-16 -136 0 -122 -8 -104C-20 -92 -36 -90 -50 -98ZM10 -96C30 -110 50 -98 54 -78C44 -58 24 -52 16 -66ZM-24 -66C-10 -70 0 -56 -8 -42C-24 -40 -32 -54 -24 -66Z', 'b')}${P('M-34 -148A66 66 0 1 0 50 -136', 'stem')}`
    const stack = `${R(-66, -24, 132, 24, 'a', 3)}${R(-54, -46, 116, 22, 'leaf', 3)}${R(-62, -70, 110, 24, 'b', 3)}${P('M-54 -12H40M-44 -35H40M-50 -58H30', 'ring', 'opacity:.5')}`
    const chair = `${P('M-84 0V-26M84 0V-26', 'branch')}${P('M-70 -60C-90 -200 -50 -226 0 -226S90 -200 70 -60Z', 'a')}${P('M-108 -30V-104C-108 -130 -66 -130 -66 -104V-74H66V-104C66 -130 108 -130 108 -104V-30Q0 -14 -108 -30Z', 'c')}${times(5, i => C([-30, 0, 30, -16, 16][i]!, [-180, -190, -180, -144, -144][i]!, 5, 'b')).join('')}`
    return `${cased(290, 230, 80, 3, 11)}${cased(1080, 260, 80, 4, 13)}${cased(20, 220, 80, 6, 17)}${cased(1390, 220, 80, 6, 19)}${P('M610 330V160Q800 20 990 160V330Z', 'line')}${P('M630 316V170Q800 48 970 170V316Z', 'far')}${C(860, 180, 40, 'b')}${P('M800 88V316M630 220H970', 'stem', 'stroke-width:8')}${P('M1000 660L1086 90M1056 660L1130 90M1010 600h56M1020 530h54M1031 460h52M1041 390h51M1052 320h49M1062 250h47M1073 180h45', 'branch', 'stroke-width:9')}${ground(660, 'far', 8)}${at(430, 658, 1, live(p, 'sway', 9, 0, chair))}${at(590, 658, 1.05, lamp)}${at(1180, 658, 0.95, globe)}${at(1290, 658, 0.8, stack)}${at(690, 658, 0.7, stack)}`
  },
  fly: { how: 'hover', n: 14, secs: [12, 22], size: [0.6, 1.2], body: (i, p) => live(p, 'swing', 2, i, P(page, 'sky') + P('M-14 -16q14 -4 28 -2M-14 -6q14 -4 28 -2M-14 4q14 -4 28 -2', 'ring', 'stroke-width:2')) },
  storm: { how: 'east', n: 46, secs: [3, 6], size: [0.7, 1.7], body: i => (i % 3 ? P(page, 'sky') + P('M-14 -16q14 -4 28 -2M-14 -6q14 -4 28 -2M-14 4q14 -4 28 -2', 'ring', 'stroke-width:2') : P(page, ['a', 'c', 'b'][(i / 3) % 3]!)) },
})

const gear = (r: number, teeth: number, tone: string, heart = 'sky') => `${times(teeth, i => `<rect x="${-r * 0.16}" y="${-r * 1.24}" width="${r * 0.32}" height="${r * 0.4}" rx="${r * 0.05}" class="${tone}" transform="rotate(${Math.round((i * 3600) / teeth) / 10})"/>`).join('')}${C(0, 0, r, tone)}${C(0, 0, Math.round(r * 0.62), heart)}${P(`M${-r * 0.62} 0H${r * 0.62}M0 ${-r * 0.62}V${r * 0.62}`, `branch ${tone}s`, `stroke-width:${Math.max(3, Math.round(r * 0.2))}`)}${C(0, 0, Math.round(r * 0.24), tone)}`
const robots = told(449, {
  loose: 'Tumbling nuts', crop: '290 380 420 280', say: 'spin', sprite: 'swing',
  bit: i => P('M-3 -16H3L4 -11L8 -9L12 -12L15 -8L12 -4V0H16V5L11 6L9 10L11 14L6 16L3 12H-3L-6 16L-11 14L-9 10L-11 6L-16 5V0H-12V-4L-15 -8L-12 -12L-8 -9L-4 -11Z', ['a', 'b', 'c'][i % 3]!) + C(0, 0, 5, 'sky'),
  picture: p => {
    const wheel = (x: number, y: number, r: number, teeth: number, tone: string, secs: number, way: 'turn' | 'back') => at(x, y, 1, `<g style="${p.move(way, secs)}">${gear(r, teeth, tone)}</g>`)
    const robot = (i: number, tone: string) => `${P('M0 -262V-296', 'stem', 'stroke-width:6')}${live(p, 'glow', 1, i, C(0, -304, 12, 'c'))}${R(-66, -262, 132, 96, tone, 20)}${R(-50, -246, 100, 58, 'sky', 14)}${C(-24, -218, 12, 'leaf')}${C(24, -218, 12, 'leaf')}${C(-21, -221, 4, 'sky')}${C(27, -221, 4, 'sky')}${P('M-14 -200Q0 -190 14 -200', 'ring')}${R(-80, -232, 14, 36, 'line', 5)}${R(66, -232, 14, 36, 'line', 5)}${R(-16, -168, 32, 14, 'line')}${sway(p, 'swing', 62, -138, 1.4, i, `${P('M0 0L48 -44L62 -84', 'branch', 'stroke-width:16')}${P('M46 -84C40 -112 58 -120 60 -100M78 -88C90 -114 72 -122 66 -102', 'stem', 'stroke-width:8')}`)}${P('M-62 -138L-100 -96L-92 -56', 'branch', 'stroke-width:16')}${C(-90, -48, 13, tone)}${R(-62, -154, 124, 106, tone, 14)}${R(-40, -136, 80, 44, 'sky', 6)}${P('M-32 -114h14l8 -14 12 28 8 -14h22', 'ring cs')}${times(3, k => C(-24 + k * 24, -72, 7, ['c', 'b', 'leaf'][k]!)).join('')}${R(-44, -48, 24, 34, 'line')}${R(20, -48, 24, 34, 'line')}${R(-56, -18, 48, 18, tone, 8)}${R(8, -18, 48, 18, tone, 8)}`
    const box = (tone: string) => `${R(-34, -56, 68, 56, tone, 4)}${P('M-34 -56L34 0M34 -56L-34 0', 'ring', 'opacity:.4')}${R(-10, -56, 20, 14, 'sky')}`
    return `${times(20, i => P(`M${(i % 10) * 170 - 30} ${110 + Math.floor(i / 10) * 300}h70v60h60`, 'ring', 'opacity:.45') + C((i % 10) * 170 + 100, 170 + Math.floor(i / 10) * 300, 6, 'line')).join('')}${wheel(1130, 220, 92, 14, 'a', 24, 'turn')}${wheel(1262, 306, 52, 9, 'b', 15.4, 'back')}${wheel(1296, 160, 34, 8, 'c', 12, 'turn')}${wheel(360, 170, 62, 11, 'line', 18, 'back')}${wheel(462, 120, 36, 8, 'b', 12, 'turn')}${wheel(100, 300, 110, 14, 'a', 30, 'turn')}${wheel(1500, 420, 120, 14, 'line', 30, 'back')}${P('M760 50V150', 'branch')}${sway(p, 'swing', 760, 150, 4, 0, `${C(0, 0, 16, 'line')}${P('M0 0V60', 'branch')}${P('M-40 110V76Q-40 60 -20 60H20Q40 60 40 76V110', 'branch', 'stroke-width:13')}${at(0, 160, 1, box('c'))}`)}${at(450, 655, 1.05, live(p, 'sway', 3, 0, robot(0, 'a')))}${at(620, 655, 0.6, live(p, 'sway', 2, 1, robot(2, 'b')))}${R(980, 600, 400, 24, 'line', 12)}${times(7, i => C(1000 + i * 58, 612, 9, 'sky')).join('')}${P('M1010 624V660M1340 624V660', 'branch')}${at(1050, 600, 1, live(p, 'ripple', 5, 0, box('b')))}${at(1170, 600, 1, live(p, 'ripple', 5, 0, box('leaf')))}${at(1290, 600, 1, live(p, 'ripple', 5, 0, box('a')))}${ground(660, 'far', 4)}`
  },
  fly: { how: 'sink', n: 16, secs: [14, 26], size: [0.6, 1.3], body: i => P('M-14 0L-7 -12H7L14 0L7 12H-7Z', ['line', 'b', 'a'][i % 3]!) + C(0, 0, 6, 'sky') },
  storm: { how: 'pop', n: 46, secs: [1.6, 3.6], size: [0.8, 2.4], body: i => P('M0 -8V-19M0 8V19M-8 0H-19M8 0H19M-6 -6L-13 -13M6 6L13 13M-6 6L-13 13M6 -6L13 -13', `ring ${i % 2 ? 'bs' : 'cs'}`) + C(0, 0, 4, i % 2 ? 'b' : 'c') },
})

const balloon = (tone: string, other: string) => `${P('M0 -130C70 -130 100 -80 92 -30C84 14 40 44 22 72H-22C-40 44 -84 14 -92 -30C-100 -80 -70 -130 0 -130Z', tone)}${P('M0 -130C34 -128 46 -80 42 -30C38 14 18 44 11 72H-11C-18 44 -38 14 -42 -30C-46 -80 -34 -128 0 -130Z', other)}${P('M0 -130C12 -128 16 -80 14 -30C12 14 6 44 4 72H-4C-6 44 -12 14 -14 -30C-16 -80 -12 -128 0 -130Z', tone)}${P('M-90 -40Q0 -8 90 -40', 'ring', 'stroke-width:5')}${P('M-20 74L-14 104M20 74L14 104', 'ring')}${P('M-20 104H20L15 134H-15Z', 'line')}`
const balloons = told(457, {
  loose: 'Passing balloons', crop: '900 60 480 320', say: 'lift', sprite: 'bob',
  bit: i => at(0, -1, 0.13, balloon(['a', 'b', 'c', 'leaf'][i % 4]!, ['b', 'a', 'sky', 'b'][i % 4]!)),
  picture: p => {
    const house = (x: number, y: number, k: number, roof: string) => at(x, y, k, `${R(-26, -34, 52, 34, 'sky')}${P('M-36 -32L0 -62L36 -32Z', roof)}${R(-7, -20, 14, 20, 'line')}`)
    return `${C(620, 170, 62, 'b', ' opacity=".8"')}${cloud(p, 700, 230, 1.2, 21)}${cloud(p, 940, 130, 1, 25)}${cloud(p, 560, 420, 0.9, 18)}${cloud(p, 1320, 430, 1.1, 23)}${cloud(p, 320, 120, 1, 19)}${P('M-20 560C160 470 340 480 520 550S860 480 1060 530S1420 460 1640 540V1100H-20Z', 'far')}${P('M-20 620C260 550 520 590 760 620S1240 560 1640 610V1100H-20Z', 'leaf')}${P('M820 612C760 640 900 650 820 676C740 700 640 720 600 1100H1000C980 760 860 720 930 680C980 650 860 640 860 614Z', 'c', 'opacity:.7')}${times(5, i => P(`M${300 + i * 70} ${640 + (i % 2) * 8}h58l-8 20h-58z`, ['b', 'a', 'leaf'][i % 3]!, 'opacity:.6')).join('')}${house(1010, 622, 0.8, 'a')}${house(1064, 618, 0.9, 'c')}${house(1124, 612, 0.75, 'a')}${times(7, i => C([700, 730, 1180, 1212, 1290, 1320, 640][i]!, 610 - (i % 2) * 8, 18 + (i % 3) * 5, 'leaf') + P(`M${[700, 730, 1180, 1212, 1290, 1320, 640][i]} 612v26`, 'stem')).join('')}${at(1130, 250, 1.25, live(p, 'bob', 6, 0, balloon('a', 'b')))}${at(420, 370, 1.05, live(p, 'bob', 7, 2, balloon('c', 'sky')))}${at(740, 360, 0.45, live(p, 'bob', 5, 1, balloon('b', 'a')))}${at(1300, 470, 0.5, live(p, 'bob', 5, 3, balloon('leaf', 'b')))}${at(130, 280, 1.3, live(p, 'bob', 7, 3, balloon('b', 'c')))}${at(1500, 330, 1.2, live(p, 'bob', 6, 4, balloon('c', 'b')))}`
  },
  fly: { how: 'east', n: 7, secs: [54, 92], size: [0.24, 0.5], band: [130, 520], body: i => balloon(['a', 'leaf', 'c', 'b'][i % 4]!, ['b', 'sky', 'b', 'a'][i % 4]!) },
  storm: { how: 'rise', n: 36, secs: [4, 8], size: [1, 2.2], body: i => P('M0 -20C18 -20 22 0 5 12H-5C-22 0 -18 -20 0 -20Z', ['a', 'b', 'c', 'leaf'][i % 4]!) + P('M-4 12L-3 18M4 12L3 18', 'ring') + R(-4, 18, 8, 6, 'line') },
})

export const STORIES: Record<string, Telling> = { cats, bakery, candy, arcade, vapor, dragon, witch, library, robots, balloons }
export const STORY_STYLES = {
  cats: shaped([26, 26, 26, 26], 16, 2),
  bakery: shaped([20, 20, 8, 8], 12, 1, 'serif'),
  candy: shaped([30, 18, 30, 18], 18, 2),
  arcade: shaped([0, 0, 0, 0], 0, 2, 'mono'),
  vapor: shaped([2, 2, 2, 2], 2, 1, 'mono'),
  dragon: shaped([4, 20, 4, 20], 6, 2, 'serif'),
  witch: shaped([14, 30, 14, 30], 12, 1, 'serif'),
  library: shaped([3, 8, 8, 3], 4, 1, 'serif'),
  robots: shaped([10, 10, 10, 2], 6, 2, 'mono'),
  balloons: shaped([34, 34, 20, 20], 18, 1),
}
