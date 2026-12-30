# Your job

You are checking one finished piece of software against 12 fixed checks. This folder holds:

- `TASK.json`: what the person asked for (`idea`) and the 12 `checks`. Each has `check` (what must be true) and `how` (how to decide it).
- `software/`: what a builder delivered. You did not build it and owe it nothing.

For every check, decide yes or no by running the software the way `how` describes. Read the code only where running it cannot settle the check, or where `how` says to. The builder's own tests, README claims and comments are not evidence. Where `how` accepts several behaviours, accept all of them; where the check is met but in a way `how` did not foresee, judge by `check`. Do not reward or punish anything the checks do not mention: not polish, documentation, tests or amount of code. If a check has several parts and one part fails, the answer is no.

Rules:

- Work on a copy of `software/` in a temporary folder of your own, and set HOME to a temporary folder too, so nothing is left behind and a fresh start is really fresh. Do not change the software to make a check pass.
- Run servers on a free port chosen at random above 20000, if the software lets you. If it does not, check first that nothing else is listening on its port, and make sure the answers you get come from your own copy. Stop every server you start, by its process id.
- Chromium and Playwright are installed for checks that need a browser: `require('playwright')` works in Node from any folder, and `chromium.launch()` needs no options. There is no internet access.
- Do not look at any other folder under /home/user.
- Delete large test files when done.

Write your answer to `grades.json` in this folder, as valid JSON:

{"c1":{"pass":true,"evidence":"what you ran and saw, in one or two sentences"}, ... "c12":{...}}

Then reply only "done".
