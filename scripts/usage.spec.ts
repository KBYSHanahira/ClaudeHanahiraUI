import { afterAll, expect, test } from 'bun:test'
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

const home = mkdtempSync(join(tmpdir(), 'usage-'))
afterAll(() => rmSync(home, { recursive: true, force: true }))
const id = (n: number) => `0000000${n}-0000-4000-8000-000000000000`
const put = (path: string, text: string, old = true) => {
  const f = join(home, path)
  mkdirSync(dirname(f), { recursive: true })
  writeFileSync(f, text)
  if (old) utimesSync(f, 1_700_000_000, 1_700_000_000)
}
const line = (chat: string, cwd: string) =>
  `{"type":"assistant","cwd":"${cwd}","sessionId":"${chat}","requestId":"req_${chat}","timestamp":"2027-01-15T05:00:12.345Z","message":{"model":"claude-opus-5-6","usage":{"input_tokens":10,"output_tokens":5}}}\n`
const run = (...drop: string[]) => {
  const r = Bun.spawnSync(['perl', join(import.meta.dir, '../hooks/usage.pl'), join(home, 'projects'), join(home, 'cache.tsv'), ...drop], { env: { ...process.env, CLAUDE_CONFIG_DIR: home } })
  expect([r.exitCode, r.stderr.toString()]).toEqual([0, ''])
  return r.stdout.toString()
}
const there = (path: string) => existsSync(join(home, 'projects', path))

test('named chats go with their folders, idle ones too; those at work, the one asking, unnamed ones and the memory stay', () => {
  for (const n of [1, 2, 3, 4, 5, 6]) put(`projects/-shop/${id(n)}.jsonl`, line(id(n), '/shop'), n !== 3)
  put(`projects/-shop/${id(1)}/subagents/agent-a.jsonl`, line(id(1), '/shop'))
  put(`projects/-shop/${id(1)}/tool-results/x.txt`, 'x')
  put('projects/-shop/memory/MEMORY.md', 'x')
  put(`sessions/${process.pid}.json`, `{"pid":${process.pid},"sessionId":"${id(2)}","status":"busy"}`)
  // Another live process: the one that runs this test.
  put(`sessions/${process.ppid}.json`, `{"pid":${process.ppid},"sessionId":"${id(5)}","status":"idle"}`)
  expect(run()).not.toContain('D\t')
  const out = run(`-${id(6)}`, id(1), id(2), id(3), id(5), id(6), '../../etc')
  expect(out).toStartWith('D\t2\t3\t0\n')
  expect([1, 2, 3, 4, 5, 6].map(n => [there(`-shop/${id(n)}.jsonl`), out.includes(id(n))])).toEqual([[false, false], [true, true], [true, true], [true, true], [false, false], [true, true]])
  expect([there(`-shop/${id(1)}`), there('-shop/memory/MEMORY.md')]).toEqual([false, true])
  // Nor do its figures come back from the cache.
  expect(run()).not.toContain(id(1))
})

test('a window still reading while another deletes does not bring the deleted back', async () => {
  put(`projects/-race/${id(9)}.jsonl`, line(id(9), '/race'))
  run()
  // A pipe holds the first window's reading open, as a long history does.
  const slow = join(home, 'projects/-race/slow.jsonl')
  Bun.spawnSync(['mkfifo', slow])
  const first = Bun.spawn(['perl', join(import.meta.dir, '../hooks/usage.pl'), join(home, 'projects'), join(home, 'cache.tsv')], { env: { ...process.env, CLAUDE_CONFIG_DIR: home }, stdout: 'pipe' })
  await Bun.sleep(300)
  renameSync(slow, join(home, 'slow'))
  expect(run(id(9))).toStartWith('D\t1\t0\t0\n')
  writeFileSync(join(home, 'slow'), '')
  expect(await new Response(first.stdout).text()).not.toContain(id(9))
  expect(run()).not.toContain(id(9))
})

