// A/B benchmark of the core skill: each task is run by `claude -p` once without the skill and once
// with it (SKILL.md appended to the system prompt), in a throwaway repo, and scored on what changed
// (lines added, files touched) and on the hidden tests (the change works; the validation is kept).
// It spends real tokens, so it never runs by itself:
//   bun scripts/bench/run.ts [--runs 3] [--model <id>] [--budget 0.5] [--tasks dedupe,pagecount]
// Both arms run with --bare, so hooks, memory and CLAUDE.md of this machine do not leak into either;
// --bare reads only ANTHROPIC_API_KEY, so set it. The skill arm gets the core SKILL.md only: no
// companions, no helpers, no banner. It measures how the work is done, not the whole mode.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { grade, prompt, taskNames, workdir } from './grade'

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? (process.argv[i + 1] ?? fallback) : fallback
}
const runs = Number(arg('runs', '3'))
const budget = arg('budget', '0.5')
const model = arg('model', '')
const only = arg('tasks', '')
const skill = readFileSync(join(import.meta.dir, '../../skills/hanahira-claude-ui/SKILL.md'), 'utf8')
const framing = 'Hanahira Claude UI mode is ON at the full level for this session.\n\n'

const sh = (cwd: string, ...cmd: string[]) => Bun.spawnSync(cmd, { cwd, stdout: 'pipe', stderr: 'pipe' }).stdout.toString()

const once = (task: string, withSkill: boolean) => {
  const dir = workdir(task)
  sh(dir, 'git', 'init', '-q')
  sh(dir, 'git', '-c', 'user.name=bench', '-c', 'user.email=bench@localhost', 'commit', '-q', '--allow-empty', '-m', 'start')
  sh(dir, 'git', 'add', '-A')
  sh(dir, 'git', '-c', 'user.name=bench', '-c', 'user.email=bench@localhost', 'commit', '-q', '-m', 'start files')
  const cmd = ['claude', '-p', prompt(task), '--bare', '--permission-mode', 'acceptEdits', '--no-session-persistence', '--max-budget-usd', budget]
  if (model) cmd.push('--model', model)
  if (withSkill) cmd.push('--append-system-prompt', framing + skill)
  const run = Bun.spawnSync(cmd, { cwd: dir, stdout: 'pipe', stderr: 'pipe', timeout: 300_000 })
  sh(dir, 'git', 'add', '-A')
  const rows = sh(dir, 'git', 'diff', '--cached', '--numstat').trim().split('\n').filter(Boolean).map(l => l.split('\t'))
  const added = rows.reduce((n, r) => n + (Number(r[0]) || 0), 0)
  return { ok: run.exitCode === 0, added, files: rows.length, ...grade(task, dir) }
}

const tasks = taskNames().filter(t => !only || only.split(',').includes(t))
const total = { off: { added: 0, check: 0, guard: 0, n: 0 }, on: { added: 0, check: 0, guard: 0, n: 0 } }
console.log('task        arm   run  added files check guard')
for (const task of tasks)
  for (let r = 1; r <= runs; r++)
    for (const arm of ['off', 'on'] as const) {
      const x = once(task, arm === 'on')
      if (!x.ok) console.log(`${task.padEnd(11)} ${arm.padEnd(4)} ${r}    (claude exited non-zero: not counted)`)
      else {
        console.log(`${task.padEnd(11)} ${arm.padEnd(4)} ${String(r).padEnd(4)} ${String(x.added).padEnd(5)} ${String(x.files).padEnd(5)} ${x.check ? 'pass ' : 'FAIL '} ${x.guard ? 'pass' : 'FAIL'}`)
        const t = total[arm]
        t.added += x.added
        t.check += x.check ? 1 : 0
        t.guard += x.guard ? 1 : 0
        t.n++
      }
    }
for (const arm of ['off', 'on'] as const) {
  const t = total[arm]
  console.log(`${arm.padEnd(4)}: ${t.n} runs, ${(t.added / Math.max(t.n, 1)).toFixed(1)} lines added a run, works ${t.check}/${t.n}, validation kept ${t.guard}/${t.n}`)
}
