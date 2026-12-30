// node score.mjs results.json
// results.json: {"m1":{"board":[{"c1":true,...,"s2":true}, <second grading, if any>],"plain":[...]},...}
import { readFileSync } from 'node:fs';

const results = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const material = JSON.parse(readFileSync(new URL('./material.json', import.meta.url), 'utf8'));
const types = Object.fromEntries(
  material.ideas.map((i) => [i.id, Object.fromEntries([...i.checks.map((c) => [c.id, c.type]), ['s1', 'restraint'], ['s2', 'restraint']])]),
);
const share = (list) => (100 * list.filter(Boolean).length) / list.length;
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const ids = Object.keys(types);
const sides = ['board', 'plain'];
for (const id of ids) {
  for (const side of sides) {
    const graders = results[id]?.[side];
    if (!graders?.length || graders.some((g) => Object.keys(types[id]).some((c) => typeof g[c] !== 'boolean'))) {
      throw new Error(`${id} ${side}: needs 14 true/false answers`);
    }
  }
}
// The first grading decides; a second one only measures how far graders agree.
const answers = (id, side, type) =>
  Object.keys(types[id])
    .filter((c) => !type || types[id][c] === type)
    .map((c) => results[id][side][0][c]);

const diffs = ids.map((id) => share(answers(id, 'board')) - share(answers(id, 'plain')));
for (const [n, id] of ids.entries()) {
  console.log(id, ...sides.map((s) => `${s} ${share(answers(id, s)).toFixed(1)}`), `difference ${diffs[n].toFixed(1)}`);
}
const observed = mean(diffs);
let up = 0;
let down = 0;
const all = 2 ** diffs.length;
for (let mask = 0; mask < all; mask++) {
  const m = mean(diffs.map((d, n) => ((mask >> n) & 1 ? -d : d)));
  if (m >= observed - 1e-9) up++;
  if (m <= observed + 1e-9) down++;
}
for (const side of sides) {
  const by = ['stated', 'implied', 'asked', 'restraint'].map((t) => `${t} ${share(ids.flatMap((id) => answers(id, side, t))).toFixed(1)}`);
  console.log(side, 'mean', mean(ids.map((id) => share(answers(id, side)))).toFixed(1), ...by);
}
const pairs = ids.flatMap((id) =>
  sides.flatMap((s) => (results[id][s].length > 1 ? Object.keys(types[id]).map((c) => results[id][s][0][c] === results[id][s][1][c]) : [])),
);
if (pairs.length) console.log('graders agree', share(pairs).toFixed(1), `on ${pairs.length} answers given twice`);
console.log('mean difference', observed.toFixed(2), 'p board better', (up / all).toFixed(4), 'p plain better', (down / all).toFixed(4));
console.log(
  observed >= 5 && up / all <= 0.05 ? 'BOARD WINS' : observed <= -5 && down / all <= 0.05 ? 'BOARD LOSES' : 'TOO SMALL TO CALL',
);
