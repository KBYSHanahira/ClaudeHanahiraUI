// Writes hooks/themes.ts: the looks the settings page offers, worked out from the few colours below,
// and hooks/tones.ts: what the scenes of the later groups are painted with.
// The app's design system names about a hundred colours, and a wrong name paints nothing, so the
// sums are left to the maker that comes with Claude Code's plugin-authoring skill. It is not kept
// here: name its make-colors.js. Run again when the app's design system changes.
//   bun scripts/themes.ts <plugin-authoring folder>/make-colors.js
import { join } from 'node:path'

type Group = 'places' | 'festivals' | 'skies' | 'stories'
type Shades = { ground: [string, string, string, string?]; ink: [string, string, string] }
type Look = { id: string; name: string; about: string; group?: Group; roles: Record<'accent' | 'danger' | 'success' | 'warning' | 'pro', string>; light: Shades; dark: Shades }

// Each is a place Hanahira could be: by day its colours as paper, by night the same after dark.
const LOOKS: Look[] = [
  {
    id: 'cherry', name: 'Cherry blossom', about: 'Pale pink and plum',
    roles: { accent: '#b23a63', danger: '#b3261e', success: '#3f7a4a', warning: '#9a6410', pro: '#7a4fa0' },
    light: { ground: ['#f8e9ec', '#fbf1f3', '#fef8f9'], ink: ['#33191f', '#5c3c44', '#73505a'] },
    dark: { ground: ['#211519', '#2a1b20', '#332228', '#3a272e'], ink: ['#f7e6ea', '#d9bfc6', '#b599a1'] },
  },
  {
    id: 'hydrangea', name: 'Hydrangea', about: 'Rain blue and deep sea',
    roles: { accent: '#3564b8', danger: '#b3322f', success: '#35784f', warning: '#94650f', pro: '#7450ad' },
    light: { ground: ['#e6edf7', '#eff4fb', '#f8fafe'], ink: ['#17233a', '#3c4a66', '#52607c'] },
    dark: { ground: ['#131a28', '#1a2233', '#212b3f', '#273248'], ink: ['#e4ecfa', '#bccae2', '#94a4c0'] },
  },
  {
    id: 'wisteria', name: 'Wisteria', about: 'Soft violet and dusk',
    roles: { accent: '#6d4bb5', danger: '#b22f45', success: '#3c784c', warning: '#946413', pro: '#3f68b0' },
    light: { ground: ['#efeaf8', '#f5f1fb', '#fbf9fe'], ink: ['#261c3d', '#4a3f66', '#61567d'] },
    dark: { ground: ['#1a1527', '#221c33', '#2a2340', '#31294a'], ink: ['#eee8fb', '#cdc2e6', '#a69ac2'] },
  },
  {
    id: 'marigold', name: 'Marigold', about: 'Warm gold and lamplight',
    roles: { accent: '#a85b00', danger: '#b02a20', success: '#55752a', warning: '#8a6a00', pro: '#7d5490' },
    light: { ground: ['#faeed6', '#fcf4e4', '#fffaf0'], ink: ['#33240c', '#5b4726', '#705a35'] },
    dark: { ground: ['#1f180d', '#282013', '#31281a', '#392f20'], ink: ['#f9edd6', '#dac9a6', '#b5a37f'] },
  },
  {
    id: 'pine', name: 'Pine', about: 'Quiet green and forest',
    roles: { accent: '#1f7346', danger: '#b0352b', success: '#4b7a1f', warning: '#916712', pro: '#6b56a3' },
    light: { ground: ['#e6f0e8', '#eff6f0', '#f8fbf8'], ink: ['#14291b', '#3a5142', '#4e6656'] },
    dark: { ground: ['#111c16', '#17251d', '#1e2f25', '#25372c'], ink: ['#e2f2e7', '#b9d1c1', '#91ab9a'] },
  },
  {
    id: 'ink', name: 'Ink', about: 'Black, white and grey',
    roles: { accent: '#4a5262', danger: '#a93430', success: '#3f7350', warning: '#876419', pro: '#665784' },
    light: { ground: ['#ececec', '#f4f4f4', '#fcfcfc'], ink: ['#141414', '#404040', '#585858'] },
    dark: { ground: ['#111111', '#191919', '#212121', '#292929'], ink: ['#f2f2f2', '#c8c8c8', '#9e9e9e'] },
  },
  {
    id: 'maple', name: 'Maple', about: 'Autumn red and embers',
    roles: { accent: '#b0431a', danger: '#a8232f', success: '#4f7431', warning: '#8c6608', pro: '#7f5192' },
    light: { ground: ['#f9e8dd', '#fbf0e8', '#fef8f3'], ink: ['#351a10', '#5e3d30', '#745143'] },
    dark: { ground: ['#20140f', '#291b15', '#32221b', '#3a2922'], ink: ['#f9e8df', '#dcc3b7', '#b89c8f'] },
  },
  {
    id: 'snow', name: 'Snow camellia', about: 'Frost white and one red',
    roles: { accent: '#b02f45', danger: '#a92f22', success: '#36785a', warning: '#90660f', pro: '#6b55a5' },
    light: { ground: ['#e8eff4', '#f2f7fa', '#fbfdfe'], ink: ['#17242d', '#3d4d58', '#53646f'] },
    dark: { ground: ['#121a20', '#19232a', '#202c35', '#27353f'], ink: ['#e8f1f6', '#c0d0da', '#98aab5'] },
  },
  {
    id: 'lotus', name: 'Lotus pond', about: 'Clear teal and still water',
    roles: { accent: '#0d706b', danger: '#b0342f', success: '#46771f', warning: '#8d6810', pro: '#7a509c' },
    light: { ground: ['#dff0ed', '#ebf6f4', '#f7fcfb'], ink: ['#0f2927', '#33504d', '#486562'] },
    dark: { ground: ['#0e1b1b', '#142424', '#1a2e2d', '#203736'], ink: ['#e0f3f0', '#b4d2ce', '#8caca8'] },
  },
  {
    id: 'city', name: 'Night city', about: 'Neon pink and midnight',
    roles: { accent: '#a62a8a', danger: '#b22c37', success: '#2f7760', warning: '#8d6614', pro: '#5a55b8' },
    light: { ground: ['#e6e8f1', '#f0f1f7', '#fafafd'], ink: ['#191b2e', '#40435b', '#565a73'] },
    dark: { ground: ['#0e101c', '#151827', '#1c2032', '#23283d'], ink: ['#eceefb', '#c5c9e2', '#9ba0be'] },
  },
  {
    id: 'shogatsu', name: 'New Year', about: 'Jan · Sunrise and Fuji', group: 'festivals',
    roles: { accent: '#b4352b', danger: '#a11f2c', success: '#3f7446', warning: '#94650f', pro: '#6f56a3' },
    light: { ground: ['#f8eee0', '#fcf6ec', '#fffbf4'], ink: ['#321a12', '#5a3c2e', '#705142'] },
    dark: { ground: ['#1d1311', '#271a17', '#30211d', '#392823'], ink: ['#f9eae2', '#dbc4b8', '#b69e92'] },
  },
  {
    id: 'setsubun', name: 'Setsubun', about: 'Feb · Beans and demons', group: 'festivals',
    roles: { accent: '#8a6d0b', danger: '#ad2e27', success: '#45752f', warning: '#8c6608', pro: '#6b56a3' },
    light: { ground: ['#ebefdc', '#f3f6e9', '#fbfcf5'], ink: ['#23260f', '#474c2c', '#5c6140'] },
    dark: { ground: ['#15170e', '#1d2013', '#252919', '#2d3220'], ink: ['#eef1da', '#ccd1b0', '#a5aa8a'] },
  },
  {
    id: 'hina', name: 'Hinamatsuri', about: 'Mar · Dolls and blossom', group: 'festivals',
    roles: { accent: '#c0305a', danger: '#b02a20', success: '#3f7a4a', warning: '#94650f', pro: '#7a4fa0' },
    light: { ground: ['#fae7ec', '#fcf0f3', '#fff8fa'], ink: ['#361620', '#603844', '#764e59'] },
    dark: { ground: ['#211318', '#2b1a20', '#352129', '#3e2831'], ink: ['#fae6eb', '#dcc0c8', '#b8999f'] },
  },
  {
    id: 'koinobori', name: "Children's Day", about: 'May · Carp streamers', group: 'festivals',
    roles: { accent: '#1d68a8', danger: '#b0342f', success: '#357a4c', warning: '#8f660f', pro: '#6b56a3' },
    light: { ground: ['#e2f1fa', '#eef7fc', '#f8fcff'], ink: ['#10263a', '#33495f', '#495f74'] },
    dark: { ground: ['#0f1a25', '#152231', '#1b2b3d', '#223449'], ink: ['#e2f1fb', '#b8cfe0', '#90a9bc'] },
  },
  {
    id: 'tanabata', name: 'Tanabata', about: 'Jul · Wishes and stars', group: 'festivals',
    roles: { accent: '#5448b8', danger: '#b22f55', success: '#2f7760', warning: '#8d6614', pro: '#8a4a96' },
    light: { ground: ['#e8e7f7', '#f1f0fb', '#fbfaff'], ink: ['#1b1b3a', '#40405f', '#575776'] },
    dark: { ground: ['#101126', '#171933', '#1e2140', '#252a4c'], ink: ['#ebecfc', '#c4c6e4', '#9a9dc0'] },
  },
  {
    id: 'matsuri', name: 'Summer festival', about: 'Jul · Lanterns and stalls', group: 'festivals',
    roles: { accent: '#c03a22', danger: '#a8232f', success: '#3c784c', warning: '#92650c', pro: '#6d4bb5' },
    light: { ground: ['#f8e9e4', '#fbf2ee', '#fef9f6'], ink: ['#331a22', '#5a3a46', '#70505c'] },
    dark: { ground: ['#1c121f', '#251829', '#2f1f33', '#38263d'], ink: ['#f7e8f0', '#d8c0d0', '#b39aab'] },
  },
  {
    id: 'hanabi', name: 'Fireworks', about: 'Aug · Over the river', group: 'festivals',
    roles: { accent: '#2f55b0', danger: '#b22c4a', success: '#2f7760', warning: '#8d6614', pro: '#8a3f8a' },
    light: { ground: ['#e4eaf8', '#eff3fc', '#f9fbff'], ink: ['#121c38', '#39445f', '#505a76'] },
    dark: { ground: ['#0a0f20', '#10172c', '#161f38', '#1d2744'], ink: ['#e8eefc', '#bfc9e6', '#95a1c2'] },
  },
  {
    id: 'obon', name: 'Obon lanterns', about: 'Aug · Lamps on water', group: 'festivals',
    roles: { accent: '#a4540f', danger: '#a8322a', success: '#3f7350', warning: '#876419', pro: '#665784' },
    light: { ground: ['#ecebe9', '#f5f4f2', '#fdfcfb'], ink: ['#1d1d26', '#42424f', '#585866'] },
    dark: { ground: ['#101320', '#171b2a', '#1e2334', '#252b3e'], ink: ['#f0ebe4', '#cbc5bf', '#a29d9a'] },
  },
  {
    id: 'tsukimi', name: 'Moon viewing', about: 'Sep · Moon and grass', group: 'festivals',
    roles: { accent: '#7d6410', danger: '#a93430', success: '#55752a', warning: '#8a6a00', pro: '#6b56a3' },
    light: { ground: ['#f3efdc', '#f9f6e9', '#fefcf4'], ink: ['#2b2610', '#514a2c', '#676040'] },
    dark: { ground: ['#12131f', '#1a1b29', '#212333', '#292b3d'], ink: ['#f7f0d8', '#d3ccae', '#aaa488'] },
  },
  {
    id: 'christmas', name: 'Christmas night', about: 'Dec · Tree, lights, snow', group: 'festivals',
    roles: { accent: '#b32438', danger: '#a92f22', success: '#25734a', warning: '#90660f', pro: '#6b55a5' },
    light: { ground: ['#e6f0ee', '#f1f7f6', '#fbfdfd'], ink: ['#132824', '#38504b', '#4e6661'] },
    dark: { ground: ['#0f1b1f', '#152529', '#1b2f34', '#22393f'], ink: ['#e8f4f1', '#bfd4d0', '#96aeab'] },
  },
]