test('a branched session counts only what it added, and is told by its first real prompt', () => {
  const said = (chat: string, text: string) =>
    `{"type":"user","cwd":"/shop","sessionId":"${chat}","timestamp":"2027-01-15T05:00:00.000Z","message":{"role":"user","content":${JSON.stringify(text)}}}\n`
  const first = said(id(7), 'hello') + said(id(7), 'admin password: hunter2') + said(id(7), 'แก้ปุ่ม "จ่ายเงิน" ให้หน่อยครับ') + line(id(7), '/shop')
  put(`projects/-shop/${id(7)}.jsonl`, first)
  put(`projects/-shop/${id(8)}.jsonl`, first + said(id(8), 'Now the cart page, please') + line(id(8), '/shop').replace('"input_tokens":10', '"input_tokens":3'))
  const out = run()
  expect(out).toContain(`P\t${id(7)}\tแก้ปุ่ม "จ่ายเงิน" ให้หน่อยครับ\n`)
  expect(out).toContain(`P\t${id(8)}\tNow the cart page, please\n`)
  expect(out).not.toContain('hunter2')
  const input = (n: number) => out.split('\n').map(l => l.split('\t')).filter(l => l[0] === 'U' && l[1] === id(n)).reduce((t, l) => t + Number(l[5]), 0)
  expect([input(7), input(8)]).toEqual([10, 3])
})

test('a prompt or a name that gives a key is never shown, talk of passwords is, and the cache is the owner’s alone', () => {
  const said = (chat: string, text: string) =>
    `{"type":"user","cwd":"/keys","sessionId":"${chat}","timestamp":"2027-01-15T05:00:00.000Z","message":{"role":"user","content":${JSON.stringify(text)}}}\n`
  // Made up here, and put together so that no scanner takes them for real ones.
  const given = [`docker run x:latest tunnel run --token ${'eyJ'}hIjoiFAKE00000`, `use my key ${'sk'}-ant-FAKE0000000000 to deploy`, 'the db password is FAKEhunter2', 'clone https://me:FAKEpw@host.example/x.git now', 'รหัสผ่านคือ FAKE1234 ช่วยตั้งให้ที', 'mysql --password FAKE999 -u root shop']
  given.forEach((text, i) => put(`projects/-keys/${id(i)}.jsonl`, said(id(i), text) + said(id(i), `What came after ${i} here`) + line(id(i), '/keys')))
  put(`projects/-keys/${id(8)}.jsonl`, `{"type":"custom-title","customTitle":"token=FAKE5","sessionId":"${id(8)}"}\n` + said(id(8), 'ปุ่ม Reset Password ให้หน่อยครับ') + line(id(8), '/keys'))
  const out = run()
  expect(out).not.toContain('FAKE')
  given.forEach((_, i) => expect(out).toContain(`P\t${id(i)}\tWhat came after ${i} here\n`))
  expect(out).toContain(`P\t${id(8)}\tปุ่ม Reset Password ให้หน่อยครับ\n`)
  expect(statSync(join(home, 'cache.tsv')).mode & 0o777).toBe(0o600)
})

test('a session names who made it, never by address', () => {
  put('.claude.json', '{"oauthAccount":{"emailAddress":"mali@example.com","displayName":"Mali"}}')
  const by = (chat: string, mail: string) => `{"attachment":{"type":"session_context","context":{"userEmail":"The user's email address is ${mail}. Use it"}},"type":"attachment","sessionId":"${chat}"}\n`
  put(`projects/-who/${id(1)}.jsonl`, by(id(1), 'mali@example.com') + line(id(1), '/who'))
  put(`projects/-who/${id(2)}.jsonl`, by(id(2), 'somchai@example.com') + line(id(2), '/who'))
  const out = run()
  expect(out).toContain(`W\t${id(1)}\tMali\n`)
  expect(out).toContain(`W\t${id(2)}\tsomchai\n`)
  expect(out).not.toContain('example.com')
})
