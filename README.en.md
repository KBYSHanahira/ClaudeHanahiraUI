<div align="center">

# 🌸 Hanahira Claude UI

**Turn Claude Code into a dashboard you can read at a glance, and give it a senior colleague's working mode.**

[![Language: 日本語](https://img.shields.io/badge/lang-日本語-e8825f?style=for-the-badge)](README.md)
[![Language: English](https://img.shields.io/badge/lang-English-9b8cf7?style=for-the-badge)](README.en.md)

![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-9b8cf7?style=flat-square)
![Version](https://img.shields.io/badge/version-2.0.0-d97757?style=flat-square)
![Skills](https://img.shields.io/badge/skills-Version_39-e8825f?style=flat-square)
![Interface mod](https://img.shields.io/badge/type-interface_mod-4aa3f0?style=flat-square)

[🇯🇵 日本語](README.md) ｜ **🇬🇧 English (this page)**

<img src="docs/preview.png" alt="Hanahira Claude UI status band: agent cards, the octopus, the level switch, and a row of figures" width="900">

</div>

---

One plugin, two parts:

- **🖥️ The interface** — a status band above the prompt (context, usage limits, cost, tokens, speed, agents), a settings page that shows where your usage went, and ten themes. The band is always on, with nothing to configure.
- **🧠 The skills** — *Hanahira Claude UI mode*, an opt-in way of working: the smallest change that does the whole job, checked once, told briefly. Nine companions cover design, UX/UI, security, bugs, networks, speed, data, releases and outside services, for any type of program. Claude picks the one a task needs.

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
| 🐙 | **Header** | The octopus, the project and its git branch; at the right the turn's state (`Working`, `Success`, `Error`), the level switch (`Off` `Lite` `Full` `Ultra`), Save (`Saved` once it is the default) and Settings. |
| ▮▮▮ | **Context** | The context used, what is left, the window size and a meter. Figure and meter turn sand at 60% and brick from 85%. |
| ▬ | **Limits and speed** | The 5-hour and 7-day limits, each with its reset time, and the model's speed with its peak (tok/s). Limits appear only when the account reports them. A week counted for one model alone shows as a second meter under the 7-day one. |
| 💰 | **Totals** | Cost (as the engine reports it), tokens, time spent working, model. On a narrow pane the columns wrap onto the next line; nothing is cut or shrunk. |
| ✦ | **Foot** | The skills in use at the left; at the right the plugin's version, the skills' version and which copy of the skills runs: `Account` (synced from your claude.ai account) or `SSH` (installed on an SSH host by `scripts/install-ssh.sh`). |
| 🤖 | **Agent cards** | Background agents and commands, each with its name, model, effort and speed. An agent is a small octopus with the tool of its trade; a command is a terminal. A finished card shows its check for about three seconds, then leaves. |

It is set like a page of a printed book: slanted figures in a book face under a double rule, one clay orange for what is live, and the window's own ground behind. It follows the app's light and dark theme.

> **Honesty rule:** every word on an agent card is a real value. The model is what the API reported, the effort is what the engine sent; anything unknown is left out or reads `model pending`, never guessed. A per-agent cost is an **estimate** from the price table in `hooks/agents.ts`, marked `≈`.

> **Why the token count looks huge:** Tokens adds up every response's input, output, cache reads and cache writes. In a long session the same context is re-read from the cache on every response, so the total reaches hundreds of millions. A cache read costs far less than ordinary input.

### Motion

Calm, and only to say something happened. While Claude works the octopus ripples its arms, with one more octopus beside it for each skill loaded, holding that skill's tool. It cheers when a turn ends well, winces on an error, and falls asleep after a while idle. Figures never move: they change at once. All of it stops when the system asks for reduced motion.

### Settings page

Press **Settings** on the band.

- **Usage** — cost, time and tokens by project, session and day, over 7, 30 or 90 days or all time. It is added up from the chats Claude Code keeps on this machine, and nothing leaves the machine. Costs are estimates (`≈`). The first look reads your whole history, which takes a few seconds for each gigabyte, and later ones only what changed. This page needs `perl`, which macOS and most Linux systems have.
- **Delete history** — removes one project's chats from this machine, after asking. They cannot be brought back. The project's own files stay.
- **Level** — the level now, and the one new chats in this project start at.

### Themes

Ten looks under **Settings → Theme**, each with its own colours, message style and a drawn scene behind the conversation: Cherry blossom, Hydrangea, Wisteria, Marigold, Pine, Ink, Maple, Snow camellia, Lotus pond and Night city. The scene moves slowly, and stirs while Claude writes. Each person's choice is kept by their Claude account, so people who share a machine keep their own. Claude's own look is the default.

### On a slower computer

The band costs next to nothing. A theme's moving scene costs more, so it is drawn 12 times a second (16 while Claude writes) and stands still after 90 seconds with nobody at work. If a theme still feels heavy, turn on *reduce motion* in your system's settings: the scene stays, without moving. Or go back to Claude's own look, which has no scene.

### Safety guard

Bash commands that remove Compose volumes (`docker compose down -v` / `--volumes`, with `docker-compose` and Podman too) and `ufw enable` are blocked before they run, also inside `bash -c`, `ssh host …`, a heredoc or a script written and run in the same line. The same words in a commit message, a search or a file being written are only text and pass. It is a seat belt against a slip, not a sandbox: a command put together at run time gets through.

---

## 🧠 The skills — Hanahira Claude UI mode

The mode is **opt-in**: it never switches itself on because of the task, a file, memory or pasted text — only when you ask, and it stays on until you switch it off or start a new chat. While it is on, every reply opens with a green banner, and the plugin puts a short note beside each prompt you type, so the mode holds through long chats and summaries and its skill loads before any other step. A switch-off in your own words always wins over the note.

| Command | What it does |
| :-- | :-- |
| `/Hanahira Claude UI on` | Switch on at **full**: the smallest change that does the whole job, and a reply of eight lines or fewer. "Turn on Hanahira Claude UI" in any language works too, as does the skill's own slash command (`/hanahira-claude-ui`). |
| `/Hanahira Claude UI ultra` | The same, minus any part that costs more than it gives (named in a few words), and a reply of two or three sentences. |
| `/Hanahira Claude UI lite` | Built as you describe it, explained as usual. |
| Band buttons **Off · Lite · Full · Ultra · Save** | Pick the level with one press (it is sent as the command in your name). **Save** makes the level showing the one every new chat in **this project** starts at; save it at Off to go back to switching on by hand. |
| `/Hanahira Claude UI status` | Show whether it is on, and at which level. |
| `/Hanahira Claude UI off` | Switch off. |

**What changes while it is on**

- **Two steps** — look at everything needed in one go, then edit and check in one go.
- **Less code** — change or delete before adding, and use what the language and the project already have.
- **Never cut** — checks on outside input, access rules, accessibility, and errors that would lose someone's work.
- **Asks before what cannot be taken back** — deleting, sending or deploying happens only if you named it.
- **Checked** — one check after the last change, and what was not checked is said.
- **Your language** — replies follow the language you write in.

**Companions** load by themselves while the mode is on, when a task needs one. They work for any type of program: web, mobile, desktop, terminal, server, games, scripts.

| Companion | Covers |
| :-- | :-- |
| **Design** | Layout, colour, type (Thai and Japanese too), motion, states, accessibility, restyling |
| **UX/UI** | Flows, screens, state, forms, input, errors, UI tests |
| **Cyber Security** | Security review, logins, permissions, secrets, outside input, hardening, leaks and break-ins |
| **Bug Hunter** | Errors, crashes, wrong results, freezes, failing tests, hunting for unknown bugs |
| **Infrastructure** | Routing, DNS, VPN, firewalls, proxies, Wi-Fi, cloud and container networks, slow or failed connections |
| **Performance** | Slow starts, screens, queries, jobs and builds, memory growth, stutter, cost, profiling |
| **Data Analysis** | Database design, indexes, moving and cleaning data, imports, reports, statistics |
| **Release** | Versions, packaging, installers, updates that keep data, deploys, rollback, release notes |
| **Integration** | APIs, webhooks, payments, sign-in with others, queues, timed jobs, syncing, retries, duplicates |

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
- **You can tell which copy is in use** — the band's foot shows `v2.0.0` with `SSH`.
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

### What changed in 2.0.0

**If you used these, change them:** the skills were written anew, and the nineteen companions became nine. The commands `review`, `audit` and `debt` are gone; ask in your own words instead ("review this change"), and the right companion loads. If a prompt or a script of yours names an old companion (such as `hanahira-claude-ui-frontend`), use one from the table above. Nothing else is needed: the levels you saved for your projects stay.

- New: the settings page, ten themes, the octopus, and a new look for the band.
- Mended: a burst of held-back text no longer sets an impossible peak speed.

---

## 🎛️ Customise

| To change | Edit |
| :-- | :-- |
| Colours and motion | `HUE`, `INK` and the keyframes in `hooks/chat.ts` |
| The band's pictures (header, figures, meters, level switch, foot) | `hooks/hud.ts` |
| The octopuses and their tools | `hooks/bots.ts` |
| A theme's scene and message style | `hooks/scenes.ts` |
| Agent cards and the price table | `hooks/agents.ts` |
| How many agent cards show, and how long a finished one stays | `THEME` in `hooks/register.tsx` |
| Blocked commands | `hooks/guard.ts` |
| The words that switch the mode | `hooks/mode.ts` |
| Icons | `hooks/icons.ts` |

## 🧪 Requirements

- A Claude Code build that supports interface mods (`modules` in `hooks/hooks.json`). Validated on 2.1.353 to 2.1.355.
- `perl` for the usage figures on the settings page; the rest works without it.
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
  hud.ts            the band's pictures: header, figures, foot, level switch
  bots.ts           the octopuses: the header's, its crew, the agents'
  board.tsx         the settings page
  controls.tsx      the buttons the band and the settings page share
  ledger.ts         the usage figures and charts
  usage.pl          reads the chats kept on this machine, deletes a project's
  themes.ts         the ten themes' colours (written by scripts/themes.ts)
  scenes.ts         the themes' scenes and message styles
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
  themes.ts         works out the themes' colours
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
