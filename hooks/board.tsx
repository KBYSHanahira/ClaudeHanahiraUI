// The settings page: its parts down the side, and first the mode's levels over what the work on this
// machine came to, project by project. Drawn from what it is handed; the hooks that read and write are in register.tsx.
import type { Board, Level, Look } from '../types'
import { markSvg } from './bots'
import { clip, fmtCost, fmtElapsed, fmtTokens, HUE, INK } from './chat'
import { switchRow, type Kit as Controls } from './controls'
import { looseName, sceneCard } from './scenes'
import { type Theme, THEMES, type Group } from './themes'
import { activitySvg, barsSvg, dotSvg, makerSvg, projectNames, sparkSvg, stackSvg, summary, waitSvg, type Ledger, type Metric } from './ledger'
import { SKILLS_VERSION, VERSION } from './version'
import type { EngineInterface } from 'claude-code'

export type Kit = Controls & Pick<ReturnType<EngineInterface['ui']['resolve']>, 'Input'>

const LEVELS = ['off', 'lite', 'full', 'ultra'] as const
const WORD = { off: 'Off', lite: 'Lite', full: 'Full', ultra: 'Ultra' } as const
const MEANS = { off: 'Plain Claude', lite: 'As described', full: 'Smallest change', ultra: 'Only what pays' } as const
const RANGES = [7, 30, 90, 0] as const
const METRICS: { key: Metric; word: string; title: string; show: (v: number) => string }[] = [
  { key: 'usd', word: 'Cost', title: 'Cost', show: v => (v < 1000 ? `≈${fmtCost(v)}` : `≈$${String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',')}`) },
  { key: 'ms', word: 'Time', title: 'Agent time', show: v => fmtElapsed(v / 1000) },
  { key: 'tok', word: 'Tokens', title: 'Tokens', show: fmtTokens },
]
const TAB = { overview: 'Overview', sessions: 'Sessions', activity: 'Activity', projects: 'Projects', theme: 'Theme', effects: 'Effects' } as const
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const shortDay = (d: string) => `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`
const stamp = (at: number) => {
  const t = new Date(at)
  return `${t.getDate()} ${MONTHS[t.getMonth()]} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`
}
const ago = (ms: number) => {
  const min = Math.floor(ms / 60_000)
  return min < 1 ? 'now' : min < 60 ? `${min}m ago` : min < 1440 ? `${Math.floor(min / 60)}h ago` : `${Math.floor(min / 1440)}d ago`
}
// Desktop redraws a page at every step of a scroll and throws it back to its top (seen in a record of
// the person's scrolling, 2026-12-23). So the page comes in parts that each fit the pane, and the
// table in pages: a session takes 3.3 rows of the pane (2.8 in a low one), what stands around the table more the narrower the page.
/** A window too low for the page at its ease; a narrow one stacks more, so it is low sooner. */
const isLowPane = (bodyRows: number, columns: number) => bodyRows < (columns < 70 ? 48 : 43)
const pageOf = (bodyRows: number, columns: number) => Math.max(2, Math.min(24, Math.floor((bodyRows - (columns >= 110 ? 18 : 23.5 + Math.max(0, 70 - columns) * 0.3)) / (isLowPane(bodyRows, columns) ? 2.8 : 3.35))))

export type BoardProps = {
  view: Board
  level: Level | 'off'
  saved: Level | 'off'
  project: string
  now: number
  columns: number
  /** How many rows the pane shows at once. */
  bodyRows: number
  /** The history; null while it is read the first time, and `failed` when it cannot be. */
  ledger: Ledger | null
  failed: boolean
  /** A project's history is being deleted. */
  deleting: boolean
  /** The theme this person wears, null for Claude's own; `known` when their account is, so that it is theirs alone. */
  theme: { id: string | null; known: boolean }
  onTheme: (id: string | null) => void
  /** How that theme behaves. */
  look: Look
  onLook: (change: Partial<Look>) => void
  onView: (v: Partial<Board>) => void
  onLevel: (l: Level | 'off') => void
  onSaved: (l: Level | 'off') => void
  /** Deletes these chats from the machine. */
  onForget: (chats: string[]) => void
}

