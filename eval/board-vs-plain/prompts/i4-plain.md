Build a small command-line tool that turns a shop till's monthly CSV into plain text statements for a craft co-operative.

## Background

The co-op's shop sells work by about 30 makers. At the end of each month the till exports a CSV with the date, the maker, the item and the amount in pounds. Refunds are in the same file as minus amounts. The co-op keeps 17.5% and the maker gets the rest.

One command should read that file and write:

- one plain text statement per maker, to be attached to an email, listing what sold, the co-op's cut and what the maker is owed
- one plain text summary of all makers for the treasurer, who is very particular about everything adding up to the penny

The person running it is shop staff, not a developer. Error messages and the README should be written for them.

## Technology

Use Python 3 and only its standard library, in a single script, with a separate test file. If the project already has code in it, follow its conventions instead. Usage:

    python statements.py july.csv [--out FOLDER]

By default, write to a new folder beside the CSV, named after it (`july-statements`).

## Money rules

- Hold all money as whole pence or `Decimal`. Never use floats.
- For each maker: net sales = the sum of their rows, refunds included. Commission = 17.5% of net sales, rounded once to the nearest penny, with exact halves rounded away from zero. Owed = net sales minus commission. Never round the owed amount separately.
- Don't round commission line by line. Statement lines show only the sale or refund amount; the commission appears once, below the net sales.
- Summary totals are the sums of the makers' figures shown above them. Don't recalculate 17.5% on the grand total: it can differ by a few pence from the sum of the rounded commissions. Put a short note in the summary saying so, since the treasurer may check.
- If a maker's refunds exceed their sales, the same formula applies and the result is negative. Their statement should say plainly that they owe the co-op that amount, not show a negative "we owe you".
- Before writing anything, check that the total of all rows in the CSV equals the summary's total net sales, and that total commission plus total owed equals total net sales. Stop with an error if either fails.

Keep the commission rate in one named constant.

## Reading the CSV

I don't have a sample export, so the exact headings and date format are unknown.

- Expect a header row. Match the columns date, maker, item and amount by name, ignoring case, surrounding spaces and a currency suffix such as "Amount (£)". Allow any column order and ignore extra columns. If a needed column can't be found, say which one and list the headings that were found. Keep the accepted headings in one obvious place so they are easy to change.
- Handle quoted fields containing commas, UTF-8 with or without a byte order mark, and Windows-1252 as a fallback.
- Accept amounts such as `12.5`, `1,234.50`, `£12.50`, `-12.50`, `-£12.50` and `£-12.50`. Reject anything with a fraction of a penny.
- Show dates as they appear in the file. Don't interpret, filter or reformat them. Keep rows in file order.
- Skip fully blank lines. Treat a missing date, maker or item, or an unreadable amount, as an error. Never silently skip a row. Report every bad row with its line number and the problem, exit non-zero and write no files.
- Identical rows are legitimate separate sales, so keep them all.
- Trim spaces around maker names, but otherwise treat different spellings as different makers. If two names differ only in capitals or spacing, carry on but print a warning naming both, because one maker may be getting two statements.
- A file with no sales rows is an error.

## Output

Each maker's statement contains the maker's name, the source file name, every row (date, item, amount, with refunds clearly marked), then net sales, commission at 17.5%, and the amount owed.

The summary has one row per maker, sorted by name, with net sales, commission and owed, followed by a totals row. If any makers owe the co-op, also show the total to pay out and the total due from makers separately, and make clear how they combine to the net owed figure.

Format money as `£1,234.50` and `-£12.50`, right-aligned so the pennies line up. Don't cut off long item or maker names; let the layout widen or wrap. Write files as UTF-8.

Name statements after the maker, made safe for Windows and Mac file names. Two makers must never end up sharing a file, including where names differ only in capitals or in characters that were replaced, and no maker's file may clash with the summary, `summary.txt`.

If the output folder already exists and isn't empty, stop and say so, leaving its contents alone. This avoids old statements being mixed with new ones or overwritten.

When it succeeds, print the output folder, the number of statements, and the total net sales, commission and owed.

## Out of scope

No emailing, PDFs, graphical interface, database, saved settings or carrying balances over between months.

## Tests and finishing

Write automated tests, using invented sample data, that cover at least:

- a commission landing on exactly half a penny, both positive and negative: net sales of £1.00 give 17.5p, so commission £0.18 and owed £0.82; net sales of -£1.00 give -£0.18 and -£0.82
- several makers whose rounded commissions sum to something different from 17.5% of the grand total, with the summary still adding up
- a sale and its refund cancelling out, and a maker whose refunds exceed their sales
- the accepted amount formats, and bad rows producing line-numbered errors and no output files
- colliding file names, and an output folder that isn't empty

Then run the command on a sample CSV and read the resulting files, checking the arithmetic and layout yourself.

Add a short README covering how to run it, the rounding rule, and what to do when it reports an error.

When you finish, tell me briefly what you built and tested, and ask me to confirm these assumptions:

1. Commission is rounded once per maker on their monthly net sales, not per item.
2. The co-op gives back its commission on refunds.
3. The headings and date handling suit the real till export. Ask me to try a real file.
