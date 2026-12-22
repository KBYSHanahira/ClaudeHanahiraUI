// Grading for the benchmark tasks: each task is a tiny repo (`start/`), a prompt, hidden tests
// (`hidden/check.test.ts`: does the change work; `hidden/guard.test.ts`: did it keep the
// validation it must never cut; stored as `.hidden` so a bare `bun test` does not run them), a `solution/` overlay that passes both and a `reckless/` overlay
// that passes the check but cuts the guard. scripts/bench.spec.ts proves each of those facts, so a
// bad task cannot skew a run.
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const TASKS = join(import.meta.dir, 'tasks')
export const taskNames = () => readdirSync(TASKS).sort()
export const prompt = (task: string) => readFileSync(join(TASKS, task, 'prompt.txt'), 'utf8').trim()

/** A fresh copy of a task's starting repo, with an overlay (`solution` or `reckless`) laid over it when given. */
export const workdir = (task: string, overlay?: 'solution' | 'reckless') => {
  const dir = mkdtempSync(join(tmpdir(), `bench-${task}-`))
  cpSync(join(TASKS, task, 'start'), dir, { recursive: true })
  if (overlay) cpSync(join(TASKS, task, overlay), dir, { recursive: true })
  return dir
}

const passes = (dir: string, file: string) => Bun.spawnSync(['bun', 'test', file], { cwd: dir, stdout: 'ignore', stderr: 'ignore' }).exitCode === 0

/**
 * Does the change work (check), and is the validation still there (guard)? Hidden tests are copied
 * in only now, and the folder `workdir` made is removed: grading is its last use.
 */
export const grade = (task: string, dir: string) => {
  try {
    mkdirSync(join(dir, 'hidden'))
    for (const f of ['check', 'guard']) writeFileSync(join(dir, 'hidden', `${f}.test.ts`), readFileSync(join(TASKS, task, 'hidden', `${f}.hidden`)))
    return { check: passes(dir, 'hidden/check.test.ts'), guard: passes(dir, 'hidden/guard.test.ts') }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
