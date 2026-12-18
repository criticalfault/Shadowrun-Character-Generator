// SR2/SR3 dice resolution.
// Rule of 6: a die showing 6 is rerolled and the new value added to its total.
// Keeps going as long as 6s appear. Each original die still counts as 1 success
// if its accumulated total >= TN.

function rollOneDieWithRule6() {
  let total = 0;
  let initial = null;
  let v;
  do {
    v = Math.ceil(Math.random() * 6);
    if (initial === null) initial = v;
    total += v;
  } while (v === 6);
  return { initial, total };
}

// Simple (non-3D) roll — returns dice array, each with { initial, total }
export function rollSimple(pool, tn) {
  const dice = Array.from({ length: pool }, rollOneDieWithRule6);
  const successes = dice.filter((d) => d.total >= tn).length;
  const allOnes = dice.every((d) => d.initial === 1);
  return { dice, successes, allOnes, tn };
}

// Helper for the 3D path: extract flat value array from dice-box result objects
export function extractValues(rollResults) {
  return rollResults.flatMap((g) => (g.rolls ?? [g])).map((d) => d.value);
}

// Karma Pool re-roll (SR3 p. 246): re-roll every die that failed; successes stay.
export function rerollFailures(dice, tn) {
  const next = dice.map((d) => (d.total >= tn ? d : { ...rollOneDieWithRule6(), rerolled: true }));
  return { dice: next, successes: next.filter((d) => d.total >= tn).length, allOnes: false };
}

// Initiative (SR3 pp. 42, 102): Reaction + Initiative dice, summed; the Rule of Six doesn't apply.
// Wound modifiers come off the score (p. 126). A character acts at the score, then every 10 lower.
export function rollInitiative(reaction, diceCount, modifier = 0, rand = Math.random) {
  const values = Array.from({ length: Math.max(0, diceCount) }, () => Math.ceil(rand() * 6));
  const total = Math.max(0, reaction + values.reduce((a, b) => a + b, 0) + modifier);
  const passes = [];
  for (let s = total; s > 0; s -= 10) passes.push(s);
  return { values, reaction, modifier, dice: diceCount, total, passes };
}