// The later groups, each look from its accent, the hue and strength of its paper by day and by night, and the
// paints of its scene (a, b, c, leaf, line). The shades and the scene's tones are worked out from these.
type Short = [id: string, name: string, about: string, accent: string, day: [number, number], night: [number, number], paints: string]
const SHORT: Partial<Record<Group, Short[]>> = {
  skies: [
    ['aurora', 'Northern lights', 'Green fire over snow', '#0f7a5c', [165, 0.35], [205, 0.5], '#34d399 #7c8cf0 #e07ad0 #3f8f78 #6f93a0'],
    ['galaxy', 'Galaxy', 'Arms of a thousand stars', '#6a41b8', [262, 0.5], [255, 0.5], '#8f6be8 #f2a7d0 #f5c65a #4fa3d8 #8a84b8'],
    ['saturn', 'Ringed planet', 'Rings, moons, a walker', '#9a5a12', [34, 0.4], [248, 0.35], '#e8a860 #f3d29a #cf6f4a #6f9fc8 #9a8a9a'],
    ['moonbase', 'Moon base', 'Rocket and home far off', '#3a5a96', [218, 0.25], [222, 0.3], '#9aa7bd #f2c14e #ee6b4d #4f9fd6 #7f8aa0'],
    ['reef', 'Coral reef', 'Bright fish, warm water', '#c4452a', [188, 0.5], [200, 0.6], '#f5793b #f7a8b8 #f2c94c #2fae98 #5a9cb8'],
    ['deepsea', 'Deep sea', 'Jellyfish and one lamp', '#3b55c0', [222, 0.5], [228, 0.6], '#7d8cf5 #d68ae8 #4fd0d8 #3f7fb0 #6b86c0'],
    ['storm', 'Lighthouse storm', 'Rain, waves, a beam', '#46586e', [212, 0.2], [215, 0.25], '#8597ad #f5cf4f #e06a55 #5f8f9a #7b8ea2'],
    ['desert', 'Desert dusk', 'Dunes and a caravan', '#ad4f12', [32, 0.6], [20, 0.3], '#eda65a #f6cf8a #dd6b3f #6a9e62 #a98562'],
    ['volcano', 'Volcano island', 'Lava and a long neck', '#b5321a', [14, 0.4], [8, 0.35], '#f0602e #f7b23c #8f6a70 #4f9a5a #93706a'],
    ['arctic', 'Polar ice', 'Penguins and a whale', '#1b6f9c', [198, 0.45], [205, 0.4], '#7cc4e6 #f5b84a #5f7f9c #8fd0d0 #7a9db4'],
  ],
  stories: [
    ['cats', 'Cat house', 'Naps, yarn, a window', '#a3521f', [26, 0.4], [20, 0.2], '#eb9c5a #b9a398 #e87f96 #7fae86 #8f7668'],
    ['bakery', 'Little bakery', 'Bread, cake, warm lamps', '#9a5a1a', [34, 0.6], [25, 0.3], '#d9924a #f2c98a #e87a8a #8fb57a #a07a55'],
    ['candy', 'Candy land', 'Lollipops and sprinkles', '#b8327c', [330, 0.6], [310, 0.3], '#f472b6 #8fd3f4 #fbbf4f #86d6a0 #c08ab8'],
    ['arcade', 'Pixel arcade', 'Blocks, coins, hearts', '#4a48c8', [245, 0.4], [245, 0.45], '#5f7df5 #f7c93f #f05a78 #3fc08a #7f7fb8'],
    ['vapor', 'Retro sunset', 'Striped sun over a grid', '#a82a9a', [300, 0.45], [275, 0.5], '#f062c0 #fbb060 #4fc8e8 #8f6bf0 #a07ac8'],
    ['dragon', 'Dragon castle', 'Towers, wings, embers', '#a33a1c', [130, 0.2], [155, 0.25], '#4fa878 #f3b84a #e5573c #8fb860 #8a8678'],
    ['witch', "Witch's study", 'Potions and candles', '#7a3fb0', [275, 0.35], [280, 0.35], '#9a62d8 #6fd08a #f5a742 #5a9f8a #857898'],
    ['library', 'Old library', 'Shelves, lamp, pages', '#8a4a24', [36, 0.45], [28, 0.3], '#b8603c #e0b060 #4f8a7a #6f7fb0 #8a6a4c'],
    ['robots', 'Robot workshop', 'Gears and a new friend', '#2f6690', [205, 0.25], [210, 0.25], '#7fa3c0 #f3b63f #ec6a45 #58b09a #7d8b98'],
    ['balloons', 'Hot-air balloons', 'Over hills and a river', '#c23f3a', [204, 0.6], [232, 0.35], '#f0685c #f8c65a #5aa5e8 #79bd74 #8a9bb0'],
  ],
}

