// Writes hooks/themes.ts: the looks the settings page offers, worked out from the few colours below.
// The app's design system names about a hundred colours, and a wrong name paints nothing, so the
// sums are left to the maker that comes with Claude Code's plugin-authoring skill. It is not kept
// here: name its make-colors.js. Run again when the app's design system changes.
//   bun scripts/themes.ts <plugin-authoring folder>/make-colors.js
import { join } from 'node:path'

type Shades = { ground: [string, string, string, string?]; ink: [string, string, string] }
type Look = { id: string; name: string; about: string; roles: Record<'accent' | 'danger' | 'success' | 'warning' | 'pro', string>; light: Shades; dark: Shades }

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
]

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
  return { id: l.id, name: l.name, about: l.about, accent: l.roles.accent, light: swatch(l.light), dark: swatch(l.dark), colors: theme }
})
await Bun.write(
  join(import.meta.dir, '../hooks/themes.ts'),
  `// Written by scripts/themes.ts; change the colours there.
import type { ThemeColors } from 'claude-code'

type Swatch = { page: string; card: string; ink: string; quiet: string }
/** A look for the whole app: what its picture on the settings page shows, and the colours the app paints itself with. */
export type Theme = { id: string; name: string; about: string; accent: string; light: Swatch; dark: Swatch; colors: ThemeColors }

export const THEMES: readonly Theme[] = [
${made.map(t => `  ${JSON.stringify(t)},`).join('\n')}
]
`,
)
