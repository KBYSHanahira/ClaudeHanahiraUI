export type Info = { name: string; branch: string | null }
export type Stats = {
  tools: number
  byTool: Record<string, number>
  files: string[]
  last: string | null
}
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
      // Bumped as a transcript header's coming-in ends, so it is drawn again at rest.
      chatRest: number
      settle: number
      agents: Agent[]
      code: { net: number; candles: { o: number; h: number; l: number; c: number; v: number }[]; cur: { o: number; h: number; l: number; c: number; v: number } | null }
      seconds: number | null
      info: Info | null
      skill: Skill
      outcome: Outcome | null
    }
  }
}