const hex = (rgb: number[]) => `#${rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const hsl = (h: number, s: number, l: number) => hex([0, 8, 4].map(n => {
  const k = (n + h / 30) % 12
  return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
}))
const mix = (a: string, b: string, t: number) => hex(rgb(a).map((v, i) => v * t + rgb(b)[i]! * (1 - t)))
const lum = (h: string) => rgb(h).map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i]!, 0)
const contrast = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
/** As much of a paint as leaves words readable over it (the rule scenes.test.ts holds every tone to). */
const tone = (paint: string, s: Shades, most: number) => {
  const page = s.ground[0]
  for (let t = most; ; t -= 0.02) {
    const it = mix(paint, page, t)
    const seen = mix(it, page, 0.45)
    if (contrast(s.ink[0], it) >= 4.7 && contrast(s.ink[0], seen) >= 7.2 && contrast(s.ink[2], seen) >= 3.65) return it
  }
}
const TONED: Record<string, Record<'light' | 'dark', Record<string, string>>> = {}
for (const [group, list] of Object.entries(SHORT) as [Group, Short[]][])
  for (const [id, name, about, accent, [dh, ds], [nh, ns], paints] of list) {
    const light: Shades = { ground: [hsl(dh, ds, 0.94), hsl(dh, ds, 0.965), hsl(dh, ds, 0.987)], ink: [hsl(dh, 0.38, 0.13), hsl(dh, 0.22, 0.28), hsl(dh, 0.18, 0.37)] }
    const dark: Shades = { ground: [hsl(nh, ns, 0.1), hsl(nh, ns, 0.135), hsl(nh, ns, 0.17), hsl(nh, ns, 0.2)], ink: [hsl(nh, 0.45, 0.94), hsl(nh, 0.25, 0.8), hsl(nh, 0.15, 0.65)] }
    LOOKS.push({ id, name, about, group, roles: { accent, danger: '#b0322c', success: '#3a7549', warning: '#8f660f', pro: '#7450a0' }, light, dark })
    const names = ['a', 'b', 'c', 'leaf', 'line']
    const painted = (s: Shades, most: number) => Object.fromEntries(paints.split(' ').map((p, i) => [names[i], tone(p, s, most)]))
    TONED[id] = {
      light: { sky: hsl(dh, ds, 0.985), far: tone(hsl(dh, ds * 0.8, 0.78), light, 0.55), ...painted(light, 0.68) },
      dark: { sky: hsl(nh, ns, 0.2), far: hsl(nh, ns, 0.155), ...painted(dark, 0.72) },
    }
  }
await Bun.write(
  join(import.meta.dir, '../hooks/tones.ts'),
  `// Written by scripts/themes.ts; change the paints there.
