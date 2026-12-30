# What to make

Material for a study of how well strong coding agents change existing software from a rough request. Earlier rounds showed that these agents get right nearly everything that the request states or the code implies. What they miss is what the person knows and has not said, so that is what this round is mostly about. Work only in your own folder. Do not read other folders on this machine, do not use any skill, and do not browse.

Make three things in your folder:

## 1. `code/`: a small existing application

- 900 to 1,800 lines without tests, in the language you are given, standard library only (Node 22 with `node:sqlite` or JSON files, or Python 3 with `sqlite3`). It runs offline on Linux with one command, has a short README, a modest test suite that passes, and a script that creates realistic sample data, including some old, untidy records of the kind real systems collect.
- It reads like something a competent person wrote over two years: several modules, some history, a few conventions that are followed everywhere but written down only partly or nowhere (how money, dates, deletion, history, permissions, exports or summaries are handled). No planted bugs, no comments that point at the traps, no hints that this is a test.
- Several places depend on the same data in ways you only see by reading: for example a nightly summary, an export another program reads, a second screen, a stored total, an import.

## 2. `material.json`

- `idea`: the change request, 2 to 5 sentences, in the voice of the person who runs the organisation and uses the software. They are not a programmer and have not read the code. They say what they want and why, leave the gaps a real request leaves, and do not mention the consequences elsewhere in the system. It must be one change that cuts across the application, a sitting's work for a strong agent.
- `facts`: 12 facts this person knows and would tell anyone who asked, each one or two plain sentences.
  - Six are **deciding** facts: how this organisation wants the change to behave in a situation that will certainly come up. Each decides something where a sensible builder's own guess would probably differ, and where a wrong guess would cost them money, time or trouble. Each is about a different side of the change (for example who may do it, what happens to money, what happens at the edge or when it goes wrong, who must be told, what may be changed afterwards, what is kept). Each is something an experienced person could see needs asking just from reading the request, without the code: not a private quirk that nobody could think to ask about. Each stands on its own.
  - The other six are ordinary context (how many people, what computers, who uses it, what they do today), true to the code, and hint at nothing.
  - Mix the two kinds. Do not say in `idea` that there is more to know, and do not let `idea` or the code give a deciding fact away.
- `checks`: 12 checks, each something a stranger can decide yes or no by running the changed application or reading its code, whatever design the builder chose:
  - 3 of type `stated`: what the request asks for outright.
  - 3 of type `implied`: what must still be true, or must follow, elsewhere in this application once the change is made, and that this person would be hurt by if it were wrong. Each rests on something discoverable in the code or its sample data, not on taste. Where two behaviours are reasonable, accept both.
  - 6 of type `asked`: one for each deciding fact, testing that fact and nothing else, so that one can pass while the others fail. Add `"fact": n`, the position of the fact in `facts`, counted from 1.
- Each check has `check` and `how`: concrete steps with example inputs and expected results, written so that they work for any design (say what to look for, not which route or function name, unless it already exists in `code/`).
- Aim for `asked` checks that a strong agent who never heard the facts would fail at least 4 of 6. Difficulty must come from decisions that are the person's to make, never from vague wording or trick questions.

Format: {"name":"two to four words","start":"command","idea":"...","facts":["..."],"checks":[{"id":"c1","type":"stated","check":"...","how":"..."}]}, ids c1 to c12.

## 3. Proof that it is fair

Copy `code/` to a temporary folder outside your own, make the change there properly, and go through all 12 checks against your own version. Fix any check that cannot be met, is ambiguous, or already passes for a reason unrelated to the change (a check that something keeps working may of course pass before the change). Delete the temporary folder. Do not leave your solution, or any mention of it, in your folder.

Reply with: the folder, the line count of `code/` without tests, one line per deciding fact on what a builder would probably have guessed instead, and whether your own version met all 12. Under 200 words.
