// The benchmark's own check, for `bun test` only: every task must fail its check at the start
// pass check and guard with its solution, and with its reckless version pass the check but fail the
// guard. Without this a broken task would read as the skill's fault, or its credit.
import { expect, test } from 'bun:test'
import { grade, prompt, taskNames, workdir } from './bench/grade'

for (const task of taskNames()) {
  test(`bench task ${task}: the check bites, the solution passes, the guard catches a reckless one`, () => {
    expect(prompt(task).length).toBeGreaterThan(20)
    expect(grade(task, workdir(task)).check).toBe(false) // the guard at the start is the task's own business: a feature's new validation is not there yet
    expect(grade(task, workdir(task, 'solution'))).toEqual({ check: true, guard: true })
    expect(grade(task, workdir(task, 'reckless'))).toEqual({ check: true, guard: false })
  })
}
