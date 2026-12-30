# Does the board's prompt beat a plain one on changes to existing software? Results, 2026-12-30

**No. The board loses.** On 10 changes to existing applications, builds from a plain prompt passed 73.6% of the checks and builds from the board's prompt passed 52.1%. The mean difference is -21.4 points, where the [protocol](PROTOCOL.md) asks for 5, and p is 0.004. The board did not come out ahead on any of the ten. It drew two and lost eight.

| Change | Board | Plain | Difference |
|---|---|---|---|
| m1 Kennels leaving date | 64.3 | 71.4 | -7.1 |
| m2 Museum rota closure | 64.3 | 78.6 | -14.3 |
| m3 Water leak allowance | 14.3 | 78.6 | -64.3 |
| m4 Cancelling framing jobs | 28.6 | 78.6 | -50.0 |
| m5 Food bank bookings | 78.6 | 78.6 | 0 |
| m6 Visitors in rowing boats | 42.9 | 64.3 | -21.4 |
| m7 Country vet rounds | 64.3 | 64.3 | 0 |
| m8 Village hall deposits | 50.0 | 71.4 | -21.4 |
| m9 Honey batch recall | 50.0 | 78.6 | -28.6 |
| m10 Minibus companions | 64.3 | 71.4 | -7.1 |
| **Mean** | **52.1** | **73.6** | **-21.4** |

| Type of check | Board | Plain |
|---|---|---|
| Stated in the request (30) | 86.7 | 96.7 |
| Implied by the existing code (30) | 80.0 | 96.7 |
| Rests on a fact only a question brings out (60) | 30.0 | 63.3 |
| Nothing nobody asked for (20) | 25.0 | 35.0 |

Run `node score.mjs results.json` to get these numbers again.

Two changes, m3 and m4, carry a large share of the difference. Without them it is -12.5 points (p = 0.016), so the verdict does not hang on them.

## Where the board lost

The plain side passed 32 checks that the board side failed. The other way round it was 2. This is how the 32 divide, traced from each failed check back through the prompt and the questions. This sorting was done after scoring, by the person running the study, who knew the sides.

- **The board never found out (15).** Its questions did not bring out a deciding fact that the plain side's questions did. Over all ten changes the board's questions brought out 22 of the 60 deciding facts and the plain side's 37. Both could ask three questions, but the plain writer packed several into each (62 words on average against 28).
- **The board's prompt told the coding agent to hold the feature back (12).** In m3 the prompt said to keep agreement to an allowance switched off until the owner names two approvers, so nobody could complete one. In m4 it split the work in two and said to refuse any job with a deposit or cut moulding until the owner answers a further question, although the owner had already given both rules. In m10 the new feature arrived switched off.
- **Something else (5).** A default the board chose that did not fit, work it put off for later, or an extra confirmation page.

The hold-backs also cost 3 checks that the plain side failed for other reasons. To see how much they matter, count all 15 as passed: the difference becomes -10.7 points and the board still wins none of the ten. That is arithmetic, not a measurement.

Neither side was good at restraint. Both prompts led to confirmations and extra commands nobody asked for.

## What seems to cost the most for the least

This is a hypothesis to test on other ideas, not a fix.

**The review stage: four to six reviewers and the verdict that merges them.** It is about half of the board's 12 agent calls and probably the source of most of the prompt's extra length (not measured). Neither of the 2 checks that only the board side passed can be credited to it: one came from a question asked before the reviewers ran, and on the other the two graders disagreed. What it did add was release caution, such as switches that start off and work held for a later step, and the step that writes the prompt turned that into instructions to the coding agent. For m6 and m10 the switch traces to the Rollout & Data Safety reviewer, for m4 the two steps trace to the verdict, and for m3 the hold-back first appears in the final writing step.

The questions are the other candidate. They are cheap, but they are asked before the reviewers run, so nothing a reviewer notices can become a question to the person. It can only become an assumption or a hold-back.

## What it cost

| | Board | Plain |
|---|---|---|
| Agent calls to write one prompt (mean) | 12.0 | 1 agent, two turns |
| Prompt length, words (mean) | 3,186 | 1,353 |
| Tokens used by the build (mean) | 144,472 | 150,159 |
| Build time, minutes (mean) | 5.2 | 6.2 |

The token counts include the fixed instructions every agent starts with. Builds ran side by side on one machine, so the times are rough.

## How far to trust it

- On the three changes graded twice, the two graders agreed on 83 of 84 answers (98.8%).
- The worst board score, 2 of 14 for m3, was run again by hand. As delivered, nobody can agree to an allowance. With the two names filled in, the bill drops from 507.00 to 183.00 as it should. The plain build of m3 was run by hand too and did what its grades say. The hold-backs in m4, m6 and m10 were confirmed in the code. No grade was changed.
- The differences varied far more between changes than the protocol assumed (standard deviation 21 points against 8 to 14). The verdict holds because no change went the board's way.
- The test rewards good questions more than anything else, as the protocol says. A person who writes everything down in the request would see a smaller gap.
- "Hold this back until the owner confirms" is sometimes right, for example before a release to real customers. Here the owner had asked for a working change, nobody was available during the build, and the software in m3 already had a treasurer and a chair to approve things. The board could not know that last point, because it does not see the code. Neither does the plain writer.
- Sample: ten small applications, one prompt and one build per side. One model played every part, and the answers came from a fact sheet, not a real person.
- Not measured: large codebases, weaker coding agents, the board's other tiers, and whether the review itself helps a person decide.
- That builders and graders stayed inside their own folders was an instruction. It was not checked against a log.

## Deviations from the protocol

- The builders' instruction named each build's own temporary folder and told them to delete only that one, and asked them to reply only "done". During the trial run a builder had cleaned up more than its own files. Both sides got the same text.
- The exact wording given to the plain writer was not saved. The protocol describes what it was asked for, and its questions, answers and prompts are here.
- No agent in the measured builds or gradings died and none was replaced.

## If this is repeated

Use new ideas, not these. Do not adjust the board to pass these ten and measure it on them again.

## Files

`prompts/` holds all 20 prompts, `questions.json` both sides' questions with the answers, `grades.json` every answer with its evidence (first grader, then second), and `results.json` the yes and no answers the score is worked out from. The builds are not in the repository.
