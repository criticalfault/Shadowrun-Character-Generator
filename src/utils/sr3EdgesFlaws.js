// Rules for picking SR3 Edges and Flaws (Shadowrun Companion pp. 16-31).
import { isAwakened } from './essence';

export const MAX_EDGES = 5;
export const MAX_FLAWS = 5;

// Edges that a character may have only once, whatever is chosen for them.
const ONCE_ONLY = new Set([
  'bonus-attribute-point', // only one Attribute per character (p. 17)
  'codeslinger', // p. 28
  'cracker', // p. 28
]);

// Pairs that cannot be taken together.
export const EXCLUSIVE_PAIRS = [
  ['blind', 'color-blind'], // p. 19
  ['blind', 'night-blindness'], // p. 20
  ['paraplegic', 'quadriplegic'], // p. 21
  ['bio-rejection', 'sensitive-system'], // pp. 19, 21
  ['combat-monster', 'combat-paralysis'], // p. 22
  ['pacifist', 'total-pacifist'], // pp. 23, 25
  ['codeslinger', 'cracker'], // p. 28
  ['illiterate', 'college-education'], // p. 23
  ['illiterate', 'technical-school-education'],
  ['uneducated', 'college-education'], // p. 25
  ['uneducated', 'technical-school-education'],
];

const sameNote = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

// Race and magic requirements. Returns a reason when the character does not qualify.
const requirement = (id, ctx) => {
  const race = ctx.race || 'Human';
  const awakened = isAwakened(ctx.magicalChoice);
  switch (id) {
    case 'human-looking': // p. 27
      if (!['Elf', 'Dwarf', 'Ork'].includes(race)) return 'Only elves, dwarfs and orks can take Human-Looking.';
      if (ctx.isMetaVariant) return 'Metahuman variants cannot take Human-Looking.';
      return null;
    case 'elf-poser': // p. 26
      return race === 'Human' ? null : 'Only human characters may take Elf Poser.';
    case 'night-vision': // p. 20
      return race === 'Human' ? null : 'Night Vision is for human characters.';
    case 'magic-resistance': // p. 28
      return awakened ? 'Awakened characters cannot take Magic Resistance.' : null;
    case 'astral-chameleon': // p. 28
    case 'astral-impressions':
    case 'focused-concentration':
      return awakened ? null : 'Only Awakened characters may take this.';
    case 'cracker': // p. 28
      return ctx.isOtaku ? 'Otaku cannot have the Cracker Edge.' : null;
    default:
      return null;
  }
};

// Why an Edge or Flaw cannot be added, or null if it can.
// def: the Edge or Flaw from EdgesAndFlaws.json; isEdge: whether it is an Edge.
// ctx: { edges, flaws, race, isMetaVariant, magicalChoice, isOtaku }.
export const whyCannotAdd = (def, isEdge, note, ctx = {}) => {
  if (!def) return 'Unknown Edge or Flaw.';
  const all = [...(ctx.edges ?? []), ...(ctx.flaws ?? [])];
  const sameKind = isEdge ? (ctx.edges ?? []) : (ctx.flaws ?? []);
  if (sameKind.length >= (isEdge ? MAX_EDGES : MAX_FLAWS)) {
    return `A character may take at most ${MAX_EDGES} Edges and ${MAX_FLAWS} Flaws (p. 16).`;
  }
  const taken = all.filter((x) => x.id === def.id);
  if (taken.length && !def.repeatable) {
    if (ONCE_ONLY.has(def.id) || !def.userInput) return `${def.name} can only be taken once.`;
    if (taken.some((x) => sameNote(x.note, note))) return `${def.name} is already taken for "${note}".`;
  }
  for (const [a, b] of EXCLUSIVE_PAIRS) {
    const other = def.id === a ? b : def.id === b ? a : null;
    if (other && all.some((x) => x.id === other)) {
      const o = all.find((x) => x.id === other);
      return `${def.name} cannot be taken with ${o.name ?? other}.`;
    }
  }
  // Aptitude and Incompetence in the same skill (p. 18: only once for any single skill)
  const opposite = { aptitude: 'incompetence', incompetence: 'aptitude' }[def.id];
  if (opposite && note && all.some((x) => x.id === opposite && sameNote(x.note, note))) {
    return `Aptitude and Incompetence cannot both be taken for ${note}.`;
  }
  return requirement(def.id, ctx);
};

// Problems with what the character already has (e.g. after changing race or magic).
export const edgesFlawsProblems = (ctx = {}) => {
  const all = [...(ctx.edges ?? []), ...(ctx.flaws ?? [])];
  const problems = [];
  if ((ctx.edges ?? []).length > MAX_EDGES) problems.push(`More than ${MAX_EDGES} Edges.`);
  if ((ctx.flaws ?? []).length > MAX_FLAWS) problems.push(`More than ${MAX_FLAWS} Flaws.`);
  for (const [a, b] of EXCLUSIVE_PAIRS) {
    const x = all.find((i) => i.id === a);
    const y = all.find((i) => i.id === b);
    if (x && y) problems.push(`${x.name ?? a} and ${y.name ?? b} cannot be taken together.`);
  }
  const seen = new Map();
  for (const item of all) {
    if (ONCE_ONLY.has(item.id)) {
      if (seen.has(item.id)) problems.push(`${item.name ?? item.id} can only be taken once.`);
      seen.set(item.id, true);
    }
    const why = requirement(item.id, ctx);
    if (why) problems.push(`${item.name ?? item.id}: ${why}`);
  }
  for (const apt of all.filter((i) => i.id === 'aptitude')) {
    if (all.some((i) => i.id === 'incompetence' && sameNote(i.note, apt.note))) {
      problems.push(`Aptitude and Incompetence are both taken for ${apt.note}.`);
    }
  }
  return [...new Set(problems)];
};
