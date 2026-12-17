# Analysis and research

A look-up for work with numbers, spreadsheets, charts, research across sources, or comparing options. The reader will decide something on the strength of this, so the standard is: every figure can be traced, and the conclusion is no stronger than the evidence.

## Start from the decision

Work out from the request what will be decided with the answer, and how precise it needs to be for that; if only the user can say, take a default, state it in one line, and go on. An estimate good to 20% that arrives today often beats an exact figure next week — but say which one it is.

## Numbers

- **Compute, never estimate by eye.** Run the calculation with a tool, even for a sum. Then check the result a second way: an order-of-magnitude estimate, a total that must reconcile, a known reference point.
- **Look at the data before trusting it.** Row count, date range, units, currency, duplicates, blanks, and whether a blank means zero or unknown. Say what was excluded and why.
- **Keep units and bases attached.** "Up 12%" needs "from what, over what period". Percentage points are not percent. A rate needs its denominator.
- **Show the path.** Inputs, formula, result — enough for the reader to redo it. In a spreadsheet, use formulas rather than pasted values, keep inputs separate from calculations, and label assumptions as assumptions.
- **Precision matches the data.** Three significant figures from two-figure inputs is false confidence.

## Traps that change conclusions

| Trap | Check |
|---|---|
| Average hiding the spread | Look at the median and the distribution; one large value moves a mean |
| Small sample | State n. A difference inside the noise is not a finding |
| Correlation read as cause | Name what else changed at the same time |
| Survivorship | Ask what is missing from the data and why |
| Mixed groups | A trend can reverse when groups are split (and when they are combined) |
| Moving baseline | Compare like with like: same period, same definition, same population |
| Cherry-picked window | Check whether the result holds if the start date moves |

## Research

- **Go to the source.** Prefer the primary document — the standard, the filing, the changelog, the paper — over an article about it. Read the part that matters, not the headline.
- **Date everything.** Prices, versions, laws and availability change; give the date of the source and look current facts up rather than recalling them.
- **Two independent sources** for anything the decision rests on. Two articles quoting one press release are one source.
- **Cite** so the reader can check: name and link, next to the claim.
- **Separate three things** visibly: what the sources say, what I infer from them, and what remains unknown.
- When sources disagree, say so and say which is more credible and why. Do not average them into a claim neither made.

## Explaining code or a system

- **Trace the real path.** Follow the call from the entry point the user named through the code that actually runs (the branch taken, the config read, the version installed), not the path the names suggest.
- **Cite each step** as `file:line` or the command and its output, so the reader can check it.
- **Read, inferred, unknown.** Say which part I read, which I inferred from it, and which nothing here shows. An unknown that one more read would settle is read before answering.
- **Test the explanation** where it is cheap: a one-line run, a log line, a failing input. An explanation that predicts nothing has not been checked.

## Comparing options

1. Fix the criteria *before* scoring, with the user's priorities — what they must have, what they would trade.
2. Compare on the same basis: same workload, same period, total cost rather than sticker price.
3. Present a table: options as columns, criteria as rows, facts in the cells.
4. Give one recommendation, the reason, and the condition under which the other option wins.

## Charts

One chart, one message; the title states the message. Choose by the question: change over time → line; comparing categories → bar; relationship → scatter; parts of a whole → stacked bar (a pie only for two or three parts). Bars start at zero. Label axes with units, label lines directly rather than with a distant legend, and do not rely on colour alone.

## Reporting

Lead with the answer and how sure it is. Then the two or three figures that carry it, the method in a line, and the limits: what the data cannot show, and what would change the conclusion.
