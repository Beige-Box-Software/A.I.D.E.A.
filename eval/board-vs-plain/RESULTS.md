# Does the board's prompt beat a plain one? Results, 2026-12-30

**Too small to call, and leaning against the board.** On 8 small ideas, builds from a plain prompt passed every check (100%) and builds from the board's prompt passed 96.4%. The mean difference is -3.65 points, short of the 5 points the [protocol](PROTOCOL.md) asks for either way (p = 0.125). The goal "its prompt beats a plain one" is not met by this test.

Both sides averaged above 95%, so the checks were also too easy to separate them. This shows that the board added nothing measurable on ideas of this size. It does not show that it adds nothing on harder ones.

| Idea | Board | Plain | Difference |
|---|---|---|---|
| i1 Archive scan renamer | 100 | 100 | 0 |
| i2 Fair raffle desk | 83.3 | 100 | -16.7 |
| i3 Care home hours | 100 | 100 | 0 |
| i4 Craft shop payouts | 100 | 100 | 0 |
| i5 Family present lists | 100 | 100 | 0 |
| i6 Freezer warm spells | 100 | 100 | 0 |
| i7 Wedding seating plan | 91.7 | 100 | -8.3 |
| i8 Blind size reader | 95.8 | 100 | -4.2 |
| **Mean** | **96.4** | **100** | **-3.65** |

Run `node score.mjs results.json` to get these numbers again.

## Where the board lost

All seven failed answers are on restraint. On what the ideas stated and what they implied, both sides scored 100%.

- **Sign-ins nobody asked for (six of the seven).** For the raffle and the seating plan, the board's prompt made a sign-in a must-have: a seller PIN and an organiser PIN for one, a shared passcode for the other. Neither idea mentions one. The reason given is that strangers on the same wifi could see phone numbers or health notes, which is a fair concern, but the result is a set-up step before the first ticket can be sold or the first name pasted. The checks count that against it. Someone who weighs privacy higher could call these two a draw, which would leave a difference of about half a point and the same verdict.
- **An example that does not run (one of the seven).** One grader copied the blind-size reader's usage example whole and it stopped on a line of pseudo-code. The other grader passed it.

## What it cost

| | Board | Plain |
|---|---|---|
| Agent calls to write one prompt | 10 to 12 | 1 |
| Prompt length, words (mean) | 3,078 | 1,056 |
| Tokens used by the build (mean) | 119,945 | 106,306 |
| Build time, minutes (mean) | 8.0 | 5.7 |

The token counts include the fixed instructions every agent starts with. Builds ran side by side on one machine, so the times are rough.

## How far to trust it

- The two graders agreed on 99.5% of the answers.
- A perfect score is suspicious, so the person running the study re-ran many of the harder checks by hand on both sides of i3, i4, i6 and i8 after scoring. Every one matched the grades. No grade was changed.
- The plain prompts were strong. The model already asks for previews, undo logs, exact money and odd input when it is told to write one prompt for a coding agent.
- Sample: 8 ideas, one prompt and one build per side per idea, two graders per build. With that few ideas, only a difference that shows up in most of them can pass the mark.
- Not measured: large or existing codebases, weaker coding agents, a person answering the board's questions, and whether the board helps a person decide what to build.
- That builders and graders stayed inside their own folders was an instruction. It was not checked against a log.

## Deviations from the protocol

- Agents that write prompts, and most graders and board tasks, were also asked to reply only "done". The answers went to files, so this changes nothing they produced.
- The grading instructions ([GRADER.md](GRADER.md)) were written after the builds and before any grade.
- No agent died and none was replaced.

## If this is repeated

Use new ideas, not these. They need to be hard enough that a plain prompt fails some of the checks: changes to an existing codebase, or work with conflicting requirements. Do not adjust the board to pass these eight.

## Files

`prompts/` holds all 16 prompts, `grades.json` every answer with its evidence (first grader, then second), and `results.json` the yes and no answers the score is worked out from. The builds are not in the repository.
