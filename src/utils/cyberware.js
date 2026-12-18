// Cyberware rules: grades, availability, compatibility and the limits checked when adding an implant.
// Sources: Shadowrun, Third Edition (SR3) and Man & Machine: Cyberware (M&M).
import { calcEssence } from './essence';
import { hasImprovedReflexes, IMPROVED_REFLEXES_MSG } from './magic';

// Cyberware Grades Table (M&M p. 45). Essence and cost multipliers; Availability is "+rating / x time".
// Only standard and alphaware can be bought at character creation (SR3 p. 61; betaware is ruled out
// for starting characters and deltaware can't be bought, M&M p. 45).
export const CYBERWARE_GRADES = {
  standard: { label: 'Standard', essence: 1, cost: 1, availMod: 0, availTime: 1, chargen: true },
  alpha: { label: 'Alpha', essence: 0.8, cost: 2, availMod: 0, availTime: 1, chargen: true },
  beta: { label: 'Beta', essence: 0.6, cost: 4, availMod: 5, availTime: 1.5, chargen: false },
  delta: { label: 'Delta', essence: 0.5, cost: 8, availMod: 9, availTime: 3, chargen: false },
};

// Used cyberware: cost x .5, Essence by grade, any grade except delta (M&M p. 45).
export const USED_COST_MULTIPLIER = 0.5;
export const usedAllowed = (grade) => grade !== 'delta';

// Starting gear: Availability no higher than 8 (SR3 p. 60).
export const CHARGEN_MAX_AVAILABILITY = 8;

// Cybereyes hold at most 1.2 Essence of accessories in a pair (M&M p. 44).
export const MAX_CYBEREYE_ACCESSORY_ESSENCE = 1.2;

const gradeOf = (grade) => CYBERWARE_GRADES[grade] ?? CYBERWARE_GRADES.standard;

// Round Essence up to the hundredth (SR3 p. 297, M&M p. 45).
export const roundEssenceUp = (value) => Math.ceil(Number((value * 100).toFixed(6))) / 100;

// Grade-reduced Essence: rounded up, never below .01 (M&M p. 45). Zero-Essence items stay zero.
export const gradeEssence = (baseEssence, grade = 'standard') => {
  const base = parseFloat(baseEssence) || 0;
  if (base <= 0) return 0;
  const mult = gradeOf(grade).essence;
  if (mult === 1) return base;
  return Math.max(0.01, roundEssenceUp(base * mult));
};

export const gradeCost = (baseCost, grade = 'standard', used = false) => {
  const base = parseFloat(baseCost) || 0;
  return base * gradeOf(grade).cost * (used && usedAllowed(grade) ? USED_COST_MULTIPLIER : 1);
};

