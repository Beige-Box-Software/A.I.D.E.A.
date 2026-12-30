Build a small command-line tool that reads a month's CSV of care home shifts and prints each person's total hours and night hours, then lists anyone who had less than 11 hours off between two shifts.

The user manages a care home in Leeds with 14 staff and does this by hand today. The night figure feeds pay, because 10pm to 6am is paid at a higher rate. They may not be technical, so running it should take one simple command with the file path, and messages should be in plain English.

## Input

One shift per line: name, date the shift started (DD/MM/YYYY), start time, finish time (24-hour), minutes of unpaid break.

```
Joanne Pike,14/03/2025,21:00,07:30,30
```

- A finish time earlier than the start time means the shift ended the next day.
- Expect a file saved from Excel: tolerate a byte order mark, Windows line endings, blank lines, spaces around values, and an optional header row.
- Treat names that differ only in capitals or spacing as the same person. Do not guess at other near-matches.

## Calculations

- Total hours are the time from start to finish minus the unpaid break.
- Night hours are the part of the shift between 22:00 and 06:00. A shift can touch two night periods (05:00 to 23:00 has 2 night hours), and a shift starting after midnight can still be in one.
- Use real elapsed time in the Europe/London timezone for hours and rest gaps, so shifts across the clock changes come out right. If a time falls in the repeated hour in October, use the first occurrence and print a warning naming the line. A time in the skipped hour in March is an invalid line.
- Rest is the gap from the finish of one shift to the start of the same person's next shift, sorted by time and not by file order. Flag gaps under 11 hours; exactly 11 is fine.
- A shift belongs wholly to the month it started in, even if it ends in the next one.
- Work in whole minutes and round only for display.

The file does not say when breaks were taken, and the user has not said how they treat breaks on night shifts. Take the break from the non-night part of the shift first, and from night hours only if there is not enough non-night time. Keep this rule in one place in the code so it is easy to change, and print a one-line note of it with every report.

## Output

Print to the terminal:

1. The period covered, and a table with one row per person, sorted by name: total hours and night hours, as decimal hours to 2 places. Night hours are included in the total, so label the column to make that clear.
2. The short rest list: person, when the first shift finished, when the next started, and the length of the gap in hours and minutes. Say so if there are none.
3. Any warnings, and a note that rest before the first shift in the file cannot be checked, because the previous month's shifts are not in it.

Wrong pay is worse than no answer. If any line cannot be read or makes no sense (wrong number of fields, impossible date or time, missing name, negative or non-numeric break, start equal to finish, break as long as the shift or longer), list every such line with its line number and the reason, print no totals, and exit with a non-zero status. Do the same, with a clear message, for a missing or empty file.

Still produce the report, with a warning, when one person's shifts overlap or are duplicated, or when the shifts start in more than one calendar month. Count the lines as given, and report overlaps as overlaps, not as short rest.

## Scope

Only the above: no pay calculation, graphical interface, database or configuration file. Never modify the input file. The data is about staff, so keep everything on the user's machine.

If the folder already has a project, follow its conventions. Otherwise use Python 3 with as few dependencies as possible. The user's operating system is unknown, so it must work on Windows as well as Mac and Linux; Python on Windows does not come with timezone data, so allow for that.

## Checks

Write automated tests that include these cases, all with a 30 minute break:

| Start date | Shift | Total | Night |
|---|---|---|---|
| 14/03/2025 | 21:00 to 07:30 | 10.00 | 8.00 |
| 14/03/2025 | 22:00 to 06:00 | 7.50 | 7.50 |
| 14/03/2025 | 04:00 to 12:00 | 7.50 | 2.00 |
| 29/03/2025 (clocks go forward) | 21:00 to 07:30 | 9.00 | 7.00 |
| 25/10/2025 (clocks go back) | 21:00 to 07:30 | 11.00 | 9.00 |

Also test that after a shift finishing at 07:30, a start at 18:00 the same day is flagged (10h 30m) and a start at 18:30 is not; that rows out of date order give the same result; and that a file with two bad lines reports both and prints no totals. Then run the command itself on a small made-up sample file and check the output by eye.

When finished, tell the user in a few plain sentences how to install anything needed and run it on their file. Ask them to confirm the break rule against how they work it out now, and to compare one past month with their hand-worked figures before using it for pay.
