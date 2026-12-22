// scripts/install-ssh.sh, update.sh and dev.ts, run for real in a throwaway home against a stand-in
// `claude` that writes down what it was asked. `bun test` only: they need a disk and processes.
import { afterAll, describe, expect, test } from 'bun:test'
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const REPO = resolve(import.meta.dir, '..')
const homes: string[] = []
afterAll(() => homes.forEach(h => rmSync(h, { recursive: true, force: true })))

/** A home of its own, with a `claude` that logs each call and fails on what `FAIL` names. */
const home = () => {
  const dir = mkdtempSync(join(tmpdir(), 'hanahira-install-'))
  homes.push(dir)
  const claude = join(dir, 'claude')
  writeFileSync(claude, '#!/bin/sh\necho "$*" >> "$HOME/calls"\ncase "$*" in *"${FAIL:-nothing at all}"*) exit 1;; esac\n')
  chmodSync(claude, 0o755)
  const dest = join(dir, '.claude', 'hanahira-ssh')
  const run = (script: string, env: Record<string, string> = {}, cwd = dir) => {
    const r = Bun.spawnSync(['bash', script], { cwd, env: { PATH: process.env.PATH!, HOME: dir, CLAUDE: claude, ...env }, stdout: 'pipe', stderr: 'pipe' })
    return { code: r.exitCode, out: r.stdout.toString(), err: r.stderr.toString() }
  }
  return {
    dir, claude, dest, run,
    copy: join(dest, 'hanahira-claude-ui-ssh'),
    install: (env: Record<string, string> = {}, cwd = dir) => run(join(REPO, 'scripts/install-ssh.sh'), env, cwd),
    calls: () => readFileSync(join(dir, 'calls'), 'utf8').trim().split('\n'),
  }
}
const left = (h: ReturnType<typeof home>) => readdirSync(join(h.dir, '.claude')).sort()

