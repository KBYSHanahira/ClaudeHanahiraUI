<div align="center">

# 🌸 Hanahira Claude UI

**Turn Claude Code into a dashboard you can read at a glance, and give it a senior colleague's working mode.**

[![Language: 日本語](https://img.shields.io/badge/lang-日本語-e8825f?style=for-the-badge)](README.md)
[![Language: English](https://img.shields.io/badge/lang-English-9b8cf7?style=for-the-badge)](README.en.md)

![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-9b8cf7?style=flat-square)
![Version](https://img.shields.io/badge/version-1.19.0-d97757?style=flat-square)
![Skills](https://img.shields.io/badge/skills-Version_36-e8825f?style=flat-square)
![Interface mod](https://img.shields.io/badge/type-interface_mod-4aa3f0?style=flat-square)

[🇯🇵 日本語](README.md) ｜ **🇬🇧 English (this page)**

<img src="docs/preview.png" alt="Hanahira Claude UI status band: agent cards, the level switch, the context meter, two instrument cards" width="900">

</div>

---

One plugin, two parts:

- **🖥️ The interface** — a status band above the prompt (context, usage limits, cost, tokens, speed, agents) Always on, nothing to configure.
- **🧠 The skills** — *Hanahira Claude UI mode*, an opt-in way of working: Claude sizes each task, asks only when it must, checks before it claims "done", and answers short without dropping facts. Eighteen companions add rules for data, design, frontend, backend, security, debugging, performance, APIs, DevOps, remote machines, networking, Windows, automation, AI, MCP, mobile, the browser and remote Claude.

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
| 📊 | **Header** | The Claude mark (its burst turns while Claude works), the project in a serif with its git branch under it, and at the right the level switch (`Off` `Lite` `Full` `Ultra`; the one in use is a clay pill, ✓ saved once it is the saved default). Under it one state line: the turn's state (`Working` in clay, `Success` in moss, `Error` in brick), the version, the skills' version with the level in use, and which copy of the skills is in use. |
| ▮▮▮ | **Context** | The context used as one big serif figure over a 12-segment meter, what is left and the window size. The meter turns sand at 60% and brick past 85%. |
| ▬ | **Gauge tiles** | 5-hour limit, 7-day limit and model speed (tok/s), each with a 12-segment meter under its figure. The limits say when they reset (`resets 3h 20m`) and appear only when the account reports rate limits. When the account also reports a week counted for one model (`seven_day_fable`), the 7-day cell shows it as a second meter, each row named (`ALL`, `FABLE`). |
| 💰 | **Totals** | Tiles for cost (`≈`, as the engine reports it), tokens, time spent working, model. The gauges (context, limits, speed) and the totals (cost, tokens, time, model) sit in one instrument strip in two halves, joined when the pane holds both; every cell keeps the width its content needs, and on a narrow pane cards and cells wrap onto the next line rather than being cut or shrunk. |
| ✦ | **Skills** | The skills in use at the foot, one chip each. |
| 🤖 | **Agent cards** | Background subagents and commands as a row of two-line cards: its sprite, name and what it is (`Agent` or `Bg app`) on the first line, model, effort and speed on the second; a ring turns on a running card. Tools, tokens and estimated cost ride on its alt text. A finished card shows its check for about three seconds, then leaves. |


The band is drawn from Claude's own look: one clay orange (`#d97757`, a darker `#b5532f` on light) on warm charcoal or paper, moss, sand, brick and sky only where a value means it, soft rounded tiles on a hairline edge, a serif for names and figures and the system sans for the rest (Thai and Japanese faces included). It follows the app's light and dark theme. The version line names which copy of the skills is in use: `Account` (synced from your claude.ai account) or `SSH` (installed on an SSH host by `install-ssh.sh`).

> **Honesty rule:** every word on an agent card is a real value. The model is what the API reported, the effort is what the engine sent; anything unknown is left out or reads `model pending`, never guessed. A per-agent cost is an **estimate** from the price table in `hooks/agents.ts`, marked `≈`.

> **Why the token count looks huge:** Tokens adds up every response's input, output, cache reads and cache writes. In a long session the same context is re-read from the cache on every response, so the total reaches hundreds of millions. A cache read costs far less than ordinary input.

### Motion

Calm, and only to say something happened. While Claude works the pixel bot, as it is, conducts: a baton in its right hand beats a four-count while its left hand keeps time, and it blinks; the state dot breathes and sends out a soft ping, and each running agent card turns its ring while its sprite hops; in the header Claude's bots face you typing on laptops with a </> mark on the lid, bits of code popping up now and then, and a light runs along the seam under them. How many sit down follows the level (one at OFF, two at Lite, four at Full, six at Ultra), and who comes follows the skills loaded: each skill has its own hat, and the core, the programmer, is the plain mascot. It conducts until the turn ends or is stopped, and left idle a while it falls asleep with a rising z. When a turn ends the bot cheers (or winces on an error) and the dot pops, shakes or fades in by how it went; a level you pick springs into place; an agent card slides in as it arrives and draws its check once when it finishes; a skill chip pops in as its skill loads; a Context or limit meter crossing 80% pulses three times; the end's colour runs once along the seam. Figures never move: they change at once. All of it is CSS inside each picture, played at the screen's frame rate; a redraw mid-motion carries on from where it is, nothing replays after a reload, and it all stops when the system asks for reduced motion.

### Safety guard

Bash commands that remove Compose volumes (`docker compose down -v` / `--volumes`, `docker-compose` too) and `ufw enable` are blocked before they run.

---

## 🧠 The skills — Hanahira Claude UI mode

The mode is **opt-in**: it never switches itself on because of the task, a file, memory or pasted text — only when you ask, and it stays on until you switch it off or start a new chat. While it is on, every reply opens with a green banner, and the plugin puts a short note beside each prompt you type, so the mode holds through long chats and summaries and its skill loads before any other step. A switch-off in your own words always wins over the note.

| Command | What it does |
| :-- | :-- |
| `/Hanahira Claude UI on` | Switch on, standard level. "Turn on Hanahira Claude UI" in any language works too, as does the skill's own slash command (`/hanahira-claude-ui`). |
| `/Hanahira Claude UI ultra` | Switch on at ultra level: answers cut down to the payload, never below what you need to act. |
| `/Hanahira Claude UI lite` | Switch on at lite level: the safety rules stay whole; the lean-code list becomes advice, and helpers and companions are used sparingly. |
| Band buttons **OFF · Lite · Full · Ultra · Save** | Pick the level with one press (it is sent as the command in your name). **Save** makes the level showing the one every new chat in **this project** starts at (each project keeps its own); save it at OFF to go back to switching on by hand. |
| `/Hanahira Claude UI status` | Show whether it is on, and at which level. |
| `/Hanahira Claude UI off` | Switch off. |
| `/Hanahira Claude UI review` | Switch on and review the current change (or the branch, pull request or files you name): reads the code around the diff, numbers each finding with what it is, what goes wrong, the fix and the cost of skipping it, and ends with a verdict. Changes nothing until you pick. |
| `/Hanahira Claude UI audit` | The same check across the whole repository (or a folder), ranked: what to fix first. |
| `/Hanahira Claude UI debt` | Lists every `deferred:` comment in the repository (or a folder) and which limits have outlived their reason. Changes nothing until you pick. |

**What changes while it is on**

- **Effort where it changes the result** — the real goal, the proof, the plain report. No ceremony: a quick question gets the answer, and nothing has to be read or planned before work that does not need it.
- **Asks only when it must** — reads and requested edits just happen, and an instruction that names the action and its target ("restart nginx on web-1") is the yes for exactly that. It asks first only when an irreversible or outward step was its own idea, or when what it found is not what the request assumed; a doubtful match is left alone and named.
- **Less code, nothing cut** — before writing, it stops at the first answer that works: not needed at all, already in the codebase, the standard library or platform, an installed dependency, one clear line, and only then the least new code. Validation, error handling, security and accessibility are never cut; risky logic leaves one small test; a limit accepted on purpose is marked `deferred:`.
- **Done means verified** — no "fixed" or "should work now" without a check run after the last change.
- **Short, not vague** — the answer first, edits as `file:line — what — why`, exact values verbatim.
- **Your language** — every line you read, task lists and recaps included, follows the language you write in.
- **Your model, your effort** — the work runs on the model and effort you picked for the session. Helper agents are the default for anything past a truly small task: a scout maps unfamiliar code first (even a system that looks small), independent pieces run side by side, and a fresh reviewer checks every real change. The companions a task touches load before its first step. A helper runs on low effort with an exact, step-by-step brief: the same result, faster and cheaper.

**Companions** load while the mode is on, when most of a task lies in their field:

| Companion | Covers |
| :-- | :-- |
| **Data** | MySQL, PostgreSQL, SQLite, SQL Server, MongoDB — queries, schema design, migrations, backups, indexes, bulk updates |
| **Design** | Visual direction, palette, type (Thai typography included), responsive layout from phone to TV, accessibility, design tokens, CSS, render checks |
| **Security** | TLS and certificates, firewall and ports, SSH, auth and sessions, secrets, headers, unstable or slow connections |
| **Frontend** | React, Vue, Svelte, Angular, Next and Nuxt: components, state, routing, data fetching, forms, SSR and hydration, bundlers, component and end-to-end tests |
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
| **2. ZIP / `.plugin`** | No terminal at hand | **Settings → Plugins → Upload a plugin**, then choose `hanahira-claude-ui.zip` (or `.plugin`). |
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
- **You can tell which copy is in use** — the band shows `V1.19.0` with `SSH` on its version line, and the skill's banner reads `V37 · SSH`.
- **`HANAHIRA_SSH_SKILLS=0 scripts/install-ssh.sh`** goes back to hooks only here, with the skills from your account.

On your local machine none of this is needed; Option 1 works as is.

## 🔄 Updating

One line, whichever way you installed (on an SSH host with a clone, it also runs `git pull` and `install-ssh.sh`):

```bash
curl -fsSL https://raw.githubusercontent.com/KBYSHanahira/ClaudeHanahiraUI/main/scripts/update.sh | bash
```

Or by hand:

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
| Compact band (two rows of one-line gauges, on by default) or full cards | `THEME.compact` in `hooks/register.tsx` |
| Colours, bar length, agent card count and how long a finished one stays | `THEME` and `RING` at the top of `hooks/register.tsx` |
| Blocked commands | `dangerous` in `hooks/register.tsx` |
| Band pictures (SVG, formats, charts) | `hooks/chat.ts` |
| Agent cards and the price table | `hooks/agents.ts` |
| Icons | `hooks/icons.ts` |

## 🧪 Requirements

- A Claude Code build that supports interface mods (`modules` in `hooks/hooks.json`).
- A change hot-reloads when a turn ends; in a Desktop session over SSH, type `/reload-plugins`. If it does not load, look for a `reload failed` line in the transcript.

## 🛠️ Development

```bash
bun test                                        # unit tests (hooks/*.test.ts, scripts/repo.spec.ts)
claude plugin validate /path/to/hanahira-claude-ui
bun scripts/preview.ts                          # redraw docs/preview.svg and .png
```

`scripts/test-preload.ts` stands in for the engine's modules under `bun test`. `scripts/repo.spec.ts` keeps the version in `plugin.json`, `hooks/version.ts` and the preview equal, and pins the texts `install-ssh.sh` rewrites.

<details>
<summary><b>Hot reload on an SSH host (Desktop)</b></summary>

Desktop syncs an empty `hanahira-claude-ui` into every session and it loads before a `--plugin-dir` of the same name, so the repo cannot be loaded as it is. `scripts/dev.ts` keeps a renamed copy, `hanahira-claude-ui-dev`, in `~/.claude/hanahira-dev/` in sync with every save.

1. In `~/.claude/settings.json`, add `"env": { "CLAUDE_CODE_PLUGIN_DIRS": "/root/.claude/hanahira-dev/hanahira-claude-ui-dev", "CLAUDE_CODE_PLUGIN_DIR_WATCH": "1" }` (your home in place of `/root`), and set `"hanahira-claude-ui-ssh@hanahira-ssh": false` under `enabledPlugins`, or two bands are drawn.
2. Run `bun scripts/dev.ts` and leave it running, then start a new session once. To keep it running across reboots, install `scripts/systemd/hanahira-claude-ui-dev.service` (steps in its header).
3. After a save, type `/reload-plugins` in the open session. A Desktop session over SSH does not watch the folder by itself.

To stop, remove the two `env` keys and turn `-ssh` back on.

</details>

```text
.claude-plugin/     plugin.json, marketplace.json
hooks/
  hooks.json        module registration
  register.tsx      the hooks: band, agents, safety guard
  chat.ts           pure display helpers (SVG, formats, charts)
  agents.ts         agent cards, price table
  icons.ts          the line-icon set
  version.ts        version shown on the band
skills/
  hanahira-claude-ui/                 the core mode and its references/
  hanahira-claude-ui-data/            companions: data, design, security,
  hanahira-claude-ui-design/          debug-test, perf, api, devops,
                                      remote, network, windows,
                                      automation, ai, mobile
  hanahira-claude-ui-security/
  hanahira-claude-ui-debug-test/
  hanahira-claude-ui-perf/
  hanahira-claude-ui-api/
  hanahira-claude-ui-devops/
  hanahira-claude-ui-remote/   …-network/  …-windows/
  hanahira-claude-ui-automation/  …-ai/  …-mobile/
  hanahira-claude-ui-browser/  …-claude-remote/  …-frontend/
  hanahira-claude-ui-backend/  …-mcp/  …-lang/
scripts/
  install-ssh.sh    install on an SSH host
  update.sh         one-command update
  dev.ts            live renamed copy for hot reload (systemd/ keeps it running)
  preview.ts        draws docs/preview.svg / .png
  test-preload.ts   engine stand-ins for bun test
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
