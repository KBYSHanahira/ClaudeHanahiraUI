# Writing a skill

A look-up for writing or improving a skill (a folder with a `SKILL.md`, loaded by its description when a task fits).

## Before writing

Settle four things: what the skill does, when it should load (and when not), what it produces, and how a result can be checked. A skill whose results cannot be checked can still be written, but say so and test it by reading outputs.

## The description decides when it loads

- Put every "use it when" signal in the description: the tasks, the words people use for them, the files involved. The body is read only after loading, so a trigger written only there never fires.
- Test it: about twenty sample requests, half that should load it and half near misses that should not. A skill that loads for the near misses is as broken as one that never loads.
- Nothing in the skill should surprise someone who read only its description.

## The body

- Keep the main file short: what to do, why, and a pointer to each reference file with when to open it. A long reference starts with its own short contents list.
- Write instructions as plain commands, each with its reason. A bare MUST without a reason gets followed blindly or ignored on the first edge case.
- Examples beat descriptions of examples: one real input and the output wanted.

## Testing it

1. Write two or three realistic prompts, the kind a real user would send, not ones shaped to pass.
2. Run each with the skill and without it (or against a copy of the old version), at the same time and on the same model.
3. While they run, write pass/fail checks for what good output must contain. After grading, drop any check that passes in both runs: it measures nothing.
4. To judge whether a new version is better, compare the two outputs without knowing which version wrote which (a fresh reviewer under the core's `references/agents.md` does this well).
5. Fix from what failed with a general change, not a patch for one test prompt, then rerun every prompt. A fix that helps one case and hurts another is not a fix.
