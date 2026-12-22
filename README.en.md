<div align="center">

# 🌸 Hanahira Claude UI

**Turn Claude Code into a dashboard you can read at a glance, and give it a senior colleague's working mode.**

[![Language: 日本語](https://img.shields.io/badge/lang-日本語-e8825f?style=for-the-badge)](README.md)
[![Language: English](https://img.shields.io/badge/lang-English-9b8cf7?style=for-the-badge)](README.en.md)

![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-9b8cf7?style=flat-square)
![Version](https://img.shields.io/badge/version-1.20.0-d97757?style=flat-square)
![Skills](https://img.shields.io/badge/skills-Version_38-e8825f?style=flat-square)
![Interface mod](https://img.shields.io/badge/type-interface_mod-4aa3f0?style=flat-square)

[🇯🇵 日本語](README.md) ｜ **🇬🇧 English (this page)**

<img src="docs/preview.png" alt="Hanahira Claude UI status band: agent cards, the level switch, the context meter, the ledger of figures" width="900">

</div>

---

One plugin, two parts:

- **🖥️ The interface** — a status band above the prompt (context, usage limits, cost, tokens, speed, agents). Always on, nothing to configure.
- **🧠 The skills** — *Hanahira Claude UI mode*, an opt-in way of working: Claude sizes each task, asks only when it must, checks before it claims "done", and answers short without dropping facts. Nineteen companions add rules for data, design, frontend, backend, security, debugging, performance, APIs, DevOps, remote machines, networking, Windows, automation, AI, MCP, mobile, the browser, remote Claude and programming languages.

## 🚀 Quick start

In the Claude Code **terminal** (not the desktop app's chat box):

```text
/plugin install hanahira-claude-ui --marketplace KBYSHanahira/ClaudeHanahiraUI
```

Answer `y` to add the marketplace, pick **User scope**, then open a new session. The band appears above the prompt. To switch the working mode on, send `/Hanahira Claude UI on`.

Other ways to install, SSH hosts included: [📦 Installation](#-installation).

---

## 🖥️ The interface

### The status band

| | Part | What it shows |
| :-: | :-- | :-- |
| 📊 | **Header** | One line: the Claude bot (it conducts while Claude works), the project in a serif with its git branch after it, and at the right the turn's state (`Working` in clay, `Success` in moss, `Error` in brick), the level switch (`Off` `Lite` `Full` `Ultra`; the one in use is a clay key) and Save (`Saved` once it is the saved default). |
| ▮▮▮ | **Context** | The context used, the largest figure on the band, with what is left, the window size and a meter under it. Figure and meter turn sand at 60% and brick from 85%; until then the figure is plain ink. |
| ▬ | **Gauges** | 5-hour limit, 7-day limit and model speed (tok/s), each with a meter under its words. The limits say when they reset (`resets 3h 20m`) and appear only when the account reports rate limits. When the account also reports a week counted for one model (`seven_day_fable`), the 7-day column shows it as a second meter, named after a dot of the same colour (`● Fable 41%`). |
| 💰 | **Totals** | Cost (as the engine reports it), tokens, time spent working, model. Gauges and totals are columns of one ledger under a hairline, their captions, figures and lines on shared baselines; every column keeps the width its words need, and on a narrow pane columns wrap onto the next line, under a hairline of their own, rather than being cut or shrunk. |
| ✦ | **Foot** | The skills in use at the left; at the right the plugin's version, the skills' version and which copy of the skills runs. |
| 🤖 | **Agent cards** | Background subagents and commands as two-line cards in columns. At the left a small stage: an agent is a helper bot in the colour of its effort, dressed for its trade (read from its type, then its name), before a low pixel sun; a background command is a terminal. Then the name, and under it model, effort and speed; at the right a ring that turns while it runs, over what it is (`Agent` or `Bg app`). Once it ends the stage takes the colour of how. Tools, tokens and estimated cost ride on its alt text. A finished card shows its check for about three seconds, then leaves. |


The band is drawn from Claude's own look: one clay orange (`#d97757`, a darker `#b5532f` on light) on warm charcoal or paper, moss, sand, brick and sky only where a value means it, no boxes, only a hairline over the figures, a serif for names and figures and the system sans for the rest (Thai and Japanese faces included). It follows the app's light and dark theme. The foot names which copy of the skills is in use: `Account` (synced from your claude.ai account) or `SSH` (installed on an SSH host by `install-ssh.sh`).

> **Honesty rule:** every word on an agent card is a real value. The model is what the API reported, the effort is what the engine sent; anything unknown is left out or reads `model pending`, never guessed. A per-agent cost is an **estimate** from the price table in `hooks/agents.ts`, marked `≈`.

> **Why the token count looks huge:** Tokens adds up every response's input, output, cache reads and cache writes. In a long session the same context is re-read from the cache on every response, so the total reaches hundreds of millions. A cache read costs far less than ordinary input.

### Motion

Calm, and only to say something happened. While Claude works the pixel bot, as it is, conducts: a baton in its right hand beats a four-count while its left hand keeps time, and it blinks; the state dot breathes and sends out a soft ping, and each running agent card turns its ring while its bot works (a background command's terminal prints); in the header a crew of Claude's bots works beside it, and a light runs along the seam under them. One bot for each skill loaded, whatever the level (just one while the mode is OFF; those the header has no room for stay out of sight), each in its trade's hat and at its trade's work: the designer in a beret at an easel, the security guard with a shield, the debugger with a bug under a lens, the AI wizard at a crystal ball; the core, the programmer, is the plain mascot at a screen of code. It conducts until the turn ends or is stopped, and left idle a while it falls asleep with a rising z. When a turn ends the bot cheers (or winces on an error) and the dot pops, shakes or fades in by how it went; a level you pick springs into place; an agent card slides in as it arrives and draws its check once when it finishes; a skill chip pops in as its skill loads; a Context or limit meter crossing 80% pulses three times; the end's colour runs once along the seam. Figures never move: they change at once. All of it is CSS inside each picture, played at the screen's frame rate; a redraw mid-motion carries on from where it is, nothing replays after a reload, and it all stops when the system asks for reduced motion.

### Safety guard

Bash commands that remove Compose volumes (`docker compose down -v` / `--volumes`, with `docker-compose` and Podman too) and `ufw enable` are blocked before they run, also inside `bash -c`, `ssh host …`, a heredoc or a script written and run in the same line. The same words in a commit message, a search or a file being written are only text and pass. It is a seat belt against a slip, not a sandbox: a command put together at run time gets through.

---

## 🧠 The skills — Hanahira Claude UI mode

The mode is **opt-in**: it never switches itself on because of the task, a file, memory or pasted text — only when you ask, and it stays on until you switch it off or start a new chat. While it is on, every reply opens with a green banner, and the plugin puts a short note beside each prompt you type, so the mode holds through long chats and summaries and its skill loads before any other step. A switch-off in your own words always wins over the note.

| Command | What it does |
| :-- | :-- |
| `/Hanahira Claude UI on` | Switch on, standard level. "Turn on Hanahira Claude UI" in any language works too, as does the skill's own slash command (`/hanahira-claude-ui`). |
| `/Hanahira Claude UI ultra` | Switch on at ultra level: answers cut down to the payload, never below what you need to act. |
| `/Hanahira Claude UI lite` | Switch on at lite level: the safety rules stay whole; it builds what you describe without trimming it, and helpers and companions are used sparingly. |
| Band buttons **OFF · Lite · Full · Ultra · Save** | Pick the level with one press (it is sent as the command in your name). **Save** makes the level showing the one every new chat in **this project** starts at (each project keeps its own); save it at OFF to go back to switching on by hand. |
| `/Hanahira Claude UI status` | Show whether it is on, and at which level. |
| `/Hanahira Claude UI off` | Switch off. |
| `/Hanahira Claude UI review` | Switch on and review the current change (or the branch, pull request or files you name): the verdict first, then a numbered table of what goes wrong and when, where, and the smallest fix. Changes nothing until you pick. |
| `/Hanahira Claude UI audit` | The health of the whole repository (or a folder): it reads the places where a mistake costs most in full and says what to fix first. |
| `/Hanahira Claude UI debt` | Lists the limits accepted on purpose (`DEFERRED(…)` comments), measures each against today and says which are overdue. Changes nothing until you pick. |

**What changes while it is on**

- **Effort where it changes the result** — the real goal, the proof, the plain report. No ceremony: a quick question gets the answer, and nothing has to be read or planned before work that does not need it.
- **Asks only when it must** — reads and requested edits just happen, and an instruction that names the action and its target ("restart nginx on web-1") is the yes for exactly that. It asks first only when an irreversible or outward step was its own idea, or when what it found is not what the request assumed; a doubtful match is left alone and named.
- **The whole change, and only it** — it finds everything that relies on what it edits before the first edit, uses what the project already has before writing anything new, and leaves the rest alone. Checks on outside input, access control, data safety and accessibility stay; logic that could go wrong unseen gets a test; a limit accepted on purpose is marked `DEFERRED(<when it is due>): <the limit>`.
- **Done means verified** — no "fixed" or "should work now" without a check run after the last change.
- **Short, not vague** — the answer first, edits as `file:line — what — why`, exact values verbatim.
- **Your language** — every line you read, task lists and recaps included, follows the language you write in.
- **Your model, your effort** — the work runs on the model and effort you picked for the session. Helper agents are the default for anything past a truly small task: a scout maps unfamiliar code first (even a system that looks small), independent pieces run side by side, and a fresh reviewer checks every real change. The companions a task touches load before its first step. A helper runs on low effort with an exact, step-by-step brief: the same result, faster and cheaper.

**Companions** load while the mode is on, whenever a task past the small ones touches their field:

| Companion | Covers |
| :-- | :-- |
| **Data** | MySQL, PostgreSQL, SQLite, SQL Server, MongoDB — queries, schema design, migrations, backups, indexes, bulk updates |
| **Design** | Visual direction, palette, type (Thai typography included), responsive layout from phone to TV, accessibility, design tokens, CSS, render checks |
| **Security** | TLS and certificates, firewall and ports, SSH, auth and sessions, secrets, headers, unstable or slow connections |
| **Frontend** | React, Vue, Svelte, Angular, Next and Nuxt: components, state, routing, data fetching, forms, SSR and hydration, bundlers, component and end-to-end tests |
| **Backend** | Handlers and services, background jobs and queues, concurrency, caching, WebSockets, chat bots, config, a clean shutdown |
| **Debug-Test** | Reproducing bugs, proving root causes, logs and traces, writing tests, flaky tests, proving a fix |
| **Perf** | Measuring before changing, CPU and memory profiling, Core Web Vitals, slow endpoints and queries, caching, load tests |
| **API** | REST and GraphQL design, status codes, pagination, versioning, idempotency, retries, webhooks, third-party APIs and SDKs |
| **DevOps** | CI/CD, Docker and Compose, Kubernetes and Helm, Terraform, deploys and rollbacks, logs, metrics and alerts |
| **Remote** | Commands on servers over SSH, checking the host first, long jobs in tmux, rsync, tunnels and jump hosts, Ansible, Windows hosts |
| **Network** | DNS, addressing and routing, NAT, reverse proxies and load balancers, VPNs, container networking, dig/mtr/ss/tcpdump |
| **Windows** | PowerShell, services and scheduled tasks, IIS, event logs, registry, ACLs, Windows networking, WSL |
| **Automation** | Unattended scripts, cron and systemd timers, Task Scheduler, idempotent jobs, locking, alerts, backups and cleanup |
| **AI** | The Claude API and other model APIs, prompts, tool use and agents, structured output, RAG, evals, caching, cost |
| **MCP** | Building MCP servers (SDKs, stdio and Streamable HTTP, tool design), connecting them to Claude Code and other clients, scopes and `.mcp.json`, auth, a server that shows no tools |
| **Mobile** | React Native and Expo, Flutter, iOS and Android, builds and signing, push, deep links, store releases |
| **Browser** | Claude in Chrome and the built-in browser: reading pages, forms, checking a web app, console and network, approvals, a browser on another machine |
| **Claude Remote** | Remote Control, cloud sessions and teleport, Desktop SSH sessions, Claude Code in tmux, headless `claude -p`, permissions and sandbox |
| **Languages** | TypeScript and JavaScript, Python, Java and Kotlin, C# and .NET, Rust: the project's pinned toolchain, idioms, common pitfalls, packages and lock files, builds and tests |

---

## 📦 Installation

| Option | When | How |
| :-- | :-- | :-- |
| **1. Marketplace** (recommended) | Most people | `/plugin install hanahira-claude-ui --marketplace KBYSHanahira/ClaudeHanahiraUI` in the terminal. Installed at user scope, desktop-app sessions on the same machine load it too. |
| **2. ZIP / `.plugin`** | No terminal at hand | **Settings → Plugins → Upload a plugin**, then choose `hanahira-claude-ui.zip` (or `.plugin`). To make the file, in a clone: `git archive --format=zip -o hanahira-claude-ui.zip HEAD`. |
| **3. A folder** | Trying it out, development | `claude --plugin-dir /path/to/hanahira-claude-ui`, or `export CLAUDE_CODE_PLUGIN_DIRS=/path/to/hanahira-claude-ui` to keep it on. |

> 🔒 For a **private** repository, the machine must be signed in to GitHub with access to it (`gh auth login` or an SSH key).

### 🌐 Over SSH (Claude Code Desktop)

With Desktop over SSH, Claude Code runs on the **remote machine**. Desktop syncs your plugin there **without its `hooks/` folder**, and that same-named empty copy hides a normal install, so the band never shows. The remote therefore gets its own copy under another name, `hanahira-claude-ui-ssh`. **On the remote machine:**

```bash
git clone https://github.com/KBYSHanahira/ClaudeHanahiraUI.git
cd ClaudeHanahiraUI
scripts/install-ssh.sh
```

Then open a **new session** in Desktop.

- **Skills come from this clone** (named `hanahira-claude-ui-ssh:`), so SSH sessions run the version you are developing. The script switches off the account's synced copy (`hanahira-claude-ui@inline`) on this host only, so every skill is listed once; sessions on your local machine keep the account's copy.
- **You can tell which copy is in use** — the band's foot shows `v1.20.0` with `SSH`, and the skill's banner reads `V38 · SSH`.
- **`HANAHIRA_SSH_SKILLS=0 scripts/install-ssh.sh`** goes back to hooks only here, with the skills from your account. The choice is remembered for later runs and updates; `HANAHIRA_SSH_SKILLS=1` takes it back.

On your local machine none of this is needed; Option 1 works as is.

## 🔄 Updating

One line for a marketplace install or an SSH host (there it runs `git pull` in the clone you installed from, then `install-ssh.sh`):

```bash
curl -fsSL https://raw.githubusercontent.com/KBYSHanahira/ClaudeHanahiraUI/main/scripts/update.sh | bash
```

By hand, and for the other two ways:

| Installed with | Update |
| :-- | :-- |
| Marketplace | `/plugin marketplace update hanahira-plugins`, then `/plugin update hanahira-claude-ui@hanahira-plugins` (or `/plugin` → **Marketplaces** → **Update**, then **Installed** → **Update**) |
| ZIP / `.plugin` | Upload the latest file again under **Settings → Plugins → Upload a plugin** |
| A folder | `git pull` in that folder |
| SSH host | `git pull` in the clone, then `scripts/install-ssh.sh` |

Open a **new session** afterwards; open sessions do not pick up changes. If nothing changes, quit and reopen Claude Code once. The installed version is `version` in `.claude-plugin/plugin.json`.

---

## 🎛️ Customise

| To change | Edit |
| :-- | :-- |
| Colours and motion | `HUE`, `INK` and the keyframes in `hooks/chat.ts` |
| The band's pictures (header, figures, meters, level switch, foot) | `hooks/hud.ts` |
| The bots, their hats and tools | `hooks/bots.ts` |
| Agent cards and the price table | `hooks/agents.ts` |
| How many agent cards show, and how long a finished one stays | `THEME` in `hooks/register.tsx` |
| Blocked commands | `hooks/guard.ts` |
| The words that switch the mode | `hooks/mode.ts` |
| Icons | `hooks/icons.ts` |

## 🧪 Requirements

- A Claude Code build that supports interface mods (`modules` in `hooks/hooks.json`).
- A change hot-reloads when a turn ends; in a Desktop session over SSH, type `/reload-plugins`. If it does not load, look for a `reload failed` line in the transcript.

## 🛠️ Development

```bash
bun test                                        # every test but those that need the real engine
claude plugin test /path/to/hanahira-claude-ui   # hooks/*.test.ts(x) in the real engine
claude plugin validate /path/to/hanahira-claude-ui
bun scripts/preview.ts                          # redraw docs/preview.svg and .png, and the icon
```

`scripts/test-preload.ts` stands in for the engine's modules under `bun test`. `scripts/repo.spec.ts` keeps the version in `plugin.json`, `hooks/version.ts`, the preview and both READMEs equal, and pins the texts `install-ssh.sh` rewrites.

<details>
<summary><b>Hot reload on an SSH host (Desktop)</b></summary>

Desktop syncs an empty `hanahira-claude-ui` into every session and it loads before a `--plugin-dir` of the same name, so the repo cannot be loaded as it is. `scripts/dev.ts` keeps a renamed copy, `hanahira-claude-ui-dev`, in `~/.claude/hanahira-dev/` in sync with every save.

1. In `~/.claude/settings.json`, add `"env": { "CLAUDE_CODE_PLUGIN_DIRS": "/root/.claude/hanahira-dev/hanahira-claude-ui-dev", "CLAUDE_CODE_PLUGIN_DIR_WATCH": "1" }` (your home in place of `/root`), and set `"hanahira-claude-ui-ssh@hanahira-ssh": false` under `enabledPlugins`, or two bands are drawn.
2. Run `bun scripts/dev.ts` and leave it running, then start a new session once. To keep it running across reboots, install `scripts/systemd/hanahira-claude-ui-dev.service` (steps in its header).
3. After a save, type `/reload-plugins` in the open session. A Desktop session over SSH does not watch the folder by itself.

To stop, remove the two `env` keys and turn `-ssh` back on.

</details>

```text
.claude-plugin/     plugin.json, marketplace.json, icon.png
hooks/
  hooks.json        module registration
  register.tsx      the hooks: what the engine calls, and the band's layout
  hud.ts            the band's pictures: header, ledger, foot, level switch
  bots.ts           the pixel bots: the header's, its crew, the agents' helpers
  agents.ts         agent cards, price table
  chat.ts           palette, motion, number formats
  icons.ts          the line-icon set
  mode.ts           reads whether the mode is on, and at which level
  guard.ts          the Bash safety guard
  version.ts        version shown on the band
  *.test.ts(x)      tests for `bun test` and `claude plugin test`
  handlers.spec.ts  the hooks run against a stand-in engine
skills/
  hanahira-claude-ui/      the core mode and its references/
  hanahira-claude-ui-*/    the companions, one folder each
scripts/
  install-ssh.sh    install on an SSH host
  update.sh         one-command update
  dev.ts            live renamed copy for hot reload (systemd/ keeps it running)
  preview.ts        draws docs/preview.svg / .png and the plugin's icon
  test-preload.ts   engine stand-ins for bun test
  *.spec.ts         tests of the repository's files and scripts
  bench/            the core skill with and without, side by side (spends tokens)
types/index.d.ts    the shape of the state ($.state)
```

## 📜 License

[Hanahira Claude UI License 1.0](LICENSE) — Copyright © 2026 Hanahira

- ✅ Free to use, in commercial work too. Complete, unmodified copies may be redistributed with credit and the license.
- ✅ You may change your own copy for your own private use.
- ❌ No distributing or publishing modified versions or derived works, no renaming or repackaging, no presenting it as your own.
- ❌ No copying the skill texts, code or artwork into another plugin or product.

---

<div align="center">

Made with 🌸 by **Hanahira**

[日本語](README.md) ｜ [English](README.en.md)

</div>
