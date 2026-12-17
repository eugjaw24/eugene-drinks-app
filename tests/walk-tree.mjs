// Walks every path through a menu's quiz, prints where each one ends,
// and counts paths per drink. Fails (exit code 1) if the menu is invalid, or if
// the quiz breaks one of the expectations it sets for itself (all optional):
//   quiz.expectQuestions  every path has exactly this many questions
//   quiz.expectPaths      paths per drink, e.g. { "amortentia": 4 }; this is how a
//                         menu gives popular drinks more weight
//   quiz.expectEqual      true: every drink gets the same number of paths
//
// Usage, from the repo root:
//   node tests/walk-tree.mjs                 (checks menus/potions)
//   node tests/walk-tree.mjs menus/other     (checks another menu folder)

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { validateMenu, validateSecret, validateGlasses, walkPaths } from '../src/tree.js';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const folder = process.argv[2] || 'menus/potions';
const file = resolve(repoRoot, folder, 'menu.json');

let menu;
try {
  menu = JSON.parse(await readFile(file, 'utf8'));
} catch (err) {
  fail(`Could not read ${file}: ${err.message}`);
}

const { errors } = validateMenu(menu);
if (errors.length) fail(`menu.json has problems:\n  - ${errors.join('\n  - ')}`);

const glassCheck = validateGlasses(menu);
if (glassCheck.errors.length) fail(`Glass problems:\n  - ${glassCheck.errors.join('\n  - ')}`);

const secretCheck = validateSecret(menu);
if (secretCheck.errors.length) fail(`settings.secret has problems:\n  - ${secretCheck.errors.join('\n  - ')}`);
const secret = menu.settings.secret;
console.log(secret ? `Secret: ${secret.enabled ? 'on' : 'off'} (drink: ${secret.drink})\n` : 'Secret: not set up\n');

if (menu.settings.mode !== 'quiz') {
  console.log('Static menu: there is no quiz to walk. Menu is valid.');
  process.exit(0);
}

const names = new Map(menu.drinks.map((d) => [d.id, d.name]));
const paths = walkPaths(menu.quiz);

console.log(`Every path through ${folder}:\n`);
paths.forEach((path, i) => {
  const route = path.answers.map((a) => a.label).join(' > ');
  console.log(`${String(i + 1).padStart(3)}. ${route}  =>  ${names.get(path.drink)}`);
});

// Start every quiz drink at 0 so a drink no path reaches shows up as a 0. Secret
// drinks and drinks in their own menu section are not quiz drinks.
const counts = new Map(menu.drinks.filter((d) => !d.secret && !d.section).map((d) => [d.id, 0]));
for (const path of paths) counts.set(path.drink, counts.get(path.drink) + 1);

console.log(`\n${paths.length} paths in total:`);
for (const [id, n] of counts) console.log(`  ${names.get(id).padEnd(28)} ${n}`);

const { expectQuestions, expectPaths, expectEqual } = menu.quiz;
const problems = [];

if (expectQuestions !== undefined) {
  const wrong = paths.filter((p) => p.answers.length !== expectQuestions);
  if (wrong.length) problems.push(`${wrong.length} path(s) do not have exactly ${expectQuestions} questions.`);
}
if (expectPaths !== undefined) {
  for (const id of Object.keys(expectPaths)) {
    if (!counts.has(id)) problems.push(`quiz.expectPaths names "${id}", which is not a menu drink.`);
  }
  for (const [id, n] of counts) {
    if (n !== expectPaths[id]) problems.push(`${names.get(id)} gets ${n} paths; quiz.expectPaths says ${expectPaths[id] ?? 'nothing'}.`);
  }
}
if (expectEqual) {
  const values = [...counts.values()];
  if (values.includes(0) || new Set(values).size !== 1) {
    problems.push('quiz.expectEqual is true, but the drinks do not get the same number of paths.');
  }
}

if (problems.length) fail(`The quiz does not match its expectations:\n  - ${problems.join('\n  - ')}`);
console.log('\nPASS: the menu is valid and the quiz meets every expectation it sets.');

function fail(message) {
  console.error(`\nFAIL: ${message}`);
  process.exit(1);
}
