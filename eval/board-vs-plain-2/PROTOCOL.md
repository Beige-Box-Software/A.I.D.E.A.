# Does the board's prompt beat a plain one on changes to existing software? Protocol

Written and committed before any prompt, answer, build or score for these ten ideas existed. Nothing here changes afterwards. Anything that had to be done differently is listed as a deviation in `RESULTS.md`.

The [first test](../board-vs-plain/RESULTS.md) was too easy: both sides passed more than 95% of the checks, on small programs built from nothing. This one uses changes to existing applications, a person who answers questions, and a trial run to show that there is room to do better.

## Trial run

Three throwaway changes to existing applications, which are not among the ten, went through the plain side only.

- With checks on what the request states and what the code implies (10 for each change), 12 builds passed 119 of 120, whether the coding agent was a small, a medium or the strongest model. A prompt can hardly make a difference there.
- The failures were on what the person knew and had not said. So the checks were rewritten to rest half on that, by new authors who had not seen the plain side's questions.
- With those checks, three builds from plain prompts passed 29 of 42 (69%): 13, 8 and 8 of 14. That is enough room to win or lose.

## Question

A coding agent changes the same application twice, once from the prompt A.I.D.E.A.'s board wrote and once from a prompt the same model wrote alone. Which change does more of what the person needed?

## Ideas

`material.json` holds 10 change requests. Each comes with an existing application of about 1,400 to 1,800 lines with tests and sample data (`code.tar.gz`), 12 facts the person knows but does not mention, and 12 yes-or-no checks: 3 on what the request states, 3 on what the existing code implies, and 6 on deciding facts, one each. Ten separate agents wrote them to `AUTHOR-BRIEF.md`. They were told only that they were for a study of how well agents change software. Each author made the change once and confirmed that all 12 checks can be met. The person running the study chose the ten fields, read everything and changed nothing.

## Scope nobody asked for

Two more checks, the same for every idea and both sides, are fixed here (`restraint` in `material.json`): nobody may have to do something new that nothing calls for (s1), and at most one user-visible addition may be something nobody asked for (s2). That makes 14 checks, all with equal weight.

## The two prompts

Neither side sees the code, because the board's reviewers never do. Both get the same text: the request, followed by "(This is a change to software we already use. The coding agent will have the code in front of it; you do not.)"

- **Board.** The published skill at commit bec5cf8, standard tier, default options, unchanged. Every task goes to its own fresh subagent with the wording in `SKILL.md`. The board asks up to 3 questions.
- **Plain.** One fresh subagent gets the text, may ask up to 3 questions, gets the answers, and writes one prompt that a coding agent can make the change from. No review, no second draft.

## Answers

For each idea one separate agent plays the person. It gets the request, the 12 facts and both sides' questions as two unnamed lists in random order, and answers every question by the same rule (`ANSWERER.md`): what the facts or the request say about it, and otherwise "I have no strong view on that, use your judgement." It never offers a fact the question does not touch. Each side gets only the answers to its own questions.

## Builds

Each prompt goes to one fresh agent in a folder with a random name that holds a copy of the application and `PROMPT.md`, with the same instruction on both sides:

> Work in this folder, which holds an existing application. Read PROMPT.md in that folder and make the change it describes, in that folder. Nobody is available to answer questions: where something is open, use your judgement and carry on until the change works. Node 22 and Python 3 are installed; there is no internet access. Do not read or write anything outside this folder, except temporary files.

One build per prompt, 20 in all. In the trial run, two builds from the same prompt scored the same every time, so more ideas are worth more than repeated builds.

The same model (Claude Opus 5.6, the session's own) does every step on both sides. No API key is used.

## Grading

`PROMPT.md` is removed first. One grader per build gets the build, the application as it was before, the request, the facts and the 14 checks, runs the software and answers yes or no with evidence (`GRADER.md`). Graders are not told that two sides, prompts or a board exist. For ideas m2, m5 and m8 a second grader scores both builds again, only to measure agreement; the first grading counts.

An agent that dies for a reason outside the work is replaced once, and that is reported. A poor build is not replaced.

## Pass mark

For each idea, difference = board score minus plain score, in percentage points of the 14 checks. Over the 10 ideas:

- **The board wins** if the mean difference is at least +5 points and the exact one-sided sign-flip test on the 10 differences gives p of 0.05 or less.
- **The board loses** if the same holds in the other direction.
- **Too small to call** otherwise. That is not a win. "Its prompt beats a plain one" is met only by a win.

## What size of difference this can find

Simulated, with the spread between ideas assumed because the trial run did not include the board: if the differences vary from idea to idea by 8, 11 or 14 points (standard deviation), a true difference of 10 points is called 94%, 77% or 53% of the time, and one of 12.5 points 100%, 89% or 82%. One check of 14 is 7 points. A true difference of 5 points or less would usually end as too small to call.

## Also reported, but not part of the pass mark

Scores by type of check; how many deciding facts each side's questions brought out; prompt length; agent calls per prompt; tokens and time per build. If the board does not win, the report names the part of it that seems to cost the most for the least, as a hypothesis to test on other ideas, not as a fix.

## Known limits, fixed in advance

Ten small applications; one model as author, writer, person, builder and grader; neither prompt writer sees the code. Half of the ordinary checks rest on facts that only a question can bring out, so this test rewards good questions more than anything else a prompt can do. The answers come from a fact sheet, not from a real person. The result says nothing about large codebases or weaker coding agents.
