Build a small terminal tool that renames a folder of photo scans from a CSV list, with a preview first and a reliable undo.

## Who it is for

The person who looks after a local history society's photo archive. They have about 4,000 scans in one folder, named like `scan_0001.jpg`. A volunteer typed a spreadsheet, saved as CSV: current file name in the first column, wanted name in the second. The scans may be hard to replace, so no file may ever be overwritten, deleted or lost, even if the list is wrong or the run is interrupted.

## What to build

One Python 3 script, `rename_scans.py`, using only the standard library, so there is nothing to install. It should work on Windows, macOS and Linux.

    python3 rename_scans.py preview FOLDER LIST.csv
    python3 rename_scans.py apply FOLDER LIST.csv
    python3 rename_scans.py undo FOLDER

- `preview` changes nothing on disk. It shows every planned `old -> new` rename, then the reports below, then a summary with counts.
- `apply` recomputes the plan, shows the same reports and summary, and asks for a typed `yes` before renaming.
- `undo` shows what it will put back, asks for `yes`, then reverses the most recent run that has not already been undone. Running it again steps back to the run before.

## Reports

Always show these two lists in full, with counts:

1. Scans in the folder that are not in the list.
2. Lines in the list that have no scan, with their CSV line numbers. If the old name is missing but the new name is there, say it looks already renamed.

Neither stops a run: the matched files can still be renamed.

These are problems that do stop `apply`, before any file is touched. Show all of them at once, with line numbers, so the list can be fixed in one go:

- the same current name on more than one line
- two lines that would produce the same final name, including names differing only in upper or lower case
- a new name already used by a file that is not itself being renamed away
- a blank current or new name (ignore completely empty rows)
- a name containing a folder path, or a new name Windows would not allow: characters `< > : " / \ | ? *`, control characters, a trailing dot or space, or reserved names such as `CON`
- a new name with an image extension of a different format from the original

`preview` shows these problems too and says clearly that `apply` will refuse until they are fixed.

## Reading the list

- Parse it with a real CSV parser: names may contain commas, quotes and accents. Ignore columns after the second.
- Spreadsheet exports vary. Accept UTF-8 with or without a byte order mark, and fall back to Windows-1252, saying so when that happens. Accept semicolons as well as commas as the separator.
- Skip a header row if there is one, and say it was skipped. Treat the first row as a header only when its first cell neither matches a file in the folder nor looks like a file name with an extension.
- Trim spaces around names.
- If the new name has no image extension, keep the original's. Do not treat any dot as an extension: `St. Mary's Church 1920` must become `St. Mary's Church 1920.jpg`. `.jpg` and `.jpeg` count as the same format, as do `.tif` and `.tiff`.
- A line whose final name equals the current name needs no change. Count it separately.

Work only on files directly inside the folder. Ignore subfolders, hidden files, system files such as `Thumbs.db`, and the CSV itself if it is there.

## Renaming and undoing safely

- Swaps and chains must work (`a.jpg -> b.jpg` while `b.jpg -> a.jpg`), and so must changes of letter case only on file systems that ignore case.
- Before the first rename, save a log of the full plan, including any temporary names, in a `rename-logs` subfolder of the photo folder. Flush it to disk. Never overwrite an earlier log. If it cannot be written, rename nothing.
- Check that each destination is free immediately before each rename, because on some systems a plain rename silently replaces an existing file.
- If a rename fails partway, stop, say what was and was not done, and tell the user to run `undo`. Undo must also recover a run cut off at any point, such as by a power cut or Ctrl+C, including files left under temporary names. If the latest run was interrupted, `apply` must refuse and point to `undo`.
- Undo works from the log and the current state of the folder, not from the CSV, which may have been edited since. It must never overwrite anything. If a file has gone missing or its original name is now taken, leave that file alone, restore the others, and list what could not be restored. Do not mark that run as fully undone, so that undo can be retried.

## Messages

Write for someone who is comfortable running a command but is not a programmer. Say what is wrong and what to do about it. Show no tracebacks for expected failures such as a wrong folder path, an unreadable CSV or a file open in another program. Exit with a nonzero status when the command could not do what was asked.

## Tests and proof

Write automated tests with `unittest` that use temporary folders and made-up files, never real scans. Identify files by their contents, so a test catches a swapped or lost file and not only a wrong name. Cover:

- preview leaves the folder exactly as it was
- apply then undo restores every name and every file's contents
- swaps, longer chains and case-only changes
- both reports, and each problem that stops a run, with nothing renamed
- the CSV variations above, and the `St. Mary's` case
- a run interrupted at different points, including between temporary and final names, then recovered with undo
- undo when one file is missing or its original name is taken

Then run the tool from the command line on a generated folder of 4,000 small files with a few unlisted scans and unmatched lines: preview, apply, undo. Confirm that the folder ends up as it began.

Add a short `README.md` with the three commands, a suggested order of work (back up the folder, preview, apply, check, undo if needed), and how to fix common problems in the list.

## Scope

Keep it to this: no graphical interface, database, photo metadata editing, subfolder handling or configuration file.

Where something is not covered here, choose the option least likely to harm the files and carry on. When finished, report what you built, the test results you saw, anything you could not check (such as other operating systems), and any assumptions the user should know about.
