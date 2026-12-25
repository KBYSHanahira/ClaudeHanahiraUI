<div align="center">

<img src="docs/banner.png" alt="Hanahira Claude UI" width="100%">

<h3>See your whole session at a glance, and have Claude do more with less.</h3>

![Version](https://img.shields.io/badge/version-2.1.5-d97757?style=for-the-badge)
![Skills](https://img.shields.io/badge/skills-Version_39-b23a63?style=for-the-badge)
![Themes](https://img.shields.io/badge/themes-40-6d4ab5?style=for-the-badge)
![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-262624?style=for-the-badge)

**English** &nbsp;·&nbsp; [日本語](README.md)

[Quick start](#quick-start) &nbsp;·&nbsp; [The band](#the-band) &nbsp;·&nbsp; [Themes](#themes) &nbsp;·&nbsp; [Skills](#skills) &nbsp;·&nbsp; [Settings](#settings) &nbsp;·&nbsp; [Install](#install) &nbsp;·&nbsp; [Update](#update)

</div>

<br>

<img src="docs/preview.png" alt="The band above the prompt: agent cards, the octopus, the level switch and a row of figures" width="100%">

## Quick start

In the Claude Code **terminal** (not the desktop app's chat box):

```text
/plugin install hanahira-claude-ui --marketplace KBYSHanahira/ClaudeHanahiraUI
```

1. Answer `y` to add the marketplace, and pick **User scope**.
2. Open a new session. The band is there, with nothing to set up.
3. Press **Full** on the band, or send `/Hanahira Claude UI on`, to switch the skills on.

Desktop over SSH, a ZIP file or a folder: see [Install](#install).

## The band

One quiet strip above the prompt. It follows the app's light and dark look.

| Part | What it shows |
| :-- | :-- |
| **Header** | The project and its git branch, how the turn is going, the level switch, Save and Settings |
| **Context** | How much is used and what is left; sand-coloured from 60%, brick from 85% |
| **Limits** | The 5-hour and 7-day limits, with the time until each resets |
| **Speed** | Tokens a second, now and at its peak |
| **Totals** | Cost, tokens, time spent working, model |
| **Agent cards** | Each background agent or command, with its model, effort and speed |

The octopus works while Claude does, with one more beside it for every skill in use. It cheers when a turn ends well, winces at an error, and falls asleep when nobody is there.

> [!NOTE]
> **Only real values.** What is not known is left out, never guessed. Estimated costs carry a `≈`.

<details>
<summary><b>Why is the token count so large?</b></summary>
<br>

Tokens adds up every response's input, output, cache reads and cache writes. A long session reads the same context from the cache again on every response, so the total can reach hundreds of millions. A cache read costs far less than ordinary input.

</details>

<details>
<summary><b>Commands it stops before they run</b></summary>
<br>

Removing Compose volumes (`docker compose down -v` or `--volumes`, with `docker-compose` and Podman too) and `ufw enable` are blocked, also inside `bash -c`, `ssh host …`, a heredoc, or a script written and run in the same line. The same words in a commit message, a search or a file being written pass. It is a seat belt against a slip, not a sandbox: a command put together at run time gets through.

</details>

## Themes

Forty looks for the whole window, ten in each of four groups (places, Japanese festivals, sky and sea, storybook), each with its own colours, message style and drawn scene, by day and by night. The scene moves slowly, and stirs while Claude writes. Pick one under **Settings → Theme**.

<img src="docs/themes.png" alt="The forty themes, each by day and by night: Cherry blossom, Hydrangea, Wisteria, Marigold, Pine, Ink, Maple, Snow camellia, Lotus pond, Night city, New Year, Setsubun, Hinamatsuri, Children's Day, Tanabata, Summer festival, Fireworks, Obon lanterns, Moon viewing, Christmas night, Northern lights, Galaxy, Ringed planet, Moon base, Coral reef, Deep sea, Lighthouse storm, Desert dusk, Volcano island, Polar ice, Cat house, Little bakery, Candy land, Pixel arcade, Retro sunset, Dragon castle, Witch's study, Old library, Robot workshop, Hot-air balloons" width="100%">

Your theme, effects and levels are kept by your Claude account, so people who share a machine each keep their own (see [whose settings](#whose-settings)). Claude's own look stays until you pick one.

Fine-tune it under **Settings → Effects**:

| Effect | Choices |
| :-- | :-- |
| **Scene behind the chat** | On, or off for the colours alone |
| **Falling petals**, **Rain**, **Flying leaves** … | What falls or flies in your theme: on, or off to keep the picture behind the chat without it. Kept for each theme |
| **Smoothness** | 12, 30, 60 or 120 frames a second, or Unlimited (as many as your screen shows) |
| **Rest when idle** | The scene stands still after 90 seconds, or keeps moving |
| **Answer as Claude writes** | The scene, new words and the spinner respond, or stay calm |
| **Message shapes** | The theme's own, or the app's |

> [!TIP]
> **On a slower computer:** the band costs next to nothing, and a scene is drawn only 12 to 16 times a second and stands still after 90 seconds idle, unless you ask for more. If a theme still feels heavy, turn its scene off under **Settings → Effects**: the colours stay.

## Skills

*Hanahira Claude UI mode* is a way of working that you switch on: the smallest change that does the whole job, checked once, told briefly, in the language you write in. It never switches itself on.

| Level | Send this, or press it on the band | What you get |
| :-- | :-- | :-- |
| **Lite** | `/Hanahira Claude UI lite` | Built as you describe it, explained as usual |
| **Full** | `/Hanahira Claude UI on` | The smallest change that does the whole job, in a reply of eight lines or fewer |
| **Ultra** | `/Hanahira Claude UI ultra` | The same, minus any part that costs more than it gives, in two or three sentences |
| **Off** | `/Hanahira Claude UI off` | Claude as it was |

**Save** makes the level showing the one every new chat in this project starts at. `/Hanahira Claude UI status` tells you which is on.

**Never cut, at any level:** checks on outside input, access rules, accessibility, and errors that would lose someone's work. Deleting, sending and deploying happen only when you name them.

### The crew

Ten companions work for any type of program: web, mobile, desktop, terminal, server, games, scripts. Claude calls the one a task needs, so you never have to name it.

| Companion | | Good at |
| :-- | :-: | :-- |
| **Design** | <img src="docs/crew/design.svg" width="62" alt=""> | Layout, colour, type (Thai and Japanese too), motion, accessibility, restyling |
| **Code** | <img src="docs/crew/code.svg" width="62" alt=""> | Code in a clear order that reads well with few comments, tidying and splitting old code |
| **UX/UI** | <img src="docs/crew/ux-ui.svg" width="62" alt=""> | Flows, screens, forms, input, errors, UI tests |
| **Cyber Security** | <img src="docs/crew/cyber-security.svg" width="62" alt=""> | Security review, logins, permissions, secrets, hardening, leaks and break-ins |
| **Bug Hunter** | <img src="docs/crew/bug-hunter.svg" width="62" alt=""> | Errors, crashes, wrong results, freezes, failing tests, hunting for unknown bugs |
| **Infrastructure** | <img src="docs/crew/infrastructure.svg" width="62" alt=""> | Routing, DNS, VPN, firewalls, proxies, Wi-Fi, cloud and container networks |
| **Performance** | <img src="docs/crew/performance.svg" width="62" alt=""> | Slow starts, screens, queries and builds, memory growth, stutter, profiling |
| **Data Analysis** | <img src="docs/crew/data-analysis.svg" width="62" alt=""> | Database design, indexes, moving and cleaning data, reports, statistics |
| **Release** | <img src="docs/crew/release.svg" width="62" alt=""> | Versions, installers, updates that keep data, deploys, rollback, release notes |
| **Integration** | <img src="docs/crew/integration.svg" width="62" alt=""> | APIs, webhooks, payments, sign-in with others, queues, retries, duplicates |

## Settings

Press **Settings** on the band.

- **Usage:** cost, time and tokens by project, session and day, over 7, 30 or 90 days or all time. It is added up on your machine from the chats Claude Code keeps there, and nothing is sent anywhere.
- **Theme** and **Effects:** the forty looks above, and how they behave.
- **Level:** the one in use, and the one new chats in this project start at.
- <a id="whose-settings"></a>**Whose settings:** Claude Code does not tell plugins who is signed in, so this one reads the account id Desktop gives each session (`CLAUDE_CODE_ACCOUNT_UUID`). Only a scrambled mark made from it is kept, on this machine, and nothing is sent anywhere. A session without it, as in a terminal, shares one set of settings per login. What was shared before 2.1.1 goes to the first account that opens a session.
- **Delete history:** removes one project's chats from this machine, after asking. They cannot be brought back. The project's own files stay.

The first look at your usage reads the whole history, a few seconds for each gigabyte; after that, only what changed. It needs `perl`, which macOS and most Linux systems have.

## Install

You need a Claude Code build that supports interface mods. Validated on 2.1.353 to 2.1.355.

| Way | How |
| :-- | :-- |
| **Marketplace** (recommended) | `/plugin install hanahira-claude-ui --marketplace KBYSHanahira/ClaudeHanahiraUI` in the terminal. At user scope, desktop sessions on the same machine load it too. |
| **ZIP file** | In a clone, `git archive --format=zip -o hanahira-claude-ui.zip HEAD`. Then **Settings → Plugins → Upload a plugin** in the app. |
| **Folder** | `claude --plugin-dir /path/to/hanahira-claude-ui`. To keep it on: `export CLAUDE_CODE_PLUGIN_DIRS=/path/to/hanahira-claude-ui`. |

If the repository is private for you, sign the machine in to GitHub first (`gh auth login` or an SSH key).

<details>
<summary><b>Desktop over SSH</b></summary>
<br>

Claude Code then runs on the **remote machine**, and Desktop copies the plugin there without its `hooks/` folder, so the band never shows. Install a copy on the remote machine itself:

```bash
git clone https://github.com/KBYSHanahira/ClaudeHanahiraUI.git
cd ClaudeHanahiraUI
scripts/install-ssh.sh
```

Then open a **new session** in Desktop.

- The band's foot shows `v2.1.5` with `SSH` when the skills come from this copy, and `Account` when they come from your account.
- Skills come from this clone, under the name `hanahira-claude-ui-ssh:`. The account's copy is switched off on this host only.
- To take the skills from your account instead, run `HANAHIRA_SSH_SKILLS=0 scripts/install-ssh.sh`. The choice is remembered; `HANAHIRA_SSH_SKILLS=1` takes it back.

</details>

## Update

For a marketplace install or an SSH host:

```bash
curl -fsSL https://raw.githubusercontent.com/KBYSHanahira/ClaudeHanahiraUI/main/scripts/update.sh | bash
```

Then open a **new session**. If nothing changes, quit and reopen Claude Code once.

<details>
<summary><b>By hand</b></summary>
<br>

| Installed by | Update |
| :-- | :-- |
| Marketplace | `/plugin marketplace update hanahira-plugins`, then `/plugin update hanahira-claude-ui@hanahira-plugins` |
| ZIP file | Upload the latest file again |
| Folder | `git pull` in that folder |
| SSH host | `git pull` in the clone, then `scripts/install-ssh.sh` |

</details>

### New in 2.1.5

- A new companion, Code: it writes code in an order and with names that make sense in one reading from top to bottom, with few comments, and helps tidy and split old code

### New in 2.1.4

- Twenty more themes: Sky & sea (northern lights, a galaxy, a coral reef and more) and Storybook (a cat house, a dragon's castle, a robot workshop and more). Forty in all, in four groups on the Theme page
- The settings page has a new design: big buttons, framed cards, and small bars that show each project's course
- The band's gauges are drawn as beads, and the level switch has lines between its levels
- The Tanabata theme is light again: it could take more than three processor cores

### New in 2.1.3

- Fixes: switching one part of the plugin off no longer turns the mode off; the guard reads command lines handed to `git`, `env` and `trap`, and those run by Monitor; a background command no longer keeps the clock running; the settings page shows what was just pressed, and keeps session titles in narrower windows
- Festival themes: their main subjects now stand above the band instead of behind it
- Skills: mistakes corrected across eight companions

### New in 2.1.2

- Ten Japanese festival themes, from New Year to Christmas, each with its own moving scene
- The Theme page is in two groups, Places and Festivals

### New in 2.1.1

- People who share a machine or a server login each have their own theme, effects and saved levels. Before, one person's choice changed everyone's

### New in 2.1.0

- Effects: choose how smoothly a theme's scene moves, or switch the scene, what falls and flies in it (petals, rain, leaves …) and other effects off one by one
- Branches and petals sway more smoothly

### New in 2.0.0

> [!IMPORTANT]
> **Coming from 1.x?** The skills were written anew: nineteen companions became nine, and the commands `review`, `audit` and `debt` are gone. Ask in your own words instead ("review this change"). If a prompt or script of yours names an old companion, use one from [the crew](#the-crew). The levels you saved stay.

- The settings page, ten themes, the octopus, and a new look for the band
- Lighter on slow computers
- A burst of held-back text no longer shows an impossible peak speed

## For developers

<details>
<summary><b>Change how it looks and behaves</b></summary>
<br>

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

</details>

<details>
<summary><b>Run the tests and redraw the pictures</b></summary>
<br>

```bash
bun test                                        # every test but those that need the real engine
claude plugin test /path/to/hanahira-claude-ui   # hooks/*.test.ts(x) in the real engine
claude plugin validate /path/to/hanahira-claude-ui
bun scripts/preview.ts                          # redraw the pictures in docs/ and the icon
```

`scripts/test-preload.ts` stands in for the engine's modules under `bun test`. `scripts/repo.spec.ts` keeps the version in `plugin.json`, `hooks/version.ts`, the preview and both READMEs equal, and pins the texts `install-ssh.sh` rewrites.

A change hot-reloads when a turn ends; in a Desktop session over SSH, type `/reload-plugins`. If it does not load, look for a `reload failed` line in the transcript.

</details>

<details>
<summary><b>Hot reload on an SSH host</b></summary>
<br>

Desktop syncs an empty `hanahira-claude-ui` into every session and it loads before a `--plugin-dir` of the same name, so the repo cannot be loaded as it is. `scripts/dev.ts` keeps a renamed copy, `hanahira-claude-ui-dev`, in `~/.claude/hanahira-dev/` in sync with every save.

1. In `~/.claude/settings.json`, add `"env": { "CLAUDE_CODE_PLUGIN_DIRS": "/root/.claude/hanahira-dev/hanahira-claude-ui-dev", "CLAUDE_CODE_PLUGIN_DIR_WATCH": "1" }` (your home in place of `/root`), and set `"hanahira-claude-ui-ssh@hanahira-ssh": false` under `enabledPlugins`, or two bands are drawn.
2. Run `bun scripts/dev.ts` and leave it running, then start a new session once. To keep it running across reboots, install `scripts/systemd/hanahira-claude-ui-dev.service` (steps in its header).
3. After a save, type `/reload-plugins` in the open session. A Desktop session over SSH does not watch the folder by itself.

To stop, remove the two `env` keys and turn `-ssh` back on.

</details>

<details>
<summary><b>What is where</b></summary>
<br>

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
  festivals.ts      the festival scenes
  skies.ts          the scenes of sky and sea
  stories.ts        the storybook scenes
  tones.ts          the paints of those two groups (written by scripts/themes.ts)
  themes.ts         the forty themes' colours (written by scripts/themes.ts)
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
  preview.ts        draws the pictures in docs/ and the plugin's icon
  themes.ts         works out the themes' colours
  test-preload.ts   engine stand-ins for bun test
  *.spec.ts         tests of the repository's files and scripts
  bench/            the core skill with and without, side by side (spends tokens)
types/index.d.ts    the shape of the state ($.state)
```

</details>

## License

[Hanahira Claude UI License 1.0](LICENSE) · Copyright © 2026 Hanahira

| You may | You may not |
| :-- | :-- |
| Use it free of charge, in commercial work too | Publish modified versions or derived works |
| Share complete, unmodified copies, with credit and the license | Rename or repackage it, or present it as your own |
| Change your own copy for your own private use | Copy its skill texts, code or artwork into another plugin or product |

<br>

<div align="center">

<img src="docs/crew/core.svg" width="82" alt="">

Made with 🌸 by **Hanahira**

**English** &nbsp;·&nbsp; [日本語](README.md)

</div>
