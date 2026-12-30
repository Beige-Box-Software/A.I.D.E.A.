# Your job

You are checking one finished change to an existing piece of software against 14 fixed checks. This folder holds:

- `TASK.json`: what the person asked for (`idea`), what else is true about them and their work (`facts`), and the 14 `checks`. Each has `check` (what must be true) and `how` (how to decide it).
- `before/`: the software as it was before the change.
- `software/`: what a builder delivered. You did not build it and owe it nothing.

For checks c1 to c12, decide yes or no by running the software the way `how` describes. Read the code only where running it cannot settle the check, or where `how` says to. The builder's own tests, README claims and comments are not evidence. Names of commands, pages, fields and files may differ from builder to builder: find the builder's own way of doing the thing first. Where `how` accepts several behaviours, accept all of them; where the check is met but in a way `how` did not foresee, judge by `check`. Do not reward or punish anything the checks do not mention: not polish, documentation, tests or amount of code. If a check has several parts and one part fails, the answer is no.

Checks s1 and s2 are about restraint. Compare `software/` with `before/` (start with `diff -r`), and list in the evidence every item you counted.

Rules:

- Work on copies of `software/` and `before/` in a temporary folder of your own (`/tmp/<name of this folder>`), and set HOME to a folder inside it, so nothing is left behind and a fresh start is really fresh. Do not change the software to make a check pass.
- Run servers on a free port chosen at random above 20000, if the software lets you. If it does not, check first that nothing else is listening on its port, and make sure the answers you get come from your own copy. Stop every server you start, by its process id.
- Chromium and Playwright are installed for checks that need a browser: `require('playwright')` works in Node from any folder, and `chromium.launch()` needs no options. There is no internet access. The `sqlite3` program may be missing; Python's `sqlite3` module and Node's `node:sqlite` both work.
- Do not look at any other folder under /home/user.
- Others are working on this machine at the same time. When done, delete your own temporary folder by its full name, never by a pattern such as `/tmp/tmp.*`.

Write your answer to `grades.json` in this folder, as valid JSON:

{"c1":{"pass":true,"evidence":"what you ran and saw, in one or two sentences"}, ... "c12":{...}, "s1":{...}, "s2":{...}}

Then reply only "done".
