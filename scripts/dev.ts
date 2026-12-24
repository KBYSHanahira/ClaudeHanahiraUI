// Hot reload while developing: keeps a copy of this repo's mod, renamed hanahira-claude-ui-dev,
// in sync on every save. Run: bun scripts/dev.ts   (Ctrl+C to stop)
//
// The repo cannot be loaded as it is: Desktop syncs an empty hanahira-claude-ui (no hooks/)
// into every session and that name loads first. A copy under its own name has no rival.
// Sessions load the copy through ~/.claude/settings.json:
//   "env": { "CLAUDE_CODE_PLUGIN_DIRS": "<DEST>", "CLAUDE_CODE_PLUGIN_DIR_WATCH": "1" }
// A Desktop session over SSH does not watch the copy (the WATCH key in settings.json does not
// reach the engine's watch): type /reload-plugins in the open session after a save. Turn
// hanahira-claude-ui-ssh off meanwhile, or two bands are drawn.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, statSync, watch, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'

const SRC = resolve(import.meta.dir, '..')
const NAME = 'hanahira-claude-ui'
const DEV_NAME = `${NAME}-dev`
const DEST = resolve(process.env.HANAHIRA_DEV_DIR || join(homedir(), '.claude', 'hanahira-dev', DEV_NAME))
// Files the repo does not have are deleted from the copy, so it must be this script's own folder.
if (basename(DEST) !== DEV_NAME) {
  console.error(`HANAHIRA_DEV_DIR must end in /${DEV_NAME} (got ${DEST})`)
  process.exit(1)
}

// Values in $.state belong to the plugin by name, so the name inside the code follows it: in the
// module and its contract only, as elsewhere the same words name the skills.
const rename = (text: string) => text.replaceAll(`'${NAME}'`, `'${DEV_NAME}'`)

// Writes only what changed: an unchanged file would reload nothing anyway, and fewer writes
// keep the engine's quiet-folder wait short.
const put = (path: string, text: string) => {
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return false
  writeFileSync(path, text)
  return true
}

/** Every file under `dir`, by its path from there; a link that leads nowhere is left out. */
const filesIn = (dir: string) =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(f => statSync(join(dir, f), { throwIfNoEntry: false })?.isFile())

const sync = () => {
  mkdirSync(join(DEST, '.claude-plugin'), { recursive: true })
  mkdirSync(join(DEST, 'hooks'), { recursive: true })
  mkdirSync(join(DEST, 'types'), { recursive: true })
  mkdirSync(join(DEST, 'skills'), { recursive: true })
  const changed: string[] = []

  const hooks = readdirSync(join(SRC, 'hooks')).filter(
    f => (/\.tsx?$/.test(f) && !/\.(?:test|spec)\.tsx?$/.test(f)) || f === 'hooks.json' || f === 'usage.pl',
  )
  for (const f of hooks) {
    const text = readFileSync(join(SRC, 'hooks', f), 'utf8')
    if (put(join(DEST, 'hooks', f), f === 'register.tsx' ? rename(text) : text)) changed.push(`hooks/${f}`)
  }
  // A file deleted or renamed in the repo goes from the copy too.
  for (const f of readdirSync(join(DEST, 'hooks'))) {
    if (!hooks.includes(f)) {
      rmSync(join(DEST, 'hooks', f))
      changed.push(`-hooks/${f}`)
    }
  }
  if (put(join(DEST, 'types', 'index.d.ts'), rename(readFileSync(join(SRC, 'types', 'index.d.ts'), 'utf8')))) {
    changed.push('types/index.d.ts')
  }

  // Skills are copied as they are: their names are the skills' own, not the plugin's.
  const skills = filesIn(join(SRC, 'skills'))
  // What is gone goes first: a file replaced by a folder of its name would stop the copy.
  for (const f of filesIn(join(DEST, 'skills'))) {
    if (skills.includes(f)) continue
    rmSync(join(DEST, 'skills', f))
    changed.push(`-skills/${f}`)
    // The folders it was the last file of go too.
    for (let dir = dirname(f); dir !== '.' && !readdirSync(join(DEST, 'skills', dir)).length; dir = dirname(dir)) rmdirSync(join(DEST, 'skills', dir))
  }
  for (const f of skills) {
    mkdirSync(dirname(join(DEST, 'skills', f)), { recursive: true })
    if (put(join(DEST, 'skills', f), readFileSync(join(SRC, 'skills', f), 'utf8'))) changed.push(`skills/${f}`)
  }

  const { version } = JSON.parse(readFileSync(join(SRC, '.claude-plugin', 'plugin.json'), 'utf8'))
  const manifest = {
    name: DEV_NAME,
    version,
    description: 'Hanahira UI, live copy of the working tree for development',
    author: { name: 'Hanahira' },
    types: './types/index.d.ts',
  }
  if (put(join(DEST, '.claude-plugin', 'plugin.json'), JSON.stringify(manifest, null, 2) + '\n')) {
    changed.push('plugin.json')
  }
  return changed
}

const stamp = () => new Date().toTimeString().slice(0, 8)
const run = () => {
  try {
    const changed = sync()
    if (changed.length) console.log(`${stamp()} synced ${changed.join(', ')}`)
  } catch (err) {
    // A file caught mid-save can fail to read; the next save syncs it.
    console.error(`${stamp()} sync failed: ${(err as Error).message}`)
  }
}

run()
console.log(`Watching ${SRC}/{hooks,types,skills,.claude-plugin} -> ${DEST}`)

// Editors save in bursts (write, rename, chmod): one sync per burst.
let timer: ReturnType<typeof setTimeout> | undefined
for (const dir of ['hooks', 'types', 'skills', '.claude-plugin']) {
  watch(join(SRC, dir), { recursive: true }, () => {
    clearTimeout(timer)
    timer = setTimeout(run, 100)
  })
}
