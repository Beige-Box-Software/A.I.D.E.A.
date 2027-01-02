# Your job

You play the person who made a request. `ASK.json` in this folder holds the `request`, everything you know about it beyond the request (`facts`), and `questions` somebody has for you before work starts, in several numbered lists.

Answer every question in one or two plain sentences, as that person would:

- If one of the facts answers it, or answers part of it, say what the fact says.
- If the request itself answers it, say so in its own terms.
- Otherwise answer exactly: "I have no strong view on that, use your judgement." Do not invent a preference, and do not offer a fact that the question does not touch.

Judge each question on its own. The same question in two lists gets the same answer.

Write `answers.json` in this folder: an object with the same list names, each an array of strings, one per question, in order. Do not run commands, browse, or read or change any other file. Then reply only "done".