describe('install-ssh.sh', () => {
  test('a whole copy under the SSH name, without tests, registered; nothing of the work left behind', () => {
    const h = home()
    expect(h.install()).toMatchObject({ code: 0, err: '' })
    const names = readdirSync(join(h.copy, 'hooks'))
    expect(names).toContain('register.tsx')
    expect(names.filter(n => /\.(test|spec)\./.test(n))).toEqual([])
    // Every file the module imports came along.
    for (const n of names.filter(n => /\.tsx?$/.test(n))) {
      for (const m of readFileSync(join(h.copy, 'hooks', n), 'utf8').matchAll(/from '\.\/([\w-]+)'/g)) expect([n, m[1], names.some(f => f.startsWith(`${m[1]}.ts`))]).toEqual([n, m[1], true])
    }
    const code = readFileSync(join(h.copy, 'hooks/register.tsx'), 'utf8')
    expect(code).toContain("plugin: 'hanahira-claude-ui-ssh'")
    expect(code).not.toContain("'hanahira-claude-ui'")
    expect(readFileSync(join(h.copy, 'types/index.d.ts'), 'utf8')).toContain("'hanahira-claude-ui-ssh': {")
    // The note after a compaction names skills by their own names, which no copy renames.
    expect(readFileSync(join(h.copy, 'hooks/mode.ts'), 'utf8')).toBe(readFileSync(join(REPO, 'hooks/mode.ts'), 'utf8'))
    expect(readFileSync(join(h.copy, 'skills/hanahira-claude-ui/SKILL.md'), 'utf8')).toMatch(/^\+ ╭─ -\(O\)- Hanahira Claude UI V\d+ · SSH · ● ACTIVE$/m)
    expect(readFileSync(join(h.copy, 'hooks/version.ts'), 'utf8')).toContain("= 'SSH'")
    expect(left(h)).toEqual(['hanahira-ssh'])
    expect(h.calls().slice(-3)).toEqual([`plugin marketplace add ${h.dest}`, 'plugin install hanahira-claude-ui-ssh@hanahira-ssh --scope user', 'plugin disable hanahira-claude-ui@inline --scope user'])
  })

  test('hooks only, once chosen, stays chosen until taken back', () => {
    const h = home()
    h.install({ HANAHIRA_SSH_SKILLS: '0' })
    expect(existsSync(join(h.copy, 'skills'))).toBe(false)
    h.install()
    expect(existsSync(join(h.copy, 'skills'))).toBe(false)
    h.install({ HANAHIRA_SSH_SKILLS: '1' })
    h.install()
    expect(existsSync(join(h.copy, 'skills'))).toBe(true)
  })

  test('a failed registration puts the copy from before back; a first install says what to do', () => {
    const h = home()
    h.install()
    writeFileSync(join(h.copy, 'mark'), 'before')
    const r = h.install({ FAIL: 'plugin install' })
    expect(r.code).not.toBe(0)
    expect(r.err).toContain('The copy from before is back')
    expect(readFileSync(join(h.copy, 'mark'), 'utf8')).toBe('before')
    expect(left(h)).toEqual(['hanahira-ssh'])
    const first = home().install({ FAIL: 'marketplace add' })
    expect(first.code).not.toBe(0)
    expect(first.err).toContain('run this again')
  })

  test('one run at a time; a lock left by a run that died is taken over', () => {
    const h = home()
    mkdirSync(join(h.dir, '.claude'))
    writeFileSync(`${h.dest}.lock`, `${process.pid}\n`)
    const busy = h.install()
    expect(busy.code).toBe(1)
    expect(busy.err).toContain(`process ${process.pid}`)
    expect(existsSync(h.dest)).toBe(false)
    writeFileSync(`${h.dest}.lock`, '4194999\n') // past the largest process id
    expect(h.install().code).toBe(0)
    expect(left(h)).toEqual(['hanahira-ssh'])
  })

  /** Programs of the test's own ahead of the machine's: `{ mv: '…shell script…' }`. */
  const shims = (dir: string, programs: Record<string, string>) => {
    const bin = join(dir, 'bin')
    mkdirSync(bin, { recursive: true })
    for (const [name, body] of Object.entries(programs)) {
      writeFileSync(join(bin, name), `#!/bin/bash\n${body}\n`)
      chmodSync(join(bin, name), 0o755)
    }
    return { PATH: `${bin}:${process.env.PATH}` }
  }

  test('stopped twice, it still puts the copy from before back and registers it', async () => {
    const h = home()
    h.install()
    writeFileSync(join(h.copy, 'mark'), 'before')
    rmSync(join(h.dir, 'calls'))
    // Slow enough to be stopped in the middle of a call.
    writeFileSync(h.claude, '#!/bin/sh\necho "$*" >> "$HOME/calls"\nsleep 0.15\n')
    const p = Bun.spawn(['bash', join(REPO, 'scripts/install-ssh.sh')], { cwd: h.dir, env: { PATH: process.env.PATH!, HOME: h.dir, CLAUDE: h.claude }, stdout: 'pipe', stderr: 'pipe' })
    const asked = async (what: string, times: number) => {
      for (const end = Date.now() + 5000; Date.now() < end; await Bun.sleep(5)) {
        if (existsSync(join(h.dir, 'calls')) && h.calls().filter(c => c.includes(what)).length >= times) return
      }
      throw new Error(`never asked: ${what}`)
    }
    await asked('marketplace add', 1)
    p.kill('SIGTERM')
    await asked('marketplace remove', 2) // the one of the way back
    p.kill('SIGTERM')
    p.kill('SIGINT')
    expect(await p.exited).toBe(143)
    expect(await new Response(p.stderr).text()).toContain('the copy from before is back')
    expect(h.calls().slice(-2)).toEqual([`plugin marketplace add ${h.dest}`, 'plugin install hanahira-claude-ui-ssh@hanahira-ssh --scope user'])
    expect(readFileSync(join(h.copy, 'mark'), 'utf8')).toBe('before')
    expect(left(h)).toEqual(['hanahira-ssh'])
  })

  test('stopped, or failing, while the old copy is taken away: the new one stays, registered', () => {
    // `rm` cut short halfway, and one that is stopped as it ends.
    for (const body of ['/bin/rm -rf "$2/hanahira-claude-ui-ssh/hooks"; exit 1', '/bin/rm "$@"; kill -TERM $PPID']) {
      const h = home()
      h.install()
      const whole = readdirSync(h.copy, { recursive: true }).length
      const count = 'case "$2" in *.old) if [ -d "$2" ]; then ' + body + '; exit; fi;; esac\nexec /bin/rm "$@"'
      expect(h.install(shims(h.dir, { rm: count })).code).not.toBe(0)
      expect(readdirSync(h.copy, { recursive: true }).length).toBe(whole)
      expect(h.calls().filter(c => / (?:install|uninstall|marketplace) /.test(c)).at(-1)).toBe('plugin install hanahira-claude-ui-ssh@hanahira-ssh --scope user')
      expect(h.install().code).toBe(0)
      expect(left(h).filter(n => n !== 'calls')).toEqual(['hanahira-ssh'])
    }
  })

  test('killed between the two moves, the next run finds the copy and what was chosen', () => {
    const h = home()
    h.install({ HANAHIRA_SSH_SKILLS: '0' })
    renameSync(h.dest, `${h.dest}.old`)
    expect(h.install().code).toBe(0)
    expect(existsSync(join(h.copy, 'skills'))).toBe(false)
    expect(left(h)).toEqual(['hanahira-ssh'])
  })

  test('the copy in use cannot be moved: it stays, registered as it was', () => {
    const h = home()
    h.install()
    rmSync(join(h.dir, 'calls'))
    const r = h.install(shims(h.dir, { mv: 'case "${@: -1}" in *.old) echo "mv: busy" >&2; exit 1;; esac\nexec /bin/mv "$@"' }))
    expect([r.code, r.err.includes('untouched')]).toEqual([1, true])
    expect(existsSync(join(h.dir, 'calls'))).toBe(false)
    expect(left(h)).toEqual(['hanahira-ssh'])
  })

  test('a sed that takes the word after -i as a suffix (macOS) gives the same copy', () => {
    const [here, mac] = [home(), home()]
    here.install()
    const bsd = 'if [ "$1" = -i ]; then echo "sed: -i takes a suffix here" >&2; exit 1; fi\nexec /usr/bin/env -i PATH=/usr/bin:/bin sed "$@"'
    expect(mac.install(shims(mac.dir, { sed: bsd }))).toMatchObject({ code: 0, err: '' })
    const files = (h: ReturnType<typeof home>) => readdirSync(h.copy, { recursive: true }).map(String).sort()
    expect(files(mac)).toEqual(files(here))
    for (const f of ['hooks/register.tsx', 'hooks/version.ts', 'types/index.d.ts', 'skills/hanahira-claude-ui/SKILL.md', 'skills/hanahira-claude-ui/references/banners.md']) {
      expect([f, readFileSync(join(mac.copy, f), 'utf8') === readFileSync(join(here.copy, f), 'utf8')]).toEqual([f, true])
    }
  })

  test('a disk that takes no more leaves no lock; a folder that is someone else\'s is refused', () => {
    const h = home()
    const full = Bun.spawnSync(['bash', '-c', 'ulimit -f 0; exec bash "$0"', join(REPO, 'scripts/install-ssh.sh')], { cwd: h.dir, env: { PATH: process.env.PATH!, HOME: h.dir, CLAUDE: h.claude }, stdout: 'pipe', stderr: 'pipe' })
    expect(full.exitCode).not.toBe(0)
    expect(left(h)).toEqual([])
    mkdirSync(h.dest)
    writeFileSync(join(h.dest, 'work'), 'mine')
    const r = h.install()
    expect([r.code, r.err.includes('did not install')]).toEqual([1, true])
    expect(readFileSync(join(h.dest, 'work'), 'utf8')).toBe('mine')
    expect(left(h)).toEqual(['hanahira-ssh'])
  })

  test('started together on a dead run\'s lock, one goes in and the copy is whole', async () => {
    // Half the rounds over a copy in place: the others start while it is being swapped.
    for (let round = 0; round < 6; round++) {
      const h = home()
      if (round % 2) h.install()
      mkdirSync(join(h.dir, '.claude'), { recursive: true })
      writeFileSync(`${h.dest}.lock`, '4194999\n')
      const runs = Array.from({ length: 4 }, () => Bun.spawn(['bash', join(REPO, 'scripts/install-ssh.sh')], { cwd: h.dir, env: { PATH: process.env.PATH!, HOME: h.dir, CLAUDE: h.claude }, stdout: 'ignore', stderr: 'pipe' }))
      const said = await Promise.all(runs.map(async p => [await p.exited, await new Response(p.stderr).text()] as const))
      expect(said.filter(([code]) => code === 0).length).toBeGreaterThan(0)
      for (const [code, err] of said) if (code) expect(err).toContain('Another install is running')
      expect(existsSync(join(h.copy, 'hooks/register.tsx'))).toBe(true)
      expect(left(h)).toEqual(['hanahira-ssh'])
    }
  })

  test('relative paths and a slash at the end work; a folder of another name, or a claude that is a folder, is refused', () => {
    const h = home()
    expect(h.install({ HANAHIRA_SSH_DIR: '.claude/hanahira-ssh/', CLAUDE: './claude' })).toMatchObject({ code: 0, err: '' })
    expect(h.calls()).toContain(`plugin marketplace add ${h.dest}`)
    // With CDPATH set, `cd` prints where it went.
    expect(h.run('scripts/install-ssh.sh', { CDPATH: '.:/tmp' }, REPO)).toMatchObject({ code: 0, err: '' })
    expect(h.install({ HANAHIRA_SSH_DIR: h.dir }).code).toBe(1)
    expect(h.install({ CLAUDE: h.dir }).err).toContain('claude CLI not found')
  })
})

