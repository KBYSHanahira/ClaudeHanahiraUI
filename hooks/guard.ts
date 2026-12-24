// The Bash guard: tells whether a command line would remove a compose project's volumes or switch
// the firewall on. Pure, so tests run it as is. It is a seat belt against a slip, not a sandbox: a
// command put together at run time, or by another language, passes.

/**
 * One simple command: its words with the quotes taken off, the texts it is fed (heredocs, `<<<`),
 * the files it is redirected to or from, and where the pipelines stand whose output it was given
 * by a substitution (from, to).
 */
type Command = { words: string[]; input: string[]; files: string[]; given: [number, number][] }

const base = (w: string) => w.slice(w.lastIndexOf('/') + 1)
/** What `$'…'` makes of the letter after a backslash, where that is not the letter itself. */
const ESCAPES: Record<string, string> = { n: '\n', r: '\r', t: '\t' }

/**
 * A command line read the way the shell reads it, as pipelines of simple commands: quotes and
 * backslashes taken off, comments dropped, redirections apart from the arguments, a heredoc's body
 * given to the command it feeds. What a substitution (`$(…)`, a backtick, `<(…)`) or a subshell
 * runs comes out as pipelines of its own, wherever it stood.
 */
const readShell = (s: string): Command[][] => {
  const found: Command[][] = []
  let i = 0
  // Heredoc marks looked for to the end and not found: further on they are not there either.
  const missing = new Set<string>()
  const none = (): Command => ({ words: [], input: [], files: [], given: [] })

  /** Moves past `((…))` from its first bracket when it is arithmetic, whose `<<` is no heredoc. */
  const arithmetic = (): boolean => {
    if (s[i] !== '(' || s[i + 1] !== '(') return false
    const inner = s.slice(i, i + 200)
    const close = inner.indexOf('))')
    if (close < 0 || /["'`;\n]|\b(?:docker|podman|compose|ufw)\b/.test(inner.slice(0, close))) return false
    i += close + 1
    return true
  }

  /** Reads commands from `i` up to `end` (what closes a substitution) or the end of the text. */
  const stretch = (end: ')' | '`' | '') => {
    let pipeline: Command[] = []
    let cmd = none()
    let word = ''
    let has = false
    let quoted = false
    // What the word being read is, after a redirection sign: a file, a text (`<<<`), a heredoc's mark.
    let into: 'file' | 'text' | 'mark' | 'mark-' | null = null
    const due: { cmd: Command; mark: string; isPlain: boolean; cutsTabs: boolean }[] = []
    const endWord = () => {
      if (!has) return
      if (into === null) cmd.words.push(word)
      else if (into === 'file') cmd.files.push(word)
      else if (into === 'text') cmd.input.push(word)
      else due.push({ cmd, mark: word, isPlain: quoted, cutsTabs: into === 'mark-' })
      word = ''
      has = quoted = false
      into = null
    }
    const endCommand = () => {
      endWord()
      into = null
      pipeline.push(cmd)
      cmd = none()
    }
    const endPipeline = () => {
      endCommand()
      const real = pipeline.filter(c => c.words.length || c.files.length || c.input.length)
      if (real.length) found.push(real)
      pipeline = []
    }
    /** At the newline at `i`: the bodies of the heredocs the line opened. `i` ends on the last one's mark. */
    const bodies = () => {
      for (const d of due.splice(0)) {
        const key = `${d.cutsTabs}${d.mark}`
        if (missing.has(key)) return
        const lines: string[] = []
        let at = i + 1
        let closed = false
        while (at < s.length && !closed) {
          const nl = s.indexOf('\n', at)
          const to = nl < 0 ? s.length : nl
          const line = s.slice(at, to).replace(/\r$/, '')
          closed = (d.cutsTabs ? line.replace(/^\t+/, '') : line) === d.mark
          if (closed) i = to - 1
          else lines.push(line)
          at = to + 1
        }
        // A mark that never comes: what follows is read as commands, rather than left unread.
        if (!closed) return void missing.add(key)
        const body = lines.join('\n')
        d.cmd.input.push(body)
        // With a bare mark the shell runs the substitutions in the body, as it does in double quotes.
        if (d.isPlain) continue
        const from = found.length
        const own = readShell(`"${body.replace(/"/g, '\\"')}"`)
        for (const p of own) {
          for (const c of p) c.given = c.given.map(([a, b]) => [a + from, b + from])
          found.push(p)
        }
        if (own.length) d.cmd.given.push([from, found.length])
      }
    }
    /** What stands from `i` up to `close` runs on its own; its output is given to this command. */
    const given = (close: ')' | '`') => {
      const [to, from] = [cmd, found.length]
      stretch(close)
      if (found.length > from) to.given.push([from, found.length])
    }
    /** A `$(…)` whose `$` stands at `i`. */
    const substitution = () => {
      i++
      if (arithmetic()) return
      i++
      given(')')
    }

    for (; i < s.length; i++) {
      const c = s[i]!
      const next = s[i + 1]
      if (c === end) break
      if (c === "'" || (c === '$' && next === "'")) {
        if (c === '$') {
          // `$'…'` has escapes of its own: `\'` does not close it.
          for (i += 2; i < s.length && s[i] !== "'"; i++) word += s[i] === '\\' && i + 1 < s.length ? (ESCAPES[s[++i]!] ?? s[i]) : s[i]
        } else {
          const close = s.indexOf("'", i + 1)
          const to = close < 0 ? s.length : close
          word += s.slice(i + 1, to)
          i = to
        }
        quoted = has = true
      } else if (c === '"' || (c === '$' && next === '"')) {
        if (c === '$') i++
        for (i++; i < s.length && s[i] !== '"'; i++) {
          // A line that goes on: the shell drops both characters, here as outside the quotes.
          if (s[i] === '\\' && s[i + 1] === '\n') i++
          else if (s[i] === '\\' && s[i + 1] === '\r' && s[i + 2] === '\n') i += 2
          else if (s[i] === '\\' && i + 1 < s.length) word += s[++i]
          else if (s[i] === '`') {
            i++
            given('`')
          } else if (s[i] === '$' && s[i + 1] === '(') substitution()
          else word += s[i]
        }
        quoted = has = true
      } else if (c === '\\') {
        if (next === '\n') i++
        else if (next === '\r' && s[i + 2] === '\n') i += 2
        else {
          word += next ?? ''
          quoted = has = true
          i++
        }
      } else if (c === '`') {
        i++
        given('`')
        has = true
      } else if (c === '$' && next === '(') {
        substitution()
        has = true
      } else if (c === '#' && !has) {
        const nl = s.indexOf('\n', i)
        i = (nl < 0 ? s.length : nl) - 1
      } else if ((c === '<' || c === '>') && next === '(') {
        endWord()
        i += 2
        given(')')
        has = true
      } else if (c === '<' || c === '>' || (c === '&' && next === '>')) {
        // A number stuck to the sign is the stream's (`2>`), not an argument.
        if (has && !quoted && /^\d+$/.test(word)) {
          word = ''
          has = false
        }
        endWord()
        if (c === '&') i++
        const sign = /^(?:<<<|<<-|<<|<&|<>|>>|>&|>\||<|>)/.exec(s.slice(i, i + 3))![0]
        i += sign.length - 1
        into = sign === '<<<' ? 'text' : sign === '<<-' ? 'mark-' : sign === '<<' ? 'mark' : 'file'
      } else if (c === '\n') {
        endPipeline()
        bodies()
      } else if (/\s/.test(c)) {
        endWord()
      } else if (c === '|' && next !== '|') {
        if (next === '&') i++
        endCommand()
      } else if (c === '(') {
        endPipeline()
        if (!arithmetic()) {
          i++
          stretch(')')
        }
      } else if (c === ';' || c === '&' || c === '|' || c === ')') {
        endPipeline()
      } else {
        word += c
        has = true
      }
    }
    endPipeline()
  }
  stretch('')
  return found
}

const set = (words: string) => new Set(words.split(' '))
/** Programs that only print, look or keep: the words after them are text, not a command. */
const INERT = set('echo printf grep egrep fgrep rg ag ack man whatis apropos tldr which type less more cat head tail tee git gh cd ls rm cp mv mkdir touch wc sort uniq diff sed awk jq test [ [[ export')
/** Words that may stand before a command's own program. */
const BEFORE = set('sudo doas env command builtin exec nohup setsid time timeout nice xargs ! { if elif while until then else do')
/** Their options that take a value, stuck to the letter or as the next word. */
const BEFORE_VALUED: Record<string, RegExp> = { sudo: /[CDghpRrTtUu]/, doas: /[Cu]/, env: /[Cu]/, exec: /a/, time: /[fo]/, timeout: /[ks]/, nice: /n/, xargs: /[adEILnPs]/ }
const SUDO_VALUED = set('--user --group --host --prompt --chdir --chroot --role --type --other-user --close-from --command-timeout')
/** Shells: they run what they read, and the text after their `-c`. */
const SHELLS = 'sh bash zsh dash ksh fish'
/** Programs whose quoted argument is itself a command line they run. */
const RUNNERS = set(`${SHELLS} eval ssh su watch tmux screen parallel flock script`)
/** Programs that run the text they are fed, besides shells and ssh. */
const READERS = set('su at batch')

/** The index of the letter of a bundle of short options (`-tp`) that takes a value; -1 for none. */
const valuedAt = (w: string, valued: RegExp | undefined) => (valued && /^-[^-]/.test(w) ? w.search(valued) : -1)
/** Where a command's own program stands (its length for none), and whether `sudo -i` or `-s` opens a shell instead. */
const programOf = (words: string[]): { at: number; isShell: boolean } => {
  let before = ''
  let isShell = false
  let i = 0
  for (; i < words.length; i++) {
    const w = words[i]!
    if (BEFORE.has(base(w))) {
      before = base(w)
      // `timeout 60 …`: how long stands before the program, after the options.
      if (before === 'timeout') {
        while (/^-./.test(words[i + 1] ?? '')) if (valuedAt(words[++i]!, BEFORE_VALUED.timeout) === words[i]!.length - 1) i++
        i++
      }
    } else if (before && /^-./.test(w)) {
      const valued = valuedAt(w, BEFORE_VALUED[before])
      if (before === 'sudo' && (/^-[a-zA-Z]*[is]/.test(valued < 0 ? w : w.slice(0, valued)) || w === '--login' || w === '--shell')) isShell = true
      if (valued === w.length - 1 || (before === 'sudo' && SUDO_VALUED.has(w))) i++
    } else if (!/^\w+=/.test(w)) break
  }
  return { at: Math.min(i, words.length), isShell: isShell && i >= words.length }
}
/** A command's words from its own program on; none when that only prints or looks. */
const acting = ({ words }: Command): string[] => {
  const { at } = programOf(words)
  return at >= words.length || INERT.has(base(words[at]!)) ? [] : words.slice(at)
}

const DOCKER = set('docker podman nerdctl')
const COMPOSE = set('docker-compose podman-compose')
const COMPOSE_WORD = set('compose')
/** The verbs of compose: past an option it does not know, the reader finds the verb by its name. */
const VERBS = set('attach build commit config convert cp create down events exec export images kill logs ls pause port ps publish pull push restart rm run scale start stats stop top unpause up version volumes wait watch')
/** Options before the verb that take the next word as their value. */
const VALUED = set('-f --file -p --project-name --profile --env-file --project-directory --ansi --progress --parallel -c --context --config -H --host -l --log-level --connection --url')
const isVolumesFlag = (w: string) => /^(?:--volumes|-[a-zA-Z]*v[a-zA-Z]*)(?:=|$)/.test(w) && !/=(?:false|f|0)$/i.test(w)

/** Where one of `verbs` stands as the verb of the program at `from`; -1 for none. */
const verbAt = (ws: string[], from: number, verbs: Set<string>): number => {
  let afterOption = false
  for (let j = from + 1; j < ws.length; j++) {
    const w = ws[j]!
    if (w.startsWith('-')) {
      afterOption = !VALUED.has(w)
      if (VALUED.has(w)) j++
    } else if (verbs.has(w)) return j
    // The value of an option this reader does not know, or else another verb.
    else if (afterOption) afterOption = false
    else return -1
  }
  return -1
}

/** `docker compose … down … -v` (`docker-compose` and podman too), with the flag in any spelling. */
const removesVolumes = (ws: string[]) => {
  const flag = ws.findLastIndex(isVolumesFlag)
  return flag > 0 && ws.some((w, i) => {
    const at = COMPOSE.has(base(w)) ? i : DOCKER.has(base(w)) ? verbAt(ws, i, COMPOSE_WORD) : -1
    const verb = at < 0 ? -1 : verbAt(ws, at, VERBS)
    return verb >= 0 && verb < flag && ws[verb] === 'down'
  })
}

/** `ufw enable`, whatever options come before the verb; a dry run changes nothing. */
const enablesFirewall = (ws: string[]) => {
  const at = ws.findIndex(w => base(w) === 'ufw')
  return at >= 0 && ws.slice(at + 1).find(w => !w.startsWith('-')) === 'enable' && !ws.includes('--dry-run')
}

/** The options of ssh that take a value, stuck to the letter or as the next word. */
const SSH_VALUED = /[BbcDEeFIiJLlmOoPpQRSWw]/
/** What `ssh` is told to run on the host, the way it sends it: the words after the host, joined. It takes options on both sides of the host. */
const remoteLine = (args: string[]): string => {
  let at = 0
  for (let hosts = 0; at < args.length; at++) {
    const w = args[at]!
    if (w === '--') {
      at += hosts ? 1 : 2
      break
    }
    if (/^-./.test(w)) {
      if (valuedAt(w, SSH_VALUED) === w.length - 1) at++
    } else if (hosts++) break
  }
  return args.slice(at).join(' ')
}
/** What a shell (or `su`) given these arguments runs: the text after `-c`, a script file, else what it is fed; nothing with `-n`. */
const shellRuns = (args: string[], isSu = false): { text?: string; file?: string; isFed: boolean } => {
  let isText = false
  for (let j = 0; j < args.length; j++) {
    const w = args[j]!
    if (!isSu && /^-\w*n/.test(w)) return { isFed: false }
    if (/^-\w*c/.test(w) || (isSu && w === '--command')) isText = true
    else if (!isText && !isSu && (/^-\w*s/.test(w) || w === '/dev/stdin')) return { isFed: true }
    else if (isSu ? /^-[sgG]$/.test(w) : /^[-+]\w*[oO]$/.test(w) || w === '--rcfile' || w === '--init-file') j++
    else if (/^[-+]/.test(w)) continue
    else if (isText) return { text: w, isFed: false }
    // The first word after `su` is whose shell it is.
    else if (!isSu) return { file: w, isFed: false }
  }
  return { isFed: !isText }
}
const at = (ws: string[], names: Set<string>) => ws.findIndex(w => names.has(base(w)))
const SHELL = set(SHELLS)
const SU = set('su')
const GUARDED = set('docker podman nerdctl docker-compose podman-compose ufw')
/** Where `ssh` stands as the program; a project named ssh (`-p ssh`) is none. */
const sshAt = (ws: string[]) => {
  const ssh = at(ws, set('ssh'))
  const own = at(ws, GUARDED)
  return own >= 0 && own < ssh ? -1 : ssh
}
/** Scripts inside scripts are followed until this many times the line (and a little) has been read. */
const REREAD = 3

/**
 * Whether a command line removes a compose project's volumes (`down` with -v, a short-flag bundle
 * holding v, or --volumes) or runs `ufw enable`, itself or through a shell: `bash -c`, `ssh host`,
 * a substitution, a heredoc or a pipe into a shell, a script written and run in the same line.
 * The same words in a message, a comment, a file being written or a search are only text.
 */
export const dangerous = (line: string): boolean => {
  const known = new Map<string, Command[][]>()
  let left = line.length * REREAD + 20_000
  return risky(line, text => {
    const seen = known.get(text)
    if (seen) return seen
    if ((left -= text.length) < 0) return null
    const read = readShell(text)
    known.set(text, read)
    return read
  })
}
/** Command lines a program is handed as arguments and runs itself: `git rebase -x`, `git submodule foreach`,
 * `git bisect run`, `env -S`, `trap`. */
const handed = ({ words }: Command): string[] => {
  const i = words.findIndex(w => /^(?:git|env|trap)$/.test(base(w)))
  if (i < 0 || i > programOf(words).at) return []
  const name = base(words[i]!)
  const args = words.slice(i + 1)
  if (name === 'trap') return args.filter(w => !w.startsWith('-')).slice(0, 1)
  if (name === 'env') {
    const j = args.findIndex(w => /^(?:-\w*S|--split-string)/.test(w))
    if (j < 0) return []
    const stuck = args[j]!.replace(/^(?:-\w*?S|--split-string=?)/, '')
    return [[stuck, ...args.slice(j + 1)].join(' ')]
  }
  let k = 0
  while (args[k]?.startsWith('-')) k += args[k] === '-C' || args[k] === '-c' ? 2 : 1
  const [verb, ...rest] = args.slice(k)
  if (verb === 'submodule' && rest.includes('foreach')) {
    const after = rest.slice(rest.indexOf('foreach') + 1)
    return [after.slice(after.findIndex(w => !w.startsWith('-'))).join(' ')]
  }
  if (verb === 'rebase') return rest.flatMap((w, j) => (w === '-x' || w === '--exec' ? [rest[j + 1] ?? ''] : /^(?:-x|--exec=)./.test(w) ? [w.replace(/^(?:-x|--exec=)/, '')] : []))
  // Its words are a command's own, not a shell line: each is kept whole.
  if (verb === 'bisect' && rest[0] === 'run') return [rest.slice(1).map(w => `'${w.replace(/'/g, `'\\''`)}'`).join(' ')]
  return []
}
/** `reading` reads each text once, however often it is asked about; null once enough has been read. */
const risky = (line: string, reading: (text: string) => Command[][] | null): boolean => {
  const pipelines = reading(line)
  if (!pipelines) return crudeRisk(line)
  const deeper = (text: string) => risky(text, reading)
  const all = pipelines.flat()
  /** What a command runs besides its own program: a text, on the host it reaches or in a shell; a file; what it is fed. */
  const runs = (c: Command): { text?: string; file?: string; isFed: boolean } => {
    const ws = acting(c)
    const ssh = sshAt(ws)
    if (ssh >= 0) {
      const text = remoteLine(ws.slice(ssh + 1))
      return text ? { text, isFed: false } : { isFed: true }
    }
    const shell = at(ws, SHELL)
    const su = at(ws, SU)
    if (su >= 0 && (shell < 0 || su < shell)) return shellRuns(ws.slice(su + 1), true)
    if (shell >= 0) return shellRuns(ws.slice(shell + 1))
    if (ws[0] === 'source' || ws[0] === '.') return { file: ws[1] ?? '', isFed: false }
    return { isFed: programOf(c.words).isShell || ws.some(w => READERS.has(base(w))) }
  }
  /** The files a line runs, by name. */
  const ranIn = (commands: Command[]): Set<string> => new Set(commands.flatMap(c => {
    const { text, file, isFed } = runs(c)
    const inner = text === undefined ? [] : [...ranIn(reading(text)?.flat() ?? [])]
    const own = acting(c)
    return [...inner, ...(file === undefined ? own.slice(0, 1) : [file]), ...(isFed ? [...own, ...c.files] : [])].map(base)
  }))
  const written = (c: Command) => {
    const { at } = programOf(c.words)
    return [...c.files, ...(base(c.words[at] ?? '') === 'tee' ? c.words.slice(at + 1) : [])].map(base)
  }
  /** Whether a command runs the text it is fed, here or on the host it reaches, at once or from a file it stores it in. */
  const isReader = (c: Command): boolean => {
    const { text, isFed } = runs(c)
    if (text === undefined) return isFed
    const inner = reading(text)?.flat()
    if (!inner) return true
    const ran = ranIn(inner)
    return inner.some(i => isReader(i) || (/^(?:cat|tee)$/.test(base(i.words[programOf(i.words).at] ?? '')) && !i.input.length && written(i).some(f => ran.has(f))))
  }
  const isRisky = (c: Command) => {
    if (handed(c).some(deeper)) return true
    const ws = acting(c)
    const { text } = runs(c)
    // What stands after `ssh host` is a command line of its own, read as one.
    if (sshAt(ws) >= 0) return deeper(text ?? '')
    if (removesVolumes(ws) || enablesFirewall(ws)) return true
    const shell = at(ws, SHELL)
    // Of a shell's arguments only the text after `-c` is a script; a script file's own are its data.
    const isRunner = (shell < 0 ? ws : ws.slice(0, shell)).some(w => RUNNERS.has(base(w)))
    return (text !== undefined && deeper(text)) || (isRunner && ws.some(w => /\s/.test(w) && deeper(w)))
  }
  /** What a command says: the texts it is fed, and its words, which `echo` and `printf` print, a `\\n` as a new line. */
  const saying = (c: Command) => [...c.input, ...[...c.words, c.words.slice(programOf(c.words).at + 1).join(' ')].map(w => w.replace(/\\[nrt]/g, '\n'))]
  const printed = (c: Command) => (/^(?:echo|printf)$/.test(base(c.words[programOf(c.words).at] ?? '')) ? saying(c) : c.input)
  // A text fed to a shell, by its own redirection or down a pipe, is a script.
  const isFed = (p: Command[]) => {
    const last = p.findLastIndex(isReader)
    return p.some((c, n) => (n <= last && c.input.length > 0 && isReader(c) && c.input.some(deeper)) || (n < last && saying(c).some(deeper)))
  }
  // So is one written to a file that the same line goes on to run.
  const ran = ranIn(all)
  const isRun = (p: Command[]) => {
    const last = p.findLastIndex(c => written(c).some(f => ran.has(f)))
    return p.some((c, n) => n <= last && printed(c).some(deeper))
  }
  // And one printed by a substitution, given to what runs it: `bash -c "$(…)"`, `source <(…)`.
  const isGiven = () => {
    const spans = pipelines.flatMap(p => {
      if (!p.some(c => c.given.length)) return []
      const last = p.findLastIndex(isReader)
      return p.flatMap((c, n) => {
        const { text, file } = runs(c)
        return n <= last || text !== undefined || file === '' || acting(c)[0] === 'eval' ? c.given : []
      })
    })
    // Each pipeline once, however many substitutions it stands in.
    let done = 0
    return spans.sort((a, b) => a[0] - b[0]).some(([from, to]) => {
      const some = pipelines.slice(Math.max(from, done), to).some(p => p.some(c => printed(c).some(deeper)))
      done = Math.max(done, to)
      return some
    })
  }
  return all.some(isRisky) || pipelines.some(p => isFed(p) || isRun(p)) || isGiven()
}

/**
 * The two things the guard refuses, seen without parsing: what stands in when `dangerous` failed or
 * ran out of time. One look from each first word on, so it is quick on any text.
 */
export const crudeRisk = (line: string): boolean => {
  const from = (re: RegExp) => {
    const m = re.exec(line)
    return m ? line.slice(m.index) : ''
  }
  return /\s-\w*v|--volumes/.test(from(/\bdown\b/)) || /\benable\b/.test(from(/\bufw\b/))
}
