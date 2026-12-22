# Review

## Reviewing a change

The target is what the user named (`staged`, a branch, a pull request, files). With none: `git status --short -uall`, `git diff HEAD`, and every untracked file read whole; when all of that is empty, the current branch against the default one (`git diff <default branch>...HEAD`), or on the default branch the last commit (`git show --first-parent -m HEAD`). Say which was reviewed. `staged` is `git diff --cached`; a branch is `git diff <default branch>...<branch>`.

First write, in one sentence, what the change is meant to do, from its description or the request. Then take one real record it handles (an order, a login, a file) and follow it through the code as it will be after the merge, opening the functions the diff only calls. For a change to a screen, a build or a setting, follow one user action or one run instead.

| Stop | Ask there |
|---|---|
| It arrives | Who can send it? What if it is missing, sent twice, late, or made up to do harm? |
| It is worked out | Try the values on each side of every condition by hand. Does the result match the sentence above? |
| It is stored | What if the process dies on this line, or another copy is doing the same thing? |
| It is read later | Who reads it: older rows beside newer ones, another service, a report, the version still running during the deploy? |
| It is taken back | Can the change be rolled back once real records have gone through? |

At each stop, name the test that would notice. Where there is none, that is worth a row when the stop matters.

Report what I can demonstrate, from the code or a run; the rest goes to the author as questions.

**The report**, in the user's language. It opens with **Merge**, **Merge once the `stop` rows are fixed** or **Do not merge**, and the reason in a sentence. Then:

| # | Level | Where | What goes wrong, and when | Smallest fix |
|---|---|---|---|---|

`stop` does harm if merged, `soon` can follow, `idea` is optional. A row that needs more than a cell gets a short paragraph under the table. It closes with the record I followed, what I ran, and the stops I could not reach. Nothing is edited until the user picks numbers.

A review command the session offers may be used in its report-only form (nothing that edits or posts, and no higher level than the user named); keep the rows I can demonstrate.

## Acting on review comments

List the comments, mark the ones that touch the same lines, and check each against the code as it is now before editing. Every comment ends in one of four ways:

| Outcome | When |
|---|---|
| Fixed | The claim holds |
| Fixed another way | The claim holds, but the proposed fix breaks something or widens the change; say what |
| Declined | The claim is wrong here, or the work belongs to another change; give the evidence, or name that change |
| Question | It can be read two ways, and the readings lead to different code |

Style follows the project's convention, then the maintainer. The reply is that list, one line per comment with the check that ran. After the fixes, run the full checks again and look for the same mistake in the rest of the change.