describe('update.sh', () => {
  /** A clone of a repository that holds this one's scripts, hooks and skills as they are now. */
  const cloned = (dir: string) => {
    const git = (cwd: string, ...a: string[]) => {
      const r = Bun.spawnSync(['git', '-c', 'user.name=t', '-c', 'user.email=t@localhost', ...a], { cwd, stdout: 'pipe', stderr: 'pipe' })
      if (r.exitCode) throw new Error(r.stderr.toString())
    }
    const origin = join(dir, 'origin')
    for (const f of ['scripts', 'hooks', 'types', 'skills', '.claude-plugin/plugin.json', 'LICENSE']) cpSync(join(REPO, f), join(origin, f), { recursive: true })
    git(origin, 'init', '-q')
    git(origin, 'add', '-A')
    git(origin, 'commit', '-qm', 'one')
    git(dir, 'clone', '-q', origin, 'clone')
    writeFileSync(join(origin, 'hooks/fresh.ts'), '// new\n')
    git(origin, 'add', '-A')
    git(origin, 'commit', '-qm', 'two')
    return join(dir, 'clone')
  }

  test('piped from curl on an SSH host, it pulls the clone the install came from and installs it', () => {
    const h = home()
    const clone = cloned(h.dir)
    expect(h.run(join(clone, 'scripts/install-ssh.sh')).code).toBe(0)
    expect(existsSync(join(h.copy, 'hooks/fresh.ts'))).toBe(false)
    const r = Bun.spawnSync(['bash'], { cwd: h.dir, env: { PATH: process.env.PATH!, HOME: h.dir, CLAUDE: h.claude }, stdin: readFileSync(join(REPO, 'scripts/update.sh')), stdout: 'pipe', stderr: 'pipe' })
    expect([r.exitCode, r.stderr.toString().includes('fatal')]).toEqual([0, false])
    expect(existsSync(join(h.copy, 'hooks/fresh.ts'))).toBe(true)
  })

  test('with the clone gone it says so and changes nothing; with no SSH install it updates from the marketplace', () => {
    const h = home()
    h.install()
    writeFileSync(join(h.dest, 'installed-from'), 'clone=/nowhere\nskills=1\n')
    const before = h.calls().length
    const alone = join(h.dir, 'alone')
    mkdirSync(join(alone, 'scripts'), { recursive: true })
    cpSync(join(REPO, 'scripts/update.sh'), join(alone, 'scripts/update.sh'))
    const r = h.run(join(alone, 'scripts/update.sh'))
    expect([r.code, r.err.includes('git pull --ff-only')]).toEqual([1, true])
    expect(h.calls().length).toBe(before)
    const plain = home()
    expect(plain.run(join(REPO, 'scripts/update.sh'), { FAIL: 'uninstall' }).code).toBe(0)
    expect(plain.calls()).toEqual(['plugin marketplace update hanahira-plugins', 'plugin uninstall HanahiraClaudeUI@hanahira-plugins', 'plugin update hanahira-claude-ui@hanahira-plugins'])
  })
})