// The rating number in an availability code ("8/14 days" -> 8). "Always" and the app's "0/0" are 0.
// Codes without a fixed number ("varies", "As wired", "+6/-") return null and aren't checked.
export const parseAvailability = (availability) => {
  const s = String(availability ?? '').trim().toLowerCase();
  if (s === '' || s === '-') return null;
  if (s.startsWith('always')) return 0;
  const m = s.match(/^(\d+)\s*\//) || s.match(/^(\d+)$/);
  return m ? parseInt(m[1], 10) : null;
};

export const gradeAvailability = (availability, grade = 'standard') => {
  const n = parseAvailability(availability);
  return n === null ? null : n + gradeOf(grade).availMod;
};

// ── Quickness that doesn't count toward Reaction ────────────────────────
// Muscle replacement (SR3 p. 301) and move-by-wire (M&M p. 30) raise Quickness, but that
// bonus is left out when Reaction is worked out.
const NO_REACTION_QUICKNESS = /^(muscle replac|move-by-wire)/i;

export const reactionExcludedQuickness = (cyberware = []) =>
  (cyberware ?? [])
    .filter((c) => NO_REACTION_QUICKNESS.test(String(c?.Name ?? '')))
    .reduce((sum, c) => {
      const m = String(c?.Mods ?? '').match(/([+-])(\d+)QCK/);
      return m ? sum + (m[1] === '-' ? -1 : 1) * parseInt(m[2], 10) : sum;
    }, 0);

// ── Cyberware that can't be combined ───────────────────────────────────
const IS = {
  wired: /^wired reflexes/i,
  boosted: /^boosted reflexes/i,
  vcr: /^vehicle ctrl rig/i,
  mbw: /^move-by-wire/i,
  reactionEnhancer: /^reaction enhance/i,
  reflexTrigger: /^reflex trig/i,
};

const BOOSTED_MSG = 'Boosted reflexes can\'t be combined with wired reflexes or a vehicle control rig (SR3 p. 300).';
const MBW_MSG = 'Move-by-wire isn\'t compatible with any other Reaction- or Initiative-enhancing cyberware, and can\'t take a reflex trigger (M&M p. 30).';

export const cyberwareConflicts = (item, cyberware = []) => {
  const name = String(item?.Name ?? '');
  const has = (re) => (cyberware ?? []).some((c) => re.test(String(c?.Name ?? '')));
  const problems = [];
  if (IS.boosted.test(name) && (has(IS.wired) || has(IS.vcr))) problems.push(BOOSTED_MSG);
  if ((IS.wired.test(name) || IS.vcr.test(name)) && has(IS.boosted)) problems.push(BOOSTED_MSG);
  if (IS.mbw.test(name) && (has(IS.wired) || has(IS.boosted) || has(IS.reactionEnhancer) || has(IS.reflexTrigger) || has(IS.mbw))) problems.push(MBW_MSG);
  if ((IS.wired.test(name) || IS.boosted.test(name) || IS.reactionEnhancer.test(name) || IS.reflexTrigger.test(name)) && has(IS.mbw)) problems.push(MBW_MSG);
  return problems;
};

// ── Cybereye accessory limit ──────────────────────────────────────────
const isEyeAccessory = (c) => c?.Type === 'EYES' && !Object.prototype.hasOwnProperty.call(c, 'Replacement');
const hasCybereyes = (cyberware) => (cyberware ?? []).some((c) => c?.Type === 'EYES' && c?.Replacement === true);

export const cybereyeAccessoryEssence = (cyberware = []) =>
  Number((cyberware ?? []).filter(isEyeAccessory).reduce((s, c) => s + (parseFloat(c.EssCost) || 0), 0).toFixed(2));

// ── Everything checked before an implant is added ──────────────────────
// item: the implant as it will be stored (grade already applied to EssCost, Type set).
// Returns a list of reasons it can't be added (empty when it can).
export const cyberwareAddProblems = (item, cyberware = [], {
  baseEssence = 6,
  chargen = false,
  enforceAvailability = true,
  grade = 'standard',
  edition = 'SR3',
  powers = [],
} = {}) => {
  const problems = [];
  const after = [...(cyberware ?? []), item];

  // Essence may never reach 0 (SR3 p. 61 for starting characters; below 0 the character dies, SR3 p. 297).
  const essence = calcEssence(after, baseEssence);
  if (essence <= 0) {
    problems.push(`Essence would be ${essence.toFixed(2)}. Essence must stay above 0.`);
  }

  if (edition === 'SR3') {
    if (chargen && !gradeOf(grade).chargen) {
      problems.push(`${gradeOf(grade).label}ware isn't available at character creation (SR3 p. 61, M&M p. 45).`);
    }
    if (chargen && enforceAvailability) {
      const avail = gradeAvailability(item?.Availability, grade);
      if (avail !== null && avail > CHARGEN_MAX_AVAILABILITY) {
        problems.push(`Availability ${avail} is over ${CHARGEN_MAX_AVAILABILITY}, the limit for gear bought at character creation (SR3 p. 60).`);
      }
    }
    problems.push(...cyberwareConflicts(item, cyberware));
    // Adept Improved Reflexes can't be combined with technological Reaction/Initiative boosts (SR3 p. 169).
    if (/[+-]\d+(RCT|INI)\b/.test(String(item?.Mods ?? '')) && hasImprovedReflexes(powers)) {
      problems.push(IMPROVED_REFLEXES_MSG);
    }
    if (isEyeAccessory(item) && hasCybereyes(after)) {
      const total = cybereyeAccessoryEssence(after);
      if (total > MAX_CYBEREYE_ACCESSORY_ESSENCE) {
        problems.push(`Cybereye accessories would total ${total} Essence; a pair of cybereyes holds at most ${MAX_CYBEREYE_ACCESSORY_ESSENCE} (M&M p. 44).`);
      }
    }
  }
  return problems;
};