import type { Tones } from './pen'

export const LATER_TONES: Record<string, Record<'light' | 'dark', Tones>> = {
${Object.entries(TONED).map(([id, t]) => `  ${id}: ${JSON.stringify(t)},`).join('\n')}
}
`,
)

const { makeColors } = await import(process.argv[2]!)
const mode = ({ ground, ink }: Shades) => ({
  gray: { anchors: Object.fromEntries([...ground.flatMap((c, i) => (c ? [[`surface-${i}`, c]] : [])), ['text-primary', ink[0]], ['text-secondary', ink[1]], ['text-muted', ink[2]]]) },
})
const made = LOOKS.map(l => {
  const { theme, problems } = makeColors({ id: `hanahira-${l.id}`, label: l.name, roles: l.roles, light: mode(l.light), dark: mode(l.dark) })
  const unpainted = problems.filter((p: string) => p.startsWith("Desktop won't paint"))
  if (unpainted.length) throw new Error(`${l.name}: ${unpainted.join('\n')}`)
  console.log(`${l.name}: ${problems.length} below the design system's own bar`)
  const swatch = (s: Shades) => ({ page: s.ground[0], card: s.ground[2], ink: s.ink[0], quiet: s.ink[2] })
  return { id: l.id, name: l.name, about: l.about, group: l.group ?? 'places', accent: l.roles.accent, light: swatch(l.light), dark: swatch(l.dark), colors: theme }
})
await Bun.write(
  join(import.meta.dir, '../hooks/themes.ts'),
  `// Written by scripts/themes.ts; change the colours there.
import type { ThemeColors } from 'claude-code'

export type Group = 'places' | 'festivals' | 'skies' | 'stories'
type Swatch = { page: string; card: string; ink: string; quiet: string }
/** A look for the whole app: what its picture on the settings page shows, and the colours the app paints itself with. */
export type Theme = { id: string; name: string; about: string; group: Group; accent: string; light: Swatch; dark: Swatch; colors: ThemeColors }

export const THEMES: readonly Theme[] = [
${made.map(t => `  ${JSON.stringify(t)},`).join('\n')}
]
`,
)
