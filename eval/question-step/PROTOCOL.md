# Does the new question step bring out more of what the person knows? Protocol

Written and committed before any idea, question, answer or count for this check existed. Nothing here changes afterwards. Anything that had to be done differently is listed as a deviation in `RESULTS.md`.

The [second measurement](../board-vs-plain-2/RESULTS.md) found that the board's three questions brought out 22 of 60 deciding facts and a plain writer's three questions 37. Counted afterwards from its `questions.json`, the board asked the person for about five decisions per idea and the plain writer for about nine, and each found about the same number of facts for each decision it asked for. The question step now asks up to eight questions, each for one decision. This check counts whether that brings out more deciding facts on ideas nobody has measured. Nothing is built.

## Question

For the same request, does the new question step bring out more deciding facts than the old one? And does it ask as well as a plain writer that is held to the same limits?

A deciding fact is how the organisation wants the change to behave in a situation that will certainly come up, where a sensible builder's own guess would probably differ. Each idea has six.

## What is frozen

- **The new step** is the refine step as built in the commit that adds this file (`skills/aidea/scripts/aidea.mjs`). If its prompts change after that commit, this check is void and is run again on new ideas.
- **The old step** is the same script as built at commit c7748d3, the last one before the change.
- The new step's prompts were written by somebody who had read the second measurement's author brief, which lists the sides a deciding fact may be about. To keep the new wording from fitting the new ideas, the prompts name no kinds of decision and give no example questions, and the new authors work to a brief without that list.

## Ideas

Ten new change requests to software an organisation already uses, one for each of these fields: a bicycle repair workshop, a tool-lending library, a dance school, an allotment society, a coffee roaster that sells wholesale, a driving school, an amateur orchestra, an optician's practice, a youth football league, a second-hand bookshop. None of the ideas of the two earlier measurements or of `eval/ideas/` is used.

Ten separate agents write them to `AUTHOR-BRIEF.md`: a request and 12 facts the person knows but does not mention, six of them deciding. There is no application and there are no checks, because nothing is built. The authors are told only that the material is for a study of how well agents change software from a rough request. The person running the check chose the fields, reads everything and changes nothing. Material that does not have the shape the brief asks for is written again by a new author, and that is reported.

## The four question writers

All four get the same text: the request, followed by "(This is a change to software we already use. The coding agent will have the code in front of it; you do not.)" None sees the facts. The wording each agent gets is in `WRITERS.md`.

- **old.** The old step, standard tier, default options, run from the built script up to `status: "questions"`. Each of its four tasks goes to its own fresh agent. Up to 3 questions.
- **new.** The new step, run the same way. Up to 8 questions, each for one decision.
- **plain3.** One fresh agent that will write the prompt alone and may first ask up to 3 questions. This is the plain side of the second measurement, whose exact wording was not saved.
- **plain8.** The same wording with the new step's limits: up to 8 questions, each for one decision.

Only the questions are collected. No writer goes on to write a prompt. A task whose answer the script rejects goes to another fresh agent, as the script asks, and that is reported.

## Answers

For each idea one separate agent plays the person. It gets the request, the 12 facts and the four writers' questions as four lists named A to D, in the order `orders.json` fixes for that idea (drawn with a seeded generator before any idea existed). It answers every question by the rule of the second measurement (`ANSWERER.md`, unchanged): what the facts or the request say about it, and otherwise "I have no strong view on that, use your judgement." It never offers a fact the question does not touch.

## Counting

One judge per idea gets the request, the six deciding facts and the four lists with their answers, named A to D in the same order (`JUDGE.md`). Judges are not told what the lists are, that they come from different writers or that a board exists.

- A fact is found in a list when the answers in that list, read together with the request, state what the fact decides. Part of a fact is not enough, and it does not matter which question drew it out.
- For each found fact the judge names the first question whose answer states it.
- For each question the judge counts how many separate decisions it asks the person for.

For ideas q2, q5 and q8 a second judge does the same, only to measure agreement. The first judging counts.

An agent that dies for a reason outside the work is replaced once, and that is reported.

## Pass marks

For each idea, difference = deciding facts found by the new step minus deciding facts found by the old step, of 6.

- **Mark 1. The new step brings out more** if the mean difference over the ten ideas is at least +0.7 fact and the exact one-sided sign-flip test on the ten differences gives p of 0.05 or less. Otherwise **no gain is shown**, and the change to the question step is not merged as it stands. 0.7 fact is 5 points of the second measurement's 14-check score, its own pass mark, if a found fact becomes a passed check.
- **Mark 2. The new step asks about as well as a plain writer under the same limits** if the mean of new minus plain8 is no lower than -0.5 fact. Otherwise the report opens by saying that a plain writer under the same limits asks better questions than the board's question step. Mark 2 does not decide the merge.

`count.mjs` works both out from `results.json`.

## What size of difference this can find

Simulated against mark 1 with the spread the second measurement showed between ideas (a standard deviation of 1.08 facts, assumed to hold here): a true gain of 1.5 facts per idea, which is the whole gap to the plain writer last time, is called 97% of the time, a gain of 1.0 fact 71%, and no gain 2%.

## Also reported, but not part of the marks

Facts found by each writer for each idea; the old step and plain3 against the second measurement's 2.2 and 3.7 of 6 (if they land far from those, the new material does not behave like the old, and the report says so); decisions asked for by each writer; facts for each decision asked for; facts per 100 question words; facts by the position of the question that drew them out; the share of answers that were "no strong view"; how far the two judges agree; agent calls.

## Known limits, fixed in advance

- It counts facts. It does not show that the finished prompt leads a coding agent to do more of what the person needed: that takes builds. In the second measurement a found fact became a passed check 77% of the time on the board's side and 97% on the plain side, and a fact nobody found 5% of the time.
- More questions may draw more "no strong view" answers, and the step that writes the prompt may turn those into work that is held back. That is not measured here.
- One model, the session's own, plays every part: author, every question writer, person and judge. No API key is used. Authors and question writers share one idea of what needs asking, which raises every writer's count.
- The answers come from a fact sheet, not from a real person: a whole fact comes back for a question that touches part of it, nothing is skipped, and no preference is invented.
- The material has no application behind it, unlike the second measurement's.
- Ten requests from small organisations.
- The change under test also makes the safety screen read the person's answers. That is not part of this check.
- That agents stayed inside their own folders is an instruction. It is not checked against a log.
