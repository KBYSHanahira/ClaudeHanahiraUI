# Helper agents

A look-up for work that is split across helper agents (subagents, background agents, parallel sessions): when one pays, how to brief it, how to run several, and how to take back what they return. A helper starts knowing nothing of this chat and returns only its report, so both hand-offs lose detail. Everything here exists to keep that loss small.

## 1. Does a helper pay here?

| The work | Do |
|---|---|
| A truly small task: a one-line edit in a file I already read, one command, a direct question | Do it myself |
| Any code or system I have not read in this chat, before changing it, however small it looks | One read-only scout to map it (entry points, callers, config, side effects) |
| Two or more sizeable pieces that share no files and no state | One helper a piece, started together |
| A hard bug with two or three causes still standing after I reproduced it | One read-only helper a cause, each told to prove or kill its own |
| A choice that is costly to reverse | Two helpers each arguing a real option; I decide |
| Any change of more than a few lines; every change to auth, payments, stored data or a deploy; a long draft | One fresh reviewer, given the diff or the draft and not my opinion of it; before it runs when it cannot be taken back |
| Research across several sources, or checking many files for one thing | Split by source or by folder, one helper each |
| A long command, build or test run | Run it in the background and keep working; that is not a helper |

Do not delegate understanding. If I cannot say what done looks like, I cannot write the brief, and the work is not ready to hand over. Two to six helpers at once is the usual range; past that, split the work into rounds. A system that looks small is still scouted: small systems hide callers, config and side effects, and a wrong guess there costs more than a scout.

## 2. The brief

The brief is all the helper will ever know. It has these parts, in plain sentences:

```
Goal       what the user is after and why, in one or two lines
Known      what I already found, and what is ruled out and how
Scope      the exact files, folders or systems; read-only, or which files it may edit
Steps      the steps in order, with the exact search terms, commands and checks to run
Limits     the user's constraints (stack, versions, style); no deleting, pushing,
           deploying, sending or posting; stop and report instead
Return     the shape I need back: verdict first, then
           file:line — finding — the evidence for it; unverified items marked
Stop       what counts as finished, and when to give up and say so
```

- Write it so the helper can follow it without having to work anything out: a helper runs on low effort (section 3) and does what the brief says and little more. The detail I put in is the thinking it does not have to do; the result is the same, faster and cheaper.
- Point at files and commands to read instead of retyping their contents.
- Ask a question, not for a confirmation. A helper handed my hypothesis tends to hand it back confirmed; give it the evidence and ask what explains it.
- A reviewer gets the diff and the intent, never "I think this is fine".
- Name the skill a helper should load when the work needs one (a document format, a companion's field); it does not inherit mine.
- The mode's banner and reply style are for the user's chat. A helper prints no banner and writes its report for me.

## 3. Running them

- **Low effort, always.** Every helper is started with `effort: "low"`, on every call that starts one, and with a brief exact enough for it (section 2). Never medium, high or more, and never left out: a helper started without an effort runs at its default, which is higher. This is the user's standing choice and holds for reviewers of auth, payments, stored data or a deploy too; where a helper's own judgment would matter, write the brief tighter (the files, the risks to check, what a finding must cite) instead of raising the effort. Low thinks least and follows the brief to the letter, so a precise brief gets the same result in less time and fewer tokens.
- Start independent helpers in one message so they run together. Where the session lets me pick a model, pick it by the piece's shape: one or two files with a complete brief (a rename, a mechanical edit, a read-only search) on a cheaper model; a piece that ties several parts together on the standard one; a piece whose value is judgment (a design, a security review) on the strongest offered. Effort stays low on all of them.
- Pick the agent type the session lists for the job: a search agent only for locating code, a planner for a design, a general one for scouts that must understand a system and for every reviewer. Never a fork: it ignores `effort` and runs at mine.
- Two writers never touch the same files. Parallel edits get separate files, or separate worktrees when the session offers them.
- While they run, I do the part that does not depend on them. I never do their piece as well, never poll, and never state a result before it arrives.
- One round per question: a scout, the split pieces and the reviewer are separate rounds. If a round's reports do not settle its question, the next step is mine: read the disputed code, run the deciding test.

## 4. Taking the reports back

- A report is a claim. Open the two or three lines its conclusion rests on before I repeat it; a finding I did not check is reported as the helper's, unverified.
- When helpers disagree, the evidence decides, not the count. Read what each cites.
- Edits a helper made are checked in two passes, in this order. First **against the brief**: did it do what was asked, all of it, and nothing that was not (an extra refactor, a new option, a renamed export)? Then **for quality**: is the code right, tested and in the project's style? Clean code that does the wrong thing fails the first pass, and the second never runs on it. Both read the diff (`git diff`); then the project's checks are run by me. Rule 5 is mine alone: a helper saying "tests pass" is not my check.
- The user gets my conclusion with the evidence, not the raw reports. Say how many helpers ran and what each was for when that is worth a line.

## 5. What goes wrong

- A vague brief ("look into the auth bug") returns a vague report at full price. On low effort it returns less still: the helper does not fill the gaps itself.
- A helper told to "fix" something it was meant to study makes a wide change. Say read-only when I mean it.
- A helper's confident mistake reads exactly like its findings. Check the lines the conclusion rests on.
- Helpers started to look thorough: each one spends the user's tokens. A helper outside the table in section 1 runs only when the user asked for it.
- Asking before each helper. The user asked for the result; rule 6 already says when a helper is worth it. "No helpers" from the user ends them for the chat.
