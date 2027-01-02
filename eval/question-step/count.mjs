// node count.mjs results.json questions.json     (node count.mjs --self-check runs the checks at the end of this file)
// results.json:   {"q1":{"old":[{"found":[true x6],"question":[n x6],"decisions":[n per question]}, <second judging, if any>],"new":[...],"plain3":[...],"plain8":[...]},...}
// questions.json: {"q1":{"old":{"questions":["..."],"answers":["..."]},"new":{...},"plain3":{...},"plain8":{...}},...}
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ARMS = ['old', 'new', 'plain3', 'plain8'];
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const count = (list) => list.filter(Boolean).length;

/** Exact one-sided sign-flip test: the share of the 2^n sign patterns whose mean is at least the observed one. */
export function signFlipP(diffs) {
  const observed = mean(diffs);
  const all = 2 ** diffs.length;
  let up = 0;
  for (let mask = 0; mask < all; mask++) {
    if (mean(diffs.map((d, n) => ((mask >> n) & 1 ? -d : d))) >= observed - 1e-9) up++;
  }
  return up / all;
}

/** Both marks from the protocol. The first judging decides; a second one only measures agreement. */
export function marks(results) {
  const ids = Object.keys(results);
  for (const id of ids) {
    for (const arm of ARMS) {
      const first = results[id]?.[arm]?.[0];
      if (!first || !Array.isArray(first.found) || first.found.length !== 6 || first.found.some((f) => typeof f !== 'boolean')) {
        throw new Error(`${id} ${arm}: needs six true/false answers`);
      }
    }
  }
  const found = (id, arm) => count(results[id][arm][0].found);
  const gain = ids.map((id) => found(id, 'new') - found(id, 'old'));
  const againstPlain = ids.map((id) => found(id, 'new') - found(id, 'plain8'));
  const p = signFlipP(gain);
  return {
    ids,
    found,
    gain: mean(gain),
    p,
    mark1: mean(gain) >= 0.7 - 1e-9 && p <= 0.05,
    againstPlain: mean(againstPlain),
    mark2: mean(againstPlain) >= -0.5 - 1e-9,
  };
}

function report(results, questions) {
  const m = marks(results);
  for (const id of m.ids) console.log(id, ...ARMS.map((a) => `${a} ${m.found(id, a)}`));
  console.log('facts found per idea, of 6:', ...ARMS.map((a) => `${a} ${mean(m.ids.map((id) => m.found(id, a))).toFixed(2)}`));
  for (const arm of ARMS) {
    const first = m.ids.map((id) => results[id][arm][0]);
    const facts = first.reduce((n, r) => n + count(r.found), 0);
    const decisions = first.reduce((n, r) => n + r.decisions.reduce((a, b) => a + b, 0), 0);
    const lists = m.ids.map((id) => questions[id][arm]);
    const asked = lists.reduce((n, l) => n + l.questions.length, 0);
    const words = lists.reduce((n, l) => n + l.questions.join(' ').split(/\s+/).filter(Boolean).length, 0);
    const noView = lists.reduce((n, l) => n + l.answers.filter((a) => a.trim().startsWith('I have no strong view')).length, 0);
    const byPosition = Array.from({ length: 8 }, (_, i) => first.reduce((n, r) => n + r.question.filter((q, f) => r.found[f] && q === i + 1).length, 0));
    console.log(
      arm,
      `questions per idea ${(asked / m.ids.length).toFixed(1)},`,
      `decisions asked per idea ${(decisions / m.ids.length).toFixed(1)},`,
      `facts per decision asked ${decisions ? (facts / decisions).toFixed(2) : 'n/a'},`,
      `facts per 100 question words ${words ? ((100 * facts) / words).toFixed(1) : 'n/a'},`,
      `answers with no strong view ${asked ? ((100 * noView) / asked).toFixed(0) : 0}%,`,
      `facts by question position ${byPosition.join(' ')}`,
    );
  }
  const twice = m.ids.flatMap((id) => ARMS.flatMap((a) => (results[id][a].length > 1 ? results[id][a][0].found.map((f, n) => f === results[id][a][1].found[n]) : [])));
  if (twice.length) console.log(`judges agree on ${((100 * count(twice)) / twice.length).toFixed(1)}% of ${twice.length} answers given twice`);
  console.log(`new minus old: mean ${m.gain.toFixed(2)} facts, p ${m.p.toFixed(4)}`);
  console.log(m.mark1 ? 'MARK 1: THE NEW STEP BRINGS OUT MORE' : 'MARK 1: NO GAIN SHOWN');
  console.log(`new minus plain8: mean ${m.againstPlain.toFixed(2)} facts`);
  console.log(m.mark2 ? 'MARK 2: THE NEW STEP ASKS ABOUT AS WELL AS A PLAIN WRITER UNDER THE SAME LIMITS' : 'MARK 2: A PLAIN WRITER UNDER THE SAME LIMITS ASKS BETTER QUESTIONS');
}

function selfCheck() {
  const judging = (n) => [{ found: Array.from({ length: 6 }, (_, i) => i < n), question: [1, 1, 1, 1, 1, 1], decisions: [1] }];
  const idea = (o, n, p8) => ({ old: judging(o), new: judging(n), plain3: judging(0), plain8: judging(p8) });
  // Ten ideas that each gain one fact: every sign pattern but one has a lower mean, so p is 1/1024.
  const clear = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`q${i + 1}`, idea(2, 3, 3)]));
  assert.equal(marks(clear).gain, 1);
  assert.equal(marks(clear).p, 1 / 1024);
  assert.equal(marks(clear).mark1, true);
  assert.equal(marks(clear).mark2, true);
  // No gain anywhere: the mean is 0, so mark 1 fails whatever p is. One fact behind the plain writer fails mark 2.
  const none = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`q${i + 1}`, idea(2, 2, 3)]));
  assert.equal(marks(none).mark1, false);
  assert.equal(marks(none).mark2, false);
  // A large mean that rests on one idea is not a gain: p is far above 0.05.
  const lucky = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`q${i + 1}`, i === 0 ? idea(0, 6, 6) : i === 1 ? idea(1, 2, 2) : idea(2, 2, 2)]));
  assert.equal(marks(lucky).gain, 0.7);
  assert.equal(marks(lucky).mark1, false);
  assert.throws(() => marks({ q1: { old: judging(1) } }), /needs six/);
  console.log('ok: count.mjs self-check');
}

if (process.argv[2] === '--self-check') selfCheck();
else report(JSON.parse(readFileSync(process.argv[2], 'utf8')), JSON.parse(readFileSync(process.argv[3], 'utf8')));
