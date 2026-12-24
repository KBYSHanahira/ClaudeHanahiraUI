import { describe, expect, test } from 'claude-code/testing'

import { projectNames, readLedger, summary, TEMP } from './ledger'

const at = (day: number, hour = 12) => new Date(2027, 0, day, hour).getTime()
// One million input tokens of Opus 5.6: $4.
const line = (s: string, folder: string, day: number, input = 1_000_000) => ['U', s, folder, `2027-01-${String(day).padStart(2, '0')}`, 'claude-opus-5-6', input, 0, 0, 0, 0, 60_000, 1, at(day) / 1000].join('\t')
const read = (...lines: string[]) => readLedger(lines.join('\n'))

describe('the history', () => {
  test('a helper counts for its chat, a worktree for its project, temporary folders for one name', () => {
    const { rows, titles } = read('T\ta\tFix it', line('a', '/srv/shop/.claude/worktrees/x', 1), line('a', '', 1), line('b', '/tmp/x', 1), line('c', '/tmp', 1), 'U\tbroken', '')
    expect(rows.map(r => [r.s, r.p, r.usd, r.n])).toEqual([['a', '/srv/shop', 8, 2], ['b', TEMP, 4, 1], ['c', TEMP, 4, 1]])
    expect(titles.get('a')).toBe('Fix it')
    // One Claude never answered has no figures, but is still its project's.
    const quiet = read(line('q', '/srv/shop', 1, 0))
    expect([quiet.rows.length, quiet.folders.get('q')]).toEqual([0, '/srv/shop'])
  })

  test('a name many sessions share gives way to what each is about', () => {
    const { titles } = read('T\ta\tShop', 'P\ta\tFix the till', 'T\tb\tShop', 'P\tb\tAdd a cart', 'T\tc\tOnly one', 'P\tc\thm', 'T\td\tShop')
    expect([...'abcd'].map(s => titles.get(s))).toEqual(['Fix the till', 'Add a cart', 'Only one', 'Shop'])
  })

  test('an hour of cache costs twice the input; a model with no known price costs nothing', () => {
    const row = (model: string) => ['U', 'a', '/a', '2027-01-01', model, 0, 0, 0, 0, 1_000_000, 0, 1, 1].join('\t')
    expect(read(row('claude-opus-5-6')).rows[0]!.usd).toBe(8)
    expect(read(row('someone-else-1')).rows[0]).toMatchObject({ usd: 0, tok: 1_000_000 })
  })

  test('a stretch counts its own days, a chat over two days once, and compares only with days on record', () => {
    const { rows } = read(line('old', '/shop', 1), line('a', '/shop', 9), line('a', '/shop', 10), line('b', '/site', 10, 5_000_000))
    const week = summary(rows, at(10, 1), 7, 'usd')
    expect([week.total.usd, week.total.chats, week.before, week.projects.map(p => p.p)]).toEqual([28, 2, null, ['/site', '/shop']])
    expect(week.projects.map(p => p.at)).toEqual(week.projects.map(p => Math.max(...rows.filter(r => r.p === p.p).map(r => r.at))))
    expect(week.projects.map(p => p.bars.slice(-2))).toEqual([[0, 20], [4, 4]])
    expect(week.stacks.map(s => s.values.slice(-2))).toEqual([[0, 20], [4, 4]])
    expect(summary(rows, at(10, 1), 3, 'usd').before).toMatchObject({ usd: 0, chats: 0 })
    const shop = summary(rows, at(11, 1), 0, 'usd', '/shop')
    expect([shop.total.chats, shop.projects.length, shop.activity.streak, shop.activity.active]).toEqual([2, 2, 2, 3])
    // By the week, a chat over two of its days is one there.
    const long = summary([...read(line('z', '/z', 1)).rows.map(r => ({ ...r, d: '2026-08-01' })), ...rows], at(10, 1), 0, 'usd')
    expect([long.size, long.spark.chats.at(-1)]).toEqual([7, week.total.chats])
    // Picked alone or not, a project keeps its colour.
    expect(shop.stacks[0]!.color).toBe(week.stacks[1]!.color)
  })

  test('two folders of one name are told apart', () => {
    expect([...projectNames(['/a/web', '/b/web', '/b/api']).values()]).toEqual(['a/web', 'b/web', 'api'])
    expect([...projectNames(['/a/x/web', '/b/x/web', '/c/y/web']).values()]).toEqual(['a/x/web', 'b/x/web', 'y/web'])
  })
})
