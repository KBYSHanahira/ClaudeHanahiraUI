export type Info = { name: string; branch: string | null }
export type Stats = { tools: number }
export type Usage = {
  usd: number | null
  percent: number | null
  tokens: number | null
  window: number | null
  limits: { kind: string; percentUsed: number; resetsAt?: string }[]
}

// Hanahira Claude UI mode as the band tells it: on once one of its skills loads, off once the
// person switches it off; `loaded` names the parts loaded this session ('core', 'design', ...).
// `level`: the level picked by a command or the band's buttons; left out (older records) = full.
export type Level = 'lite' | 'full' | 'ultra'
export type Skill = { on: boolean; loaded: string[]; level?: Level }

// How the latest main turn ended: the band's status chip and bar show it until the next starts.
export type Outcome = 'done' | 'error' | 'stopped'

/** How a person wants their theme to behave. */
export type Look = {
  /** The moving scene behind the chat; without it a theme is its colours. */
  scene: boolean
  /** How many times a second the scene is drawn; 12 is the light one, 0 as often as the screen can. */
  fps: 12 | 30 | 60 | 120 | 0
  /** Whether the scene, the messages and the spinner answer as Claude writes. */
  react: boolean
  /** Whether the scene stands still while nobody is at work. */
  rest: boolean
  /** The themes whose falling and flying things are left out, by id. */
  off: string[]
  /** Messages and tool rows in the theme's own shapes. */
  shapes: boolean
}
// What the settings page shows: how many days back (0: all), the figure it ranks and draws by (`newest`: projects by last use instead), the
// project picked (its folder; null: all), what is searched for, the part shown (`tab`), the table's page, the first project listed (`from`), and whether
// the page is asking if the project's history should go; `note` says what came of that.
export type Board = { festive?: boolean; days: 7 | 30 | 90 | 0; metric: 'usd' | 'ms' | 'tok'; newest: boolean; project: string | null; find: string; tab: 'overview' | 'sessions' | 'activity' | 'projects' | 'theme' | 'effects'; page: number; from: number; asking: boolean; note: string }

export type Tokens = { input: number; output: number; cacheRead: number; cacheWrite: number }

export type Agent = {
  id: string
  name: string
  type: string
  model: string
  effort: string | null
  background: boolean
  status: 'running' | 'done' | 'error' | 'stopped'
  startedAt: number
  endedAt: number | null
  tools: number
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
  /** Output speed of its latest measured response, tokens a second; null or left out = not measured yet. */
  tps?: number | null
  /** A subagent, or a shell command running in the background; left out (older records) = agent. */
  kind?: 'agent' | 'shell'
}

declare module 'claude-code' {
  interface PluginState {
    'hanahira-claude-ui': {
      stats: Stats
      usage: Usage
      // `at`: when the account may next be asked (ms), `limits`: its per-model weeks.
      scoped: { at: number; readAt?: number; limits: Usage['limits'] }
      tokens: Tokens
      model: string | null
      runMs: number
      speed: { tps: number | null; peak: number }
      tick: number
      /** Goes up when the settings page has new figures to show. */
      counted: number
      agents: Agent[]
      seconds: number | null
      info: Info | null
      skill: Skill
      // The saved level this chat began at; kept with the conversation, so a resume finds it.
      begun: Level | null
      // The version `begun` stood at when another chat took over: until it moves on, it is the last chat's.
      begunLeft: number | null
      // The compaction summary the mode's note was last added after.
      noted: string | null
      /** The theme's scene: still while nobody has been at work for a while, calm, stirred while Claude writes code or words, or settling again after either. */
      stir: 'still' | 'calm' | 'busy' | 'ebb' | 'say' | 'hush'
      outcome: Outcome | null
      board: Board
      /** Goes up when a message's arrival has played. */
      landed: number
      look: Look
    }
  }
}