export const boardView = (kit: Kit, o: BoardProps) => {
  const { Box, Text, Button, Input, Svg } = kit
  const metric = METRICS.find(m => m.key === o.view.metric) ?? METRICS[0]!
  const rows = o.ledger?.rows ?? []
  // A project picked before and gone since shows them all.
  const picked = o.view.project !== null && rows.some(r => r.p === o.view.project) ? o.view.project : null
  const sum = summary(rows, o.now, o.view.days, metric.key, picked)
  const names = projectNames([...new Set(rows.map(r => r.p))])
  const wide = o.columns >= 110
  // Activity stands beside the sessions only where the titles still have room.
  const beside = o.columns >= 150
  // A low window: closer cards with less in them, as a page taller than the window will not stay scrolled.
  const isTight = isLowPane(o.bodyRows, o.columns)
  const card = { borderStyle: 'round', borderColor: 'promptBorder', paddingX: 2, paddingY: isTight ? 0.5 : 1 } as const
  // How many columns the page itself has, beside the parts or under them.
  const body = o.columns - (wide ? 29 : 4)
  const art = (c: { svg: string; width: number; height: number }, alt: string) => (Svg ? <Svg source={c.svg} alt={alt} width={c.width} height={c.height} /> : null)
  // A stretched chart's box, which gives it the width there is.
  const stretch = (c: { svg: string; width: number; height: number }, alt: string) =>
    Svg ? (
      <Box flexDirection="row">
        <Box flexGrow={1} flexShrink={1} width={0} minWidth={0}>{art(c, alt)}</Box>
      </Box>
    ) : null
  const cell = (text: string, width: number, dim = false) => (
    <Box width={width} flexShrink={0} justifyContent="flex-end">
      <Text tabular dimColor={dim} wrap="truncate-end">{text}</Text>
    </Box>
  )
  const setting = (key: string, name: string, now: Level | 'off', onPick: (l: Level | 'off') => void) => (
    <Box key={key} {...(isTight && body >= 64 ? { flexDirection: 'row', alignItems: 'center', columnGap: 2 } as const : { flexDirection: 'column', rowGap: 0.25 } as const)}>
      <Text dimColor wrap="truncate-end">{name}</Text>
      <Box flexDirection="row">
        {switchRow(kit, {
          seats: LEVELS.map(l => ({ key: `${key}-${l}`, word: WORD[l], title: `${name}: ${WORD[l]}` })),
          lit: LEVELS.indexOf(now),
          quiet: now === 'off',
          onPress: i => onPick(LEVELS[i]!),
        })}
      </Box>
    </Box>
  )
  // The columns go as the page narrows: first the bars and the tokens, then all but the figure sorted by.
  const roomy = o.columns >= 140
  // As many as the window holds under the levels and the figures; the rest are a press away.
  const room = Math.max(2, Math.floor((o.bodyRows - (wide ? (isTight ? (roomy ? 31 : 32) : roomy ? 32 : 34) : 16)) / 1.6))
  const from = o.view.from < sum.projects.length ? o.view.from : 0
  // By the figure shown, or the one worked on last first.
  const ranked = o.view.newest ? [...sum.projects].sort((a, b) => b.at - a.at) : sum.projects
  const listed = ranked.slice(from, from + room)
  const after = sum.projects.length - from - listed.length
  type Row = { chats: number; at: number; bars: number[] } & Record<Metric, number>
  const columns: { name: string; width: number; of: (r: Row) => string }[] = [
    ...(wide ? [{ name: 'Sessions', width: 8, of: (r: Row) => String(r.chats) }] : []),
    ...METRICS.filter(m => (wide ? roomy || m.key !== 'tok' || metric.key === 'tok' : m === metric)).map(m => ({ name: m.word, width: 9, of: (r: Row) => m.show(r[m.key]) })),
    { name: 'Last used', width: 9, of: r => ago(o.now - r.at) },
  ]
  const every = sum.projects.reduce<Row>((t, p) => ({ chats: t.chats + p.chats, at: Math.max(t.at, p.at), usd: t.usd + p.usd, ms: t.ms + p.ms, tok: t.tok + p.tok, bars: p.bars.map((v, i) => v + (t.bars[i] ?? 0)) }), { chats: 0, at: 0, usd: 0, ms: 0, tok: 0, bars: [] })
  const projectRow = (key: string, p: string | null, name: string, color: string | null, r: Row) => (
    <Box key={key} flexDirection="row" alignItems="center" columnGap={1} minHeight={1.5} {...(picked !== null && picked === p ? { backgroundColor: 'userMessageBackground' } : {})} hover={{ backgroundColor: 'userMessageBackground' }}>
      {color ? <Box flexShrink={0}>{art(dotSvg(color), 'colour of')}</Box> : null}
      <Box flexGrow={1} flexShrink={1} width={0} minWidth={0}>
        {p === picked ? <Text bold>{clip(name, 30)}</Text> : (
          <Button key={key} label={`Show ${name}`} plain onPress={() => o.onView({ project: p, tab: 'overview', page: 0, asking: false, note: '' })}>
            <Text bold wrap="truncate-end">{clip(name, 30)}</Text>
          </Button>
        )}
      </Box>
      {roomy ? art(barsSvg(r.bars, color ?? HUE.clay), `${name}, ${metric.title.toLowerCase()} over the period`) : null}
      {columns.map(c => <Box key={`${key}-${c.name}`} flexShrink={0}>{cell(c.of(r), c.width, c.name !== metric.word)}</Box>)}
    </Box>
  )
  // By last use is an order for the list alone, not a figure for the chart.
  const hasList = wide ? picked === null : o.view.tab === 'projects'
  const metrics = switchRow(kit, {
    seats: [...METRICS.map(m => ({ key: `metric-${m.key}`, word: m.word, title: `Show ${m.title.toLowerCase()}` })), ...(hasList ? [{ key: 'metric-newest', word: 'Newest', title: 'List the projects by last use' }] : [])],
    lit: o.view.newest && hasList ? METRICS.length : METRICS.indexOf(metric),
    seat: Math.min(74, Math.floor((o.columns * 8 - 90) / 4)),
    quiet: true,
    // The bars keep their figure while the list goes by last use.
    onPress: i => o.onView({ from: 0, newest: i === METRICS.length, ...(METRICS[i] ? { metric: METRICS[i].key } : {}) }),
  })
  const projects = (
    <Box key="projects" flexDirection="column" {...card}>
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" columnGap={2}>
        <Text weight="semibold">{o.view.newest ? 'Projects, last used first' : `Projects by ${metric.title.toLowerCase()}`}</Text>
        {metrics}
      </Box>
      <Box flexDirection="row" columnGap={1} marginTop={0.5}>
        <Box flexGrow={1} flexShrink={1} width={0} minWidth={0}><Text dimColor>Project</Text></Box>
        {columns.map(c => <Box key={`head-${c.name}`} flexShrink={0}>{cell(c.name, c.width, true)}</Box>)}
      </Box>
      {projectRow('project-all', null, 'All projects', null, every)}
      {listed.map((p, i) => projectRow(`project-${from + i}`, p.p, names.get(p.p) ?? p.p, p.color, p))}
      {sum.projects.length > listed.length ? (
        <Box>
          <Button key="project-more" label="Show more projects" plain onPress={() => o.onView({ from: after ? from + room : 0 })}>
            <Text underline>{after ? `Show ${Math.min(room, after)} more` : 'Back to the first'}</Text>
          </Button>
        </Box>
      ) : null}
    </Box>
  )
  const tabs = (rows.length === 0 ? ['overview', 'theme', 'effects'] : ['overview', 'sessions', ...(beside ? [] : ['activity']), ...(wide ? [] : ['projects']), 'theme', 'effects']) as Board['tab'][]
  const tab = tabs.includes(o.view.tab) ? o.view.tab : o.view.tab === 'activity' ? 'sessions' : 'overview'
  const brand = (
    <Box key="brand" flexDirection="row" alignItems="center" columnGap={1}>
      {art(markSvg(), 'Hanahira octopus')}
      <Text size="heading" weight="semibold">{wide ? 'Hanahira' : 'Hanahira Claude UI'}</Text>
    </Box>
  )
  const NAV = 22
  // The parts of the page: down the side, or in a row where it is narrow, each then as wide as its word.
  const parts = tabs.map(t => (
    <Box key={`tab-${t}-key`} flexShrink={0}>
      <Button key={`tab-${t}`} label={`Show ${TAB[t].toLowerCase()}${t === tab ? ', in use' : ''}`} plain onPress={() => o.onView({ tab: t, asking: false })}>
        <Box {...(wide ? { width: NAV - 2 } : {})} paddingX={1} paddingY={0.25} {...(t === tab ? { backgroundColor: 'userMessageBackground' } : {})}>
          <Text bold={t === tab} dimColor={t !== tab}>{TAB[t]}</Text>
        </Box>
      </Button>
    </Box>
  ))
  const nav = (
    <Box flexDirection="column" flexShrink={0} width={NAV} rowGap={1}>
      {brand}
      <Box flexDirection="column" rowGap={0.25}>
        {parts}
      </Box>
      <Text dimColor>{`v${VERSION} · Skills V${SKILLS_VERSION}`}</Text>
    </Box>
  )
  // The levels this session can work at, large enough to hit without aiming; what each means where it has room.
  const keyWidth = Math.max(9, Math.floor((body - 3) * 2) / 8 - 0.05)
  const levels = (
    <Box key="levels" flexDirection="column" rowGap={0.5}>
      <Text dimColor>This session works at</Text>
      <Box flexDirection="row" flexWrap="wrap" columnGap={1} rowGap={0.5}>
        {LEVELS.map(l => {
          const isOn = o.level === l
          return (
            <Box key={`now-${l}-key`} flexShrink={0}>
              <Button key={`now-${l}`} label={`This session works at: ${WORD[l]}${isOn ? ', in use' : ''}`} plain onPress={() => o.onLevel(l)}>
                <Box flexDirection="column" width={keyWidth} borderStyle="round" borderColor={isOn ? HUE.clay : 'promptBorder'} paddingX={1} paddingY={0.25} {...(isOn ? { backgroundColor: HUE.clay } : {})}>
                  <Text size="heading" weight="semibold" {...(isOn ? { color: HUE.night } : {})}>{WORD[l]}</Text>
                  {keyWidth < 19 || isTight ? null : <Text wrap="truncate-end" {...(isOn ? { color: HUE.night } : { dimColor: true })}>{MEANS[l]}</Text>}
                </Box>
              </Button>
            </Box>
          )
        })}
      </Box>
    </Box>
  )
  const ranges = switchRow(kit, { seats: RANGES.map(d => ({ key: `days-${d}`, word: d ? `${d}d` : 'All', title: d ? `Last ${d} days` : 'Everything there is' })), lit: RANGES.indexOf(o.view.days), quiet: true, onPress: i => o.onView({ days: RANGES[i]!, page: 0, from: 0 }) })
  const controls = (
    <Box key="controls" flexDirection="column" rowGap={1}>
      {levels}
      {setting('start', `New sessions in ${clip(o.project, 20)}`, o.saved, o.onSaved)}
    </Box>
  )
  const figure = (key: 'chats' | Metric, name: string, value: string) => {
    const [now, was] = [sum.total[key], sum.before?.[key] ?? 0]
    const change = was > 0 ? Math.round((now / was - 1) * 100) : null
    return (
      <Box key={`figure-${key}`} flexDirection="column" flexGrow={1} flexShrink={1} minWidth={body >= 75 ? 18 : Math.floor((body - 1) / 2)} width={0} {...card}>
        <Text dimColor>{name}</Text>
        <Box flexDirection="row" alignItems="center" columnGap={1}>
          <Text size="title" weight="semibold" tabular>{value}</Text>
          {change === null ? null : <Text tabular {...(change < 0 && key !== 'chats' ? { color: 'success' } : { dimColor: true })}>{`${change > 0 ? '↑' : change < 0 ? '↓' : ''}${Math.abs(change)}%`}</Text>}
        </Box>
        {isTight && !wide && picked !== null ? null : <Text dimColor wrap="truncate-end">{change === null ? ' ' : `vs ${o.view.days} days before`}</Text>}
        {isTight || (!wide && picked !== null) ? null : stretch(sparkSvg(sum.spark[key]), `${name} over the period`)}
      </Box>
    )
  }
  const slots = sum.stacks[0]?.values.length ?? 0
  const totals = Array.from({ length: slots }, (_, i) => sum.stacks.reduce((t, s) => t + s.values[i]!, 0))
  const top = Math.max(0, ...totals)
  const step = Math.max(1, Math.ceil(slots / (wide ? 6 : 4)))
  const dayOfSlot = (i: number) => sum.days[Math.max(0, sum.days.length - (slots - i) * sum.size)]!
  const chart = (
    <Box flexDirection="column" rowGap={1} {...card}>
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" columnGap={2} rowGap={1}>
        <Box flexDirection="column">
          <Text weight="semibold">{`${metric.title} by ${sum.size > 1 ? 'week' : 'day'}`}</Text>
          <Text dimColor>{`Top line ${metric.show(top)}`}</Text>
        </Box>
        {metrics}
      </Box>
      <Box flexDirection="column">
        {Svg ? stretch(stackSvg(sum.stacks, Math.max(isTight ? 70 : 90, Math.min(220, (o.bodyRows - 34) * 18))), `${metric.title}: ${totals.map((v, i) => (v > 0 ? `${shortDay(dayOfSlot(i))} ${metric.show(v)}` : '')).filter(Boolean).join(', ')}`) : (
          <Text>{totals.map(v => (v > 0 ? '▁▂▃▄▅▆▇█'[Math.min(7, Math.floor((v / top) * 7.99))] : ' ')).join('')}</Text>
        )}
        {!Svg ? (
          // Characters stand one to a slot, so only the ends are dated, no wider than the bars.
          <Box flexDirection="row" justifyContent="space-between" width={Math.max(14, slots)}>
            <Text dimColor>{shortDay(dayOfSlot(0))}</Text>
            <Text dimColor>{shortDay(dayOfSlot(slots - 1))}</Text>
          </Box>
        ) : <Box flexDirection="row">
          {Array.from({ length: Math.ceil(slots / step) }, (_, i) => (
            <Box key={`day-${i}`} width={0} minWidth={0} flexGrow={Math.min(step, slots - i * step)} flexShrink={1}>
              <Text dimColor wrap="truncate-end">{shortDay(dayOfSlot(i * step))}</Text>
            </Box>
          ))}
        </Box>}
      </Box>
    </Box>
  )
  const find = o.view.find.trim().toLowerCase()
  const titleOf = (s: string) => o.ledger?.titles.get(s) ?? 'Untitled session'
  const makerOf = (s: string) => o.ledger?.makers.get(s) ?? ''
  const chats = find ? sum.chats.filter(c => `${titleOf(c.s)} ${makerOf(c.s)} ${o.ledger?.names.get(c.s) ?? ''} ${names.get(c.p) ?? ''}`.toLowerCase().includes(find)) : sum.chats
  const size = pageOf(o.bodyRows, o.columns)
  const pages = Math.max(1, Math.ceil(chats.length / size))
  const page = Math.min(o.view.page, pages - 1)
  const most = Math.max(1e-9, ...sum.chats.map(c => c[metric.key]))
  const table = (
    <Box key="chats" flexDirection="column" flexGrow={2} flexShrink={1} {...(beside ? { width: 0 } : {})} minWidth={0} {...card}>
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" columnGap={2} rowGap={1}>
        <Text weight="semibold">{`Sessions ${chats.length}`}</Text>
        <Box width={26} flexShrink={1}>
          <Input key="find" placeholder="Search sessions" value={o.view.find} onInput={v => o.onView({ find: v, page: 0 })} onSubmit={v => o.onView({ find: v, page: 0 })} />
        </Box>
      </Box>
      <Box flexDirection="row" columnGap={1} marginTop={1}>
        <Box flexGrow={1} flexShrink={1} minWidth={0}><Text dimColor>Session</Text></Box>
        {cell('Cost', 9, true)}{body < 48 ? null : cell('Time', 8, true)}{body < 64 ? null : [cell('Tokens', 7, true), cell('Turns', 5, true)]}
      </Box>
      {chats.slice(page * size, (page + 1) * size).map(c => (
        <Box key={`chat-${c.s}`} flexDirection="row" alignItems="center" columnGap={1} marginTop={isTight ? 0.5 : 1}>
          <Box flexDirection="column" flexGrow={1} flexShrink={1} width={0} minWidth={0}>
            <Text wrap="truncate-end">{titleOf(c.s)}</Text>
            <Box flexDirection="row" alignItems="center" columnGap={1}>
              {makerOf(c.s) ? <Box flexShrink={0}>{Svg ? art(makerSvg(makerOf(c.s)), `Made by ${makerOf(c.s)}`) : <Text bold color={HUE.sand}>{clip(makerOf(c.s), 24)}</Text>}</Box> : null}
              <Box flexGrow={1} flexShrink={1} width={0} minWidth={0}>
                <Text dimColor wrap="truncate-end">{`${names.get(c.p) ?? c.p}, ${stamp(c.at)}${o.ledger?.names.has(c.s) && o.ledger.names.get(c.s) !== titleOf(c.s) ? `, ${o.ledger.names.get(c.s)}` : ''}`}</Text>
              </Box>
            </Box>
            {Svg ? <Box width={`${Math.max(1, Math.round((c[metric.key] / most) * 100))}%`} height={0.2} backgroundColor={sum.colors.get(c.p) ?? INK.detail} /> : null}
          </Box>
          {cell(METRICS[0]!.show(c.usd), 9)}{body < 48 ? null : cell(fmtElapsed(c.ms / 1000), 8)}{body < 64 ? null : [cell(fmtTokens(c.tok), 7), cell(String(c.n), 5)]}
        </Box>
      ))}
      {chats.length === 0 ? <Box marginTop={1}><Text dimColor>{find ? `No session here is called “${clip(o.view.find.trim(), 40)}”.` : 'No sessions in this period.'}</Text></Box> : null}
      {pages > 1 ? (
        <Box flexDirection="row" alignItems="center" columnGap={2} marginTop={1}>
          {page > 0 ? <Button key="newer" label="Newer sessions" onPress={() => o.onView({ page: page - 1 })}>Newer</Button> : null}
          {page < pages - 1 ? <Button key="older" label="Older sessions" onPress={() => o.onView({ page: page + 1 })}>Older</Button> : null}
          <Text dimColor tabular>{`${page * size + 1} to ${Math.min(chats.length, (page + 1) * size)} of ${chats.length}`}</Text>
        </Box>
      ) : null}
    </Box>
  )
  const fact = (name: string, value: string) => (
    <Box key={`fact-${name}`} flexDirection="row" justifyContent="space-between" columnGap={1}>
      <Text dimColor>{name}</Text>
      <Text tabular>{value}</Text>
    </Box>
  )
  const a = sum.activity
  const activity = (
    <Box key="activity" flexDirection="column" flexShrink={0} rowGap={1} {...(beside ? { width: 42 } : {})} {...card}>
      <Box flexDirection="column">
        <Text weight="semibold">Activity</Text>
        <Text dimColor>{`${metric.title} per day, last 12 weeks`}</Text>
      </Box>
      {art(activitySvg(a.days, a.values), `${a.active} active days in the last 12 weeks, a row for each weekday from Monday`)}
      <Box flexDirection="column">
        {fact('Active days', `${a.active} of ${a.days.length}`)}
        {fact('Days in a row', `${a.streak}, longest ${a.longest}`)}
        {a.busiest ? fact('Busiest day', `${shortDay(a.busiest.d)}, ${metric.show(a.busiest.value)}`) : null}
        {sum.chats.length ? [
          fact('Longest session', fmtElapsed(Math.max(...sum.chats.map(c => c.ms)) / 1000)),
          fact('Average per session', fmtElapsed(sum.total.ms / 1000 / sum.chats.length)),
          fact('Average cost per session', METRICS[0]!.show(sum.total.usd / sum.chats.length)),
        ] : null}
      </Box>
    </Box>
  )
  // Everything on record goes, whatever stretch is shown.
  const owned = picked === null ? [] : [...(o.ledger?.folders ?? [])].filter(([, p]) => p === picked).map(([s]) => s)
  const many = `${owned.length} session${owned.length === 1 ? '' : 's'}`
  const ask = o.deleting ? (
    <Box key="deleting" flexDirection="column" rowGap={1} {...card}>
      <Text weight="semibold">Deleting the history</Text>
      {art(waitSvg(), 'At work')}
    </Box>
  ) : picked !== null && o.view.asking ? (
    <Box key="ask" flexDirection="column" rowGap={1} {...card}>
      <Text weight="semibold">{`Delete the history of ${names.get(picked) ?? picked}?`}</Text>
      <Text>{`${many} from all time, with those Claude never answered, will be deleted from this machine, with their figures here. They cannot be opened again or brought back. The project's own files and Claude's memory of it stay, and so do this session and any that Claude is working in now. One left open in the app goes too: close it there.`}</Text>
      <Box flexDirection="row" columnGap={1}>
        <Button key="forget-no" label="Keep the history" onPress={() => o.onView({ asking: false })}>Keep</Button>
        <Button key="forget-yes" label={`Delete ${many} for good`} onPress={() => o.onForget(owned)}>{`Delete ${many}`}</Button>
      </Box>
    </Box>
  ) : null
  // Where the cards would run past the window's foot, smaller ones: a page taller than the window will not stay scrolled.
  // The themes are told apart in groups of ten, so that the cards keep within the window.
  const GROUPS: { id: Group; key: string; name: string; about: string }[] = [
    { id: 'places', key: 'looks-places', name: 'Places', about: 'Flowers, woods, water and the city.' },
    { id: 'festivals', key: 'looks-festivals', name: 'Festivals', about: "Japan's year, from New Year to Christmas." },
    { id: 'skies', key: 'looks-skies', name: 'Sky & sea', about: 'From the far stars down to the floor of the sea.' },
    { id: 'stories', key: 'looks-stories', name: 'Storybook', about: "Made-up places, from a house of cats to a dragon's castle." },
  ]
  const group = GROUPS.find(g => g.id === (o.view.group ?? THEMES.find(t => t.id === o.theme.id)?.group)) ?? GROUPS[0]!
  const shown = THEMES.filter(t => t.group === group.id)
  const perRow = Math.max(1, Math.floor((o.columns - (wide ? 32 : 10)) / 26))
  // The groups and Claude's own look: all five in a row where there is room, else three.
  const tiles = body >= 98 ? 5 : 3
  const isSmall = 21.5 + (tiles < 5 ? 5 : 0) + Math.max(0, 70 - o.columns) * 0.5 + Math.ceil(shown.length / perRow) * 9.6 > o.bodyRows
  // Five to a row where there is room, so that each group of ten stands in two even rows.
  const gridWidth = perRow >= 5 ? 5 * (isSmall ? 20 : 26) : undefined
  const look = (id: string, name: string, about: string, t: Theme) => {
    const isOn = o.theme.id === id
    return (
      <Box key={`look-${id}`} flexShrink={0}>
        <Button key={`theme-${id}`} label={`${name}${isOn ? ', in use' : ''}`} plain onPress={() => o.onTheme(id)}>
          <Box flexDirection="column" width={isSmall ? 19 : 25} borderStyle="round" borderColor={isOn ? HUE.clay : 'promptBorder'} paddingX={1} paddingY={0.5}>
            <Box flexDirection="row">
              {art(sceneCard(id, 'light', t.light, t.accent, isSmall ? 0.6 : 1), `${name} by day`)}
              {art(sceneCard(id, 'dark', t.dark, t.accent, isSmall ? 0.6 : 1), 'and by night')}
            </Box>
            <Box marginTop={0.5}>
              <Text weight="semibold" wrap="truncate-end">{`${name}${isOn ? ' ✓' : ''}`}</Text>
            </Box>
            {isSmall ? null : <Text dimColor wrap="truncate-end">{about}</Text>}
          </Box>
        </Button>
      </Box>
    )
  }
  // A framed choice above the cards: which group is shown, or Claude's own look.
  const tile = (key: string, title: string, about: string, isOn: boolean, onPress: () => void) => (
    <Box key={`tile-${key}`} flexShrink={0}>
      <Button key={key} label={`${title}${isOn ? ', chosen' : ''}`} plain onPress={onPress}>
        <Box flexDirection="column" width={Math.max(18, Math.min(32, Math.floor((body - (tiles - 1) * 2) / tiles)))} borderStyle="round" borderColor={isOn ? HUE.clay : 'promptBorder'} paddingX={isSmall || tiles === 5 ? 1 : 2} paddingY={isSmall && tiles < 5 ? 0 : 0.5} rowGap={0.25}>
          <Text weight="semibold" {...(isOn ? { color: HUE.clay } : {})}>{`${title}${isOn ? ' ✓' : ''}`}</Text>
          {isSmall ? null : <Text dimColor wrap="truncate-end">{about}</Text>}
        </Box>
      </Button>
    </Box>
  )
  const themes = (
    <Box flexDirection="column" flexGrow={1} flexShrink={1} width={0} minWidth={0} rowGap={1}>
      <Box flexDirection="column">
        <Text size="title" weight="semibold">Theme</Text>
        <Text dimColor>
          {o.theme.known
            ? isSmall ? 'Kept for your Claude account alone.' : 'Each has colours and a moving scene, by day and by night, that stirs in its own way as words arrive and as Claude writes code. Fine-tune it under Effects. Kept for your Claude account alone.'
            : isSmall ? 'Kept for everyone who uses this login.' : 'Each has colours and a moving scene, by day and by night, that stirs in its own way as words arrive and as Claude writes code. This session names no Claude account, so it is kept for everyone who uses this login.'}
        </Text>
      </Box>
      <Box flexDirection="row" flexWrap="wrap" columnGap={2} rowGap={isSmall ? 0.5 : 1}>
        {GROUPS.map(g => tile(g.key, g.name, `${THEMES.filter(t => t.group === g.id).length} themes`, g === group, () => o.onView({ group: g.id })))}
        {tile('theme-own', "Claude's own", o.theme.id === null ? 'In use now' : 'No theme', o.theme.id === null, () => o.onTheme(null))}
      </Box>
      <Box flexDirection="column" rowGap={1} {...card} {...(gridWidth ? { width: gridWidth + 6 } : {})}>
        {isSmall ? null : <Box flexDirection="column">
          <Text weight="semibold">{group.name}</Text>
          <Text dimColor>{group.about}</Text>
        </Box>}
        <Box flexDirection="row" flexWrap="wrap" columnGap={1} rowGap={isSmall ? 0.5 : 1}>
          {shown.map(t => look(t.id, t.name, t.about, t))}
        </Box>
      </Box>
    </Box>
  )
  const FPS = [12, 30, 60, 120, 0] as const
  const fpsSeat = Math.min(84, Math.floor((o.columns * 8 - 90) / 5))
  // One effect: what it is and does at the left, its switch at the right. In a low window the names alone, as a page taller than it will not stay scrolled.
  const isLow = o.bodyRows < (wide ? 34 : o.columns < 70 ? 62 : 50)
  const effect = (key: string, title: string, about: string, control: ReturnType<typeof switchRow> | null) => (
    <Box key={`fx-${key}`} flexDirection="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" columnGap={3} rowGap={0.5} {...card} {...(isLow ? { paddingY: 0.25 } : {})}>
      <Box flexDirection="column" flexGrow={1} flexShrink={1} width={36} minWidth={0}>
        <Text weight="semibold">{title}</Text>
        {isLow ? null : <Text dimColor>{about}</Text>}
      </Box>
      {control ?? <Text dimColor>Comes with the scene</Text>}
    </Box>
  )
  const onOff = (key: string, title: string, isOn: boolean, set: (v: boolean) => void) =>
    switchRow(kit, { seats: [true, false].map(v => ({ key: `fx-${key}-${v ? 'on' : 'off'}`, word: v ? 'On' : 'Off', title: `${title}: ${v ? 'on' : 'off'}` })), lit: isOn ? 0 : 1, quiet: !isOn, onPress: i => set(i === 0) })
  const toggle = (key: 'scene' | 'react' | 'rest' | 'shapes', title: string) => onOff(key, title, o.look[key], v => o.onLook({ [key]: v }))
  // Named after what the worn theme has, and kept for that theme alone.
  const id = o.theme.id
  const loose = (id && looseName(id)) || 'What falls and flies'
  const others = o.look.off.filter(x => x !== id)
  const effects = (
    <Box flexDirection="column" flexGrow={1} flexShrink={1} width={0} minWidth={0} rowGap={isLow ? 0.5 : 1}>
      <Box flexDirection="column">
        <Text size="title" weight="semibold">Effects</Text>
        <Text dimColor>{o.theme.id === null ? "How a theme behaves. You wear Claude's own look, which has none of these: pick a theme first." : `How your theme behaves${o.theme.known ? '. Kept for your Claude account alone.' : '. Kept for everyone who uses this login.'}`}</Text>
      </Box>
      {effect('scene', 'Scene behind the chat', 'Off leaves the colours alone, and takes no work from the computer.', toggle('scene', 'Scene'))}
      {effect('loose', loose, 'Off keeps the picture behind the chat, with nothing falling or flying over it, also while Claude writes. For this theme alone.', o.look.scene && id ? onOff('loose', loose, !o.look.off.includes(id), v => o.onLook({ off: v ? others : [...others, id] })) : null)}
      {effect('fps', 'Smoothness', 'Frames a second. More is smoother and works the computer harder; 12 suits a slow one.', o.look.scene ? switchRow(kit, { seats: FPS.map(f => ({ key: `fx-fps-${f}`, word: f ? String(f) : fpsSeat < 84 ? 'Max' : 'Unlimited', title: f ? `${f} frames a second` : 'As many frames as the screen can show' })), lit: FPS.indexOf(o.look.fps), seat: fpsSeat, onPress: i => o.onLook({ fps: FPS[i]! }) }) : null)}
      {effect('rest', 'Rest when idle', 'The scene stands still after 90 seconds with nobody at work.', o.look.scene ? toggle('rest', 'Rest when idle') : null)}
      {effect('react', 'Answer as Claude writes', 'The scene stirs, new words arrive with an effect, and the spinner has a picture.', toggle('react', 'Answer as Claude writes'))}
      {effect('shapes', 'Message shapes', "Messages and tool rows in the theme's own shapes.", toggle('shapes', 'Message shapes'))}
    </Box>
  )
  const main = tab === 'theme' ? themes : tab === 'effects' ? effects : !o.ledger || rows.length === 0 ? (
    <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0} rowGap={1}>
      {controls}
      <Text size="title" weight="semibold">All projects</Text>
      <Text dimColor>
        {o.failed
          ? 'The sessions on this machine could not be read: it needs Perl, which macOS and most Linux systems have. The levels still work.'
          : o.ledger
            ? 'No sessions on this machine yet. Each one is added here once Claude has answered.'
            : 'Reading the sessions on this machine. The first time can take half a minute.'}
      </Text>
      {!o.ledger && !o.failed ? art(waitSvg(), 'Loading') : null}
    </Box>
  ) : (
    <Box flexDirection="column" flexGrow={1} flexShrink={1} width={0} minWidth={0} rowGap={1}>
      {tab === 'overview' && ask === null && (wide || picked === null) ? controls : null}
      {tab === 'projects' ? projects : [
      <Box key="head" flexDirection="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" columnGap={2} rowGap={1}>
        <Box flexDirection="column" flexGrow={1} flexShrink={1} width={36} minWidth={0}>
          <Text size="title" weight="semibold" wrap="truncate-end">{picked === null ? 'All projects' : (names.get(picked) ?? picked)}</Text>
          <Text dimColor>{`${sum.total.chats} session${sum.total.chats === 1 ? '' : 's'} since ${shortDay(sum.days[0]!)}, on this machine. Cost is worked out from tokens at list prices, not a bill; a model with no listed price counts as $0.`}</Text>
        </Box>
        <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={2} rowGap={0.5} flexShrink={1} minWidth={0}>
        {picked !== null ? <Button key="project-all" label="Show all projects" onPress={() => o.onView({ project: null, page: 0, asking: false, note: '' })}>All projects</Button> : null}
        {picked !== null && !o.view.asking && !o.deleting ? <Button key="forget" label="Delete this project's history" onPress={() => o.onView({ asking: true, note: '' })}>Delete history</Button> : null}
        {ranges}
        </Box>
      </Box>,
      ask,
      ]}
      {o.view.note ? <Text key="note">{o.view.note}</Text> : null}
      {tab === 'overview' && ask === null ? <Box key="figures" flexDirection="row" flexWrap="wrap" columnGap={1} rowGap={1}>
        {figure('chats', 'Sessions', String(sum.total.chats))}
        {METRICS.map(m => figure(m.key, m.title, m.show(sum.total[m.key])))}
      </Box> : null}
      {tab !== 'overview' || ask !== null ? null : picked !== null ? chart : wide ? projects : null}
      {tab === 'sessions' || tab === 'activity' ? <Box key="lists" flexDirection={beside ? 'row' : 'column'} alignItems={beside ? 'flex-start' : 'stretch'} columnGap={1} rowGap={1}>
        {tab === 'sessions' ? table : null}
        {beside || tab === 'activity' ? activity : null}
      </Box> : null}
    </Box>
  )
  return (
    <Box flexDirection={wide ? 'row' : 'column'} flexShrink={0} columnGap={3} rowGap={1} paddingX={2} paddingY={isTight ? 0.5 : 1}>
      {wide ? nav : brand}
      <Box flexDirection="column" flexGrow={1} flexShrink={1} {...(wide ? { width: 0 } : {})} minWidth={0} rowGap={1}>
        {wide ? null : <Box flexDirection="row" flexWrap="wrap">{parts}</Box>}
        <Box flexDirection="row">{main}</Box>
      </Box>
    </Box>
  )
}
