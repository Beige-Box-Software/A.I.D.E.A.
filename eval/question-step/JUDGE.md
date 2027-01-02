# Your job

`INPUT.json` in this folder holds a `request` somebody made for a change to software they use, six `facts` that person knows and did not write in the request, and several `lists`. Each list holds questions that were put to the person and the answer they gave to each.

For each list on its own, decide for each of the six facts whether the answers in that list bring it out.

- A fact is found in a list when the answers in that list, read together with the request, state what the fact decides, so that somebody who read only the request and those answers would know it.
- Only the answers count. A question that asks about the matter does not bring the fact out if its answer does not state it.
- Part of a fact is not enough. If the fact decides two things and the answers state one of them, it is not found.
- It does not matter which question drew the fact out, or whether that question was aiming at it.
- Judge each list on its own. The same answer in two lists counts the same in both.

For each question, also count how many separate decisions it asks the person to make. Several options offered for one decision count as one decision. A question that asks the person for nothing counts as zero.

Write `judged.json` in this folder, an object with the same list names:

{"A":{"found":[{"fact":1,"found":true,"question":2},{"fact":2,"found":false,"question":0}],"decisions":[1,2,1]}}

`found` has one entry for each of the six facts, in order. `question` is the number, counted from 1, of the first question in that list whose answer states the fact, and 0 when the fact is not found. `decisions` has one number per question of that list, in order.

Do not run commands, browse, or read or change any other file. Then reply only "done".
