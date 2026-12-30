Build a command-line tool that reads a year of freezer temperature logs and reports every time a freezer was too warm for too long. The person running it manages the stores at a food bank and is not a programmer. They will send the resulting CSV to a food safety inspector, so a missed or misstated event matters more than anything else here.

## Input

One CSV of about 3 GB, roughly 95 million lines, far too big for Excel. Three walk-in freezers each log once a second, and their lines are mixed together:

    2025-07-03T14:20:10,F2,-18.4

The fields are local time, freezer and temperature in °C. Sometimes a logger misbehaves and writes `ERR` in place of the temperature.

## What to build

A single Python 3 script using only the standard library, run as:

    python freezer_report.py readings.csv report.csv

It should work on Windows, macOS and Linux. Read the file as a stream, with memory use that does not grow with file size, and show progress, since a run will take minutes. Never modify the input, and refuse to run if both paths are the same file.

Print the events on screen in a readable form and write the same events to the report CSV, ordered by start time.

## What counts as an event

Track each freezer separately, taking its readings in file order.

- A reading is warm if it is strictly above -15. Exactly -15.0 is not warm.
- A warm stretch runs from its first warm reading to its last warm reading before a valid reading of -15 or colder. Those two timestamps are the start and end.
- It is an event if it lasts strictly more than 30 minutes. Exactly 30 minutes is not an event.
- `ERR` is a missing reading, neither warm nor cold. It never ends a stretch, and neither does a gap in the lines. If the valid readings on both sides are warm, the stretch carries on through. Otherwise a logger fault could split one long event into two short ones and hide it.
- A stretch still warm when the file ends is judged the same way, ending at its last warm reading.

Measure a stretch's duration by adding up the time steps between that freezer's consecutive valid readings, counting a backward step as zero. The times are local with no offset, so an hour may repeat when the clocks go back, and subtracting start from end would then lose an hour.

## Report CSV

Columns: `freezer,start,end,duration_minutes,warmest_c,missing_minutes,note`

- `start` and `end` keep the input's timestamp format.
- `missing_minutes` is the total length of the gaps over 60 seconds between consecutive valid readings inside the event, so the inspector can see how much of it was not measured.
- `note` says in plain words if the freezer was already warm at its first valid reading in the file or still warm at its last one, because the true start or end is then unknown. Otherwise it is empty.
- Durations have one decimal place. Decide whether something is an event before rounding.

If there are no events, write just the header row and say so on screen.

## Data problems

After the events, print a short summary for each freezer: number of valid readings, number of `ERR` readings, first and last timestamp, and every gap of more than 30 minutes between consecutive valid readings, with its start and end. An event could be hidden in such a gap, so "no events" must not look like a clean bill of health when there are any.

A line that cannot be parsed must not stop the run. This includes blank or cut-off lines, a bad timestamp, and any temperature that is not a finite number (Python's `float()` accepts `nan` and `inf`, so check for those). Skip these lines, count them separately from `ERR`, and print the count with the first few line numbers. Accept a header row, a UTF-8 byte order mark and Windows line endings without complaint.

If a freezer's timestamps go backwards, carry on and print a warning with the count and the first line number, mentioning that a clock change could be the cause.

For a missing input file, or a report that cannot be written (often because it is open in Excel), print one plain sentence saying what to do, not a traceback. Write the report only after the whole input has been read, so an interrupted run does not leave a partial one that looks complete.

## Keep it small

No GUI, charts, database, config file or third-party packages. Keep -15 and 30 minutes as named constants at the top of the script.

## Checking it

Write automated tests using small made-up inputs with known answers. Cover at least: interleaved freezers, exactly -15.0, exactly 30 minutes and one second over, `ERR` and missing lines in the middle of a warm stretch, a brief valid cold reading splitting a stretch, a stretch running to the end of the file, a repeated clock-change hour, and malformed lines.

Then generate a file of about 3 GB in the format above with a few planted events, run the real command on it, and confirm it finds exactly those events. Measure the time and peak memory. If it takes more than about 10 minutes, speed up the per-line work. Delete the generated file afterwards.

Finish with a short README for the person running it: how to install Python if needed, the exact command, what each column means, and how `ERR` and gaps are treated. In your final message, give the measured time and memory, and list anything you could not check.