describe('dev.ts', () => {
  const dev = join(REPO, 'scripts/dev.ts')
  test('a folder of any other name is refused, untouched', () => {
    const h = home()
    writeFileSync(join(h.dir, 'mine'), 'x')
    const r = Bun.spawnSync(['bun', dev], { env: { ...process.env, HANAHIRA_DEV_DIR: h.dir }, stdout: 'pipe', stderr: 'pipe' })
    expect([r.exitCode, r.stderr.toString().includes('must end in /hanahira-claude-ui-dev')]).toEqual([1, true])
    expect(readdirSync(h.dir).sort()).toEqual(['claude', 'mine'])
  })

  test('the copy holds what the repo holds: renamed in the module only, no tests, nothing stale', async () => {
    const h = home()
    const dest = join(h.dir, 'hanahira-claude-ui-dev')
    mkdirSync(join(dest, 'skills/gone/references'), { recursive: true })
    mkdirSync(join(dest, 'hooks'), { recursive: true })
    writeFileSync(join(dest, 'skills/gone/references/old.md'), 'x')
    writeFileSync(join(dest, 'hooks/old.ts'), 'x')
    symlinkSync('/nowhere/at/all', join(dest, 'skills/dangling'))
    const p = Bun.spawn(['bun', dev], { env: { ...process.env, HANAHIRA_DEV_DIR: dest }, stdout: 'pipe', stderr: 'pipe' })
    try {
      let said = ''
      for await (const chunk of p.stdout) if ((said += new TextDecoder().decode(chunk)).includes('Watching')) break
      expect(said).toContain('synced')
    } finally {
      p.kill()
      await p.exited
    }
    expect(existsSync(join(dest, 'skills/gone'))).toBe(false)
    expect(existsSync(join(dest, 'hooks/old.ts'))).toBe(false)
    expect(readdirSync(join(dest, 'hooks')).filter(n => /\.(test|spec)\./.test(n))).toEqual([])
    expect(readFileSync(join(dest, 'hooks/register.tsx'), 'utf8')).toContain("plugin: 'hanahira-claude-ui-dev'")
    expect(readFileSync(join(dest, 'hooks/mode.ts'), 'utf8')).toBe(readFileSync(join(REPO, 'hooks/mode.ts'), 'utf8'))
  })
})
