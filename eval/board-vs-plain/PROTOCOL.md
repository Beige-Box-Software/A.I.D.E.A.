# Does the board's prompt beat a plain one? Protocol

Written and committed before any prompt, build or score existed. Nothing here changes after the first prompt is written. Anything that had to be done differently is listed as a deviation in `RESULTS.md`.

## Question

A coding agent builds the same idea twice, once from the prompt A.I.D.E.A.'s board wrote and once from a prompt the same model wrote in one go. Which build does more of what the person needed?

## The two prompts

- **Board.** The published skill at commit 24667fb, standard tier, default options. Every task goes to its own fresh subagent with the wording in `SKILL.md`. The run's follow-up questions are skipped, because nobody is there to answer them and the plain side gets no answers either.
- **Plain.** One fresh subagent gets the idea and this request: "Here is an idea for a piece of software. Write one prompt that a coding agent can build it from." No review, no second draft.

The same model (Claude Opus 5.6, the session's own) does every step on both sides. The skill suggests a faster model for small tasks; using the strong one throughout removes a difference between the sides and, if anything, favours the board. No API key is used.

## Ideas and checks

`material.json` holds 8 ideas with 12 yes-or-no checks each: 5 stated in the idea, 5 implied by it, and 2 on restraint (nothing unasked for, simple to start). A separate agent wrote them. It was told only that they were for a study of how well agents build from rough requests, not that prompts or a board were being compared. None of the ideas is in `eval/ideas/`, which the board was developed against. The person running the study read them and changed nothing.

## Builds

Each prompt goes to one fresh agent in its own empty folder with a random name, with the same instruction on both sides:

> Read PROMPT.md in this folder and build what it describes, in this folder. Nobody is available to answer questions: where something is open, use your judgement and carry on until the software works. Node 22 and Python 3 are installed; there is no internet access. Do not read or write anything outside this folder, except temporary files. Finish with a short note on how to start it.

That is 16 builds: one independent prompt and one build per side per idea.

## Grading

`PROMPT.md` is removed first. Two graders score each build separately. Each sees one build, the idea and the 12 checks, runs the software, and answers yes or no with evidence for each check. Graders are not told that two sides, prompts or a board exist. A build's score is the share of the 24 answers that are yes.

An agent that dies for a reason outside the work (a lost connection, a crash of the harness) is replaced once and the replacement is reported. A poor build is not replaced.

## Pass mark

For each idea, difference = board score minus plain score, in percentage points. Over the 8 ideas:

- **The board wins** if the mean difference is at least +5 points and the exact one-sided sign-flip test on the 8 differences gives p of 0.05 or less.
- **The board loses** if the same holds in the other direction.
- **Too small to call** otherwise. That is not a win. The goal "its prompt beats a plain one" is met only by a win.

If both sides average 95% or more, the report also says that the checks were too easy to separate them.

## Also reported, but not part of the pass mark

Scores by check type, how often the two graders agree, prompt length, agent calls per prompt, and the tokens and time each build took. There is no vote on which prompt reads better: the board's length and format would give it away, and looking thorough is not the question.

## Known limits, fixed in advance

Eight small ideas that can be built offline in one sitting; one model as writer, builder and grader; the board's questions go unanswered. The result says nothing about large codebases, changes to existing software, weaker coding agents or a person who answers the questions.
