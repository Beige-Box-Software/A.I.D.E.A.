# Does the new question step bring out more of what the person knows? Results, 2027-01-02

**A plain writer under the same limits asks better questions than the board's question step.** Allowed eight questions of one decision each, a plain writer brought out 4.9 of 6 deciding facts per idea and the board's new question step 4.2. The mean difference is -0.7 fact, where the [protocol](PROTOCOL.md) allows -0.5, so mark 2 is missed. A plain writer held to three questions also brought out more than the new step: 4.7.

**The new step does bring out more than the old one, by exactly the pass mark.** It found 4.2 deciding facts per idea and the old step 3.5. The mean gain is +0.7 fact, where mark 1 asks for at least +0.7, and p is 0.016. The new step gained on six ideas, drew on four and lost on none. Mark 1 is met with nothing to spare: one fact fewer on any idea and it would have been missed. By the protocol the change to the question step may merge.

| Idea | Old step | New step | Plain, 3 questions | Plain, 8 questions | New minus old | New minus plain 8 |
|---|---|---|---|---|---|---|
| q1 Extra work approval | 2 | 4 | 2 | 3 | +2 | +1 |
| q2 Tool library reservations | 3 | 3 | 5 | 4 | 0 | -1 |
| q3 Make-up class tracking | 4 | 4 | 5 | 5 | 0 | -1 |
| q4 Half plot splitting | 2 | 3 | 5 | 4 | +1 | -1 |
| q5 Cafe standing orders | 3 | 4 | 5 | 6 | +1 | -2 |
| q6 Prepaid lesson blocks | 5 | 6 | 5 | 6 | +1 | 0 |
| q7 Per-concert player sign-up | 3 | 4 | 3 | 4 | +1 | 0 |
| q8 Recall reminders | 4 | 5 | 5 | 5 | +1 | 0 |
| q9 Red card bans | 5 | 5 | 6 | 6 | 0 | -1 |
| q10 Shop credit accounts | 4 | 4 | 6 | 6 | 0 | -2 |
| **Mean** | **3.5** | **4.2** | **4.7** | **4.9** | **+0.7** | **-0.7** |

| Writer | Questions per idea | Decisions asked for per idea | Facts per decision asked for | Facts per 100 question words | Answers "no strong view" | Facts by the position of the question that drew them out |
|---|---|---|---|---|---|---|
| Old step | 3.0 | 5.4 | 0.65 | 3.9 | 7% | 11, 12, 12 |
| New step | 7.8 | 7.8 | 0.54 | 2.2 | 37% | 9, 7, 8, 7, 3, 4, 2, 2 |
| Plain, 3 questions | 3.0 | 8.7 | 0.54 | 2.3 | 10% | 13, 20, 14 |
| Plain, 8 questions | 8.0 | 9.1 | 0.54 | 1.7 | 28% | 8, 6, 9, 6, 8, 7, 3, 2 |

Run `node count.mjs results.json questions.json` to get these numbers again. `material.json` holds the ten ideas with their facts, `questions.json` every question and answer, and `results.json` every judging.

## What the numbers say

- **The new step asks what it was built to ask.** The judges counted one decision in each of its 78 questions. The old step's 30 questions held 54 decisions, and the 30 questions of the plain writer with three held 87.
- **The gain comes from asking more, not from asking better.** For each decision asked for, the old step found 0.65 facts and the new step 0.54, the same as both plain writers.
- **The new step spends questions where the person has no view.** 37% of its answers were "I have no strong view on that", against 7% for the old step and 28% for the plain writer with eight questions. Its first four questions drew out 31 of its 42 facts and its last four drew out 11.
- **It is not the old step with more added.** The old step found 4 facts that the new step missed, and the new step found 11 that the old step missed.
- **The plain writer does not keep to one decision each.** The judges counted two decisions in 11 of its 80 questions, so it asked for 9.1 decisions per idea where the new step asked for 7.8. At 0.54 facts for each decision that is 0.7 fact, the whole difference between them. That is arithmetic, not a measurement.
- **Three packed questions beat eight single ones here.** The plain writer with three questions put 8.7 decisions into them and found 4.7 facts, half a fact more than the new step. The answers came from a fact sheet, which answers every part of a long question. A real person may not, and this check cannot show that.

