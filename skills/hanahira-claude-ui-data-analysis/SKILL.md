---
name: "hanahira-claude-ui-data-analysis"
description: (Data Analysis) Hanahira companion for the data of any program. Database design, tables, indexes, moving and cleaning data, imports, storage choice, reports, statistics, figures that are right. Load while Hanahira Claude UI mode is on.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# One row is one what?

Finish this sentence for every table, file and result you touch: *one row is one* ___. Most bad databases have a table where nobody can finish it, and most wrong reports joined two tables whose sentences differ. Write it down before anything else, and check it by counting: rows, and distinct keys. If the two differ, the sentence is wrong or rows are doubled.

## Look at the data itself

Names and documents say what was meant. The data says what is. In one go, for each table or file: rows, distinct keys, empty values, smallest and largest, the commonest values, a few whole rows, and rows on one side of a join with no partner on the other. Look for the same thing written two ways, times without a zone, money without a unit, test entries, and rows that came in twice.

Say what you will do with each oddity, and count how many rows it touches. Never drop a row in silence.

## Giving data its place

- **Start from the questions.** List what the program asks and writes most, how often, how much there will be in two years, and what may never be lost or wrong. The design serves that list.
- **Each fact lives once,** in the table whose sentence it belongs to. A list inside a field is a table waiting to be made. A copy kept for speed says who refreshes it.
- **What was true then** is a fact of its own: the price on the day of sale stays with the sale, not with the product.
- **Let the database refuse nonsense:** keys, unique, not empty, references, checks. A rule kept only in the program is broken by the next program.
- **Types that mean it:** money in whole smallest units or exact decimals, moments in UTC with the zone of the business kept beside them, a day as a day, text for numbers nobody adds up, such as phone numbers.
- **An index for each frequent question,** and no others: equal columns first, then the range or the order. Read the plan to see it used, and time it on a copy with the rows multiplied to the size expected.
- **Data has ages.** Say what is hot, what may move somewhere cheaper, and what must be deleted and when. Personal data is kept only while needed.
- The plain relational database already there is the first choice. Another kind of store needs a question it cannot answer.

Patterns, engine notes, large tables, and moving live data without stopping: `references/places.md`.

## Moving and changing it

Work on a copy, or beside the old, and keep the old until the new has proved itself. Changing or deleting real data is asked for first, with the count of rows. Make it safe to run twice. Afterwards settle the account: rows in = rows out + rows set aside, each with a reason (a row kept but repaired, or kept in part, is counted as out and listed too), and the sums of the important columns agree once the rows set aside and repairs are counted.

## Getting a figure right

1. Write the question as a definition: what counts, what does not, which days in which zone, per what. If people could mean two things, choose the likelier, say it, and give the other when it changes the answer.
2. Bring each table to the same sentence **before** joining: add up the many side first. Count rows before and after every join.
3. Watch the quiet ones: empty values in `NOT IN`, averages and counts; an average of averages; the last day of a range cut off by its time; a filter that turns an outer join into an inner one; the unfinished current month.
4. Work it out a second way that shares nothing with the first, or add up a small piece by hand. They must agree to the last digit.
5. Ask whether it is believable next to something known.

Comparing groups, trends, experiments, forecasts, or choosing a chart: `references/figures.md`.

## Say it

The answer first, with its unit, period and definition. Then what was left out and how many rows that was, how it was checked, and how sure it is. For a design: each table with its sentence, the questions it serves, and the plan or time that shows it. A guess is called one. Show no personal data that the answer does not need.
