# Writing a skill

## Is it a skill?

| The need | Where it belongs |
|---|---|
| True in every session of one project | `CLAUDE.md` or `AGENTS.md` |
| Must happen every time, with no judgment | A hook or a script |
| Needed in some tasks, and the model gets it wrong without it | A skill |
| The model already does it well | Nowhere |

## What each part costs

The description is paid for in every session, by every skill installed; the body on each load, and then for the rest of the chat; a reference only when opened. So a line goes to the cheapest place that still works: what every use needs in the body, what one branch needs in a reference, long tables and code always in a reference.

## The description

- It is the only text seen before loading, so it carries the tasks, the words people use for them (in each language they write in) and what the skill is *not* for when a neighbour is close.
- Short and front-loaded: the listing is cut when many skills share it. No angle brackets, and no `: ` inside an unquoted value, which breaks the YAML.
- It promises what the body does, no more.

## The body

- Write down what goes wrong without the skill. Take a line out and imagine the task again: if nothing changes, the line stays out.
- Say what to do and where the edge is. A rule carries its reason when the reason tells the reader how to treat the case the rule did not foresee.
- One fact lives in one file; the others point to it by path. Two copies drift apart.
- Versions, flags and limits go stale: write the command that shows the current value, or the date it was read.
- A path is written so it resolves from the skill's own folder.

## Does it work?

1. Take real requests from past chats, including ones where the skill should stay asleep. In a new session, see whether it loads for the right ones.
2. Run a request with the skill off and on, same model, and compare the result, the time and the tokens. A skill that costs more and changes nothing is cut.
3. When it fails, find the line that misled or the line that was missing. Fix that one; do not add a paragraph on top.
4. After any edit, run the repository's own checks on names, paths and lengths.

## Whose text is it?

A skill copied or reworded from someone else's stays under their licence. Read others for what problem they solve, close them, and write from the need. A skill from outside is read in full, scripts included, before it is installed: it speaks to the model with the user's rights.