## Where the new step lost to the plain writer with eight questions

This sorting was done after counting, by the person running the check, who knew which list was whose.

Of the 60 deciding facts, both writers found 41 and neither found 10. The plain writer alone found 8 and the new step alone found 1.

- **Six of the 8 the new step never asked about:** how many reservations a member may hold at once (q2), whether absences and notebook balances from before the start count (q3), what happens to rent already paid when a plot is split part-way through the year (q4), a delivery day that falls on a day the roaster is shut and which day's price applies (q5), and a ban not yet served when the season ends (q9).
- **Two it asked about too broadly (q10).** It asked whether credit can be spent on anything the shop sells, and whether credit can ever be swapped for cash. Neither question named the case that mattered (how much of one sale credit may pay, and what happens to a returned book), and both got "no strong view". The plain writer named both cases inside its questions.

In those same lists the new step asked whether to send a confirmation email, what to call the two halves of a plot, and who may correct a balance. All three got "no strong view".

## How the check went

- **133 agent calls:** 10 authors, 80 tasks of the two board steps, 20 plain writers, 10 answerers and 13 judges. No author's material had to be written again, the script rejected no task's answer, and no agent died. All 20 board runs reached their questions, so no safety screen stopped one.
- **The scripts.** The new step is `skills/aidea/scripts/aidea.mjs` as built in commit 9aebc8a of this change's branch (SHA-256 `99c444357ab1…`), the commit that added the protocol. The old step is the same file at commit c7748d3 (`0d80b188905e…`). No prompt of the refine step has changed since.
- **Each agent made only the calls its job needs:** one read and one write for a board task, an answerer and a judge, and one write for an author and a plain writer. That is counted from the session's tool calls. Which files they touched was not checked against a log.
- **The two judges agreed on all 72 verdicts given twice,** and on every count of decisions. Both are the same model reading the same file, so this shows that the judging is repeatable, not that it is right.

## What was done differently from the protocol

- **Judges knew that a board exists.** The protocol says they are not told. Their brief does not say it, but every agent of this session starts with this repository's rules for coding agents in its context, and those describe the product. The same holds for the authors, the question writers and the answerers. No brief said what the four lists were or that they came from different writers, and the lists were named A to D in the order drawn beforehand. A list of eight short questions still looks different from a list of three long ones.

Nothing else was done differently.

## Does the new material behave like the old?

Not quite. The old step found 3.5 facts per idea here and 2.2 in the second measurement, and the plain writer with three questions 4.7 here and 3.7 there. Every writer found more, so these ideas give their facts up more easily. The likely reasons are that no application stands behind them, and that the authors were told each deciding fact must be one an experienced person could see needs asking. The distance between the old step and the plain writer is about the same: 1.2 facts here and 1.5 there.

## What this does not show

The limits the protocol fixed in advance all hold. Three of them matter for reading these results:

- **It counts facts, not builds.** Nothing here shows that the board's prompt now leads a coding agent to do more of what the person needed.
- **A fact sheet favours packed questions.** It returns a whole fact for a question that touches part of it and never tires of a long question. The new step's one-decision questions may do better with a real person than they did here. That is not measured.
- **"No strong view" has a cost that is not counted.** The new step drew that answer to 29 of its 78 questions. Each is a question a real person has to read, and the step that writes the prompt may turn it into work that is held back.

## What follows

- By the protocol the change to the question step merges: it brings out more than the step it replaces.
- The board's question step is still behind a plain writer, at three questions and at eight. Its questions come out of four tasks: three specialists and one that merges them. One plain writer did better in a single task. Whether the board should get its questions that way is the next thing to decide, and it is not part of this change.
