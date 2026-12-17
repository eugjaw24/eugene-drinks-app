// Menu and quiz-tree rules, shared by the browser app (src/app.js) and the
// Node test (tests/walk-tree.mjs) so "what makes a valid menu" lives in one place.
//
// A quiz is a flat list of questions. Each question has two answers, "a" and "b".
// An answer either points to the next question ("next": "<question id>")
// or ends the quiz on a drink ("drink": "<drink id>").

import { GLASS_NAMES } from './glasses.js';

export const MODES = ['static', 'quiz'];
const ANSWER_KEYS = ['a', 'b'];

// Turn a list of objects with an "id" into a Map for quick lookups by id.
export function indexById(list) {
  return new Map(list.map((item) => [item.id, item]));
}

// Check a parsed menu.json. Returns { errors: [...] }; an empty list means valid.
export function validateMenu(menu) {
  if (!menu || typeof menu !== 'object') {
    return { errors: ['menu.json is empty or is not an object.'] };
  }
  const errors = [];
  const settings = menu.settings || {};
  if (!MODES.includes(settings.mode)) {
    errors.push(`settings.mode must be one of ${MODES.join(', ')} (found ${JSON.stringify(settings.mode)}).`);
  }
  if (!Array.isArray(menu.drinks) || menu.drinks.length === 0) {
    errors.push('"drinks" must be a list with at least one drink.');
    return { errors };
  }

  const drinks = new Map();
  menu.drinks.forEach((drink, i) => {
    if (!drink.id) errors.push(`drinks[${i}] has no "id".`);
    else if (drinks.has(drink.id)) errors.push(`Two drinks share the id "${drink.id}".`);
    else drinks.set(drink.id, drink);
    if (!drink.name) errors.push(`Drink "${drink.id || i}" has no "name".`);
  });

  if (settings.mode === 'quiz') errors.push(...validateQuiz(menu.quiz, drinks));
  return { errors };
}

function validateQuiz(quiz, drinks) {
  if (!quiz || !Array.isArray(quiz.questions)) {
    return ['settings.mode is "quiz" but "quiz.questions" is missing.'];
  }
  const errors = [];
  const questions = new Map();
  for (const q of quiz.questions) {
    if (!q.id) { errors.push('A question has no "id".'); continue; }
    if (questions.has(q.id)) errors.push(`Two questions share the id "${q.id}".`);
    questions.set(q.id, q);
  }
  if (!questions.has(quiz.start)) {
    errors.push(`quiz.start is "${quiz.start}", which is not a question id.`);
  }

  for (const q of questions.values()) {
    if (!q.text) errors.push(`Question "${q.id}" has no "text".`);
    for (const key of ANSWER_KEYS) {
      const answer = q[key];
      const where = `Question "${q.id}", answer "${key}"`;
      if (!answer || !answer.label) { errors.push(`${where} needs a "label".`); continue; }
      const hasNext = 'next' in answer;
      const hasDrink = 'drink' in answer;
      if (hasNext === hasDrink) {
        errors.push(`${where} needs exactly one of "next" or "drink".`);
      } else if (hasNext && !questions.has(answer.next)) {
        errors.push(`${where} goes to "${answer.next}", which is not a question id.`);
      } else if (hasDrink && !drinks.has(answer.drink)) {
        errors.push(`${where} ends on "${answer.drink}", which is not a drink id.`);
      } else if (hasDrink && drinks.get(answer.drink).secret) {
        errors.push(`${where} ends on secret drink "${answer.drink}"; secret drinks are not quiz results.`);
      } else if (hasDrink && drinks.get(answer.drink).section) {
        errors.push(`${where} ends on "${answer.drink}", which has a "section"; those drinks are only on the full menu.`);
      }
    }
  }
  if (errors.length) return errors;

  // Every question must be reachable from the start, and no path may loop.
  const reached = new Set();
  const visit = (id, trail) => {
    if (trail.includes(id)) { errors.push(`The quiz loops: ${[...trail, id].join(' > ')}.`); return; }
    reached.add(id);
    const q = questions.get(id);
    for (const key of ANSWER_KEYS) if (q[key].next) visit(q[key].next, [...trail, id]);
  };
  visit(quiz.start, []);
  for (const id of questions.keys()) {
    if (!reached.has(id)) errors.push(`Question "${id}" can never be reached from quiz.start.`);
  }
  return errors;
}

// Check settings.secret. Kept apart from validateMenu on purpose: a broken secret
// only switches the ball off in the app, it never stops the menu from loading.
// tests/walk-tree.mjs still reports these errors.
export function validateSecret(menu) {
  const secret = menu.settings?.secret;
  if (!secret) return { errors: [] };
  const errors = [];
  if (typeof secret.enabled !== 'boolean') {
    errors.push('settings.secret.enabled must be true or false.');
  }
  const drink = (menu.drinks || []).find((d) => d.id === secret.drink);
  if (!secret.drink) errors.push('settings.secret.drink must name the secret drink\'s id.');
  else if (!drink) errors.push(`settings.secret.drink is "${secret.drink}", which is not a drink id.`);
  else if (!drink.secret) errors.push(`Drink "${secret.drink}" needs "secret": true so it stays off the menu.`);
  return { errors };
}

// Check each drink's "glass" name. Kept separate from validateMenu for the same
// reason as validateSecret: in the app a bad name only falls back to the coupe.
export function validateGlasses(menu) {
  const errors = [];
  for (const drink of menu.drinks || []) {
    if (drink.glass !== undefined && !GLASS_NAMES.includes(drink.glass)) {
      errors.push(`Drink "${drink.id}" has glass "${drink.glass}"; use one of: ${GLASS_NAMES.join(', ')}.`);
    }
  }
  return { errors };
}

// Every route through the quiz: [{ answers: [{ question, label }], drink }].
// Assumes the menu already passed validateMenu.
export function walkPaths(quiz) {
  const questions = indexById(quiz.questions);
  const paths = [];
  const step = (id, answers) => {
    const q = questions.get(id);
    for (const key of ANSWER_KEYS) {
      const answer = q[key];
      const soFar = [...answers, { question: q.text, label: answer.label }];
      if (answer.drink) paths.push({ answers: soFar, drink: answer.drink });
      else step(answer.next, soFar);
    }
  };
  step(quiz.start, []);
  return paths;
}

// If every path has the same number of questions, return it (for "Question 2 of 4").
// Otherwise return null and the app shows just "Question 2".
export function uniformDepth(quiz) {
  const lengths = new Set(walkPaths(quiz).map((p) => p.answers.length));
  return lengths.size === 1 ? [...lengths][0] : null;
}
