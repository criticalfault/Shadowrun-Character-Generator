// SR3 Good Karma costs for character advancement (SR3 pp. 242-245; Magic in the Shadows; Matrix).

// Skill Improvement Cost Table (SR3 p. 245): multiplier x new rating, fractions rounded down.
export function sr3SkillMultiplier(newRating, attrRating, isActive) {
  if (newRating <= attrRating) return isActive ? 1.5 : 1;
  if (newRating <= attrRating * 2) return isActive ? 2 : 1.5;
  return isActive ? 2.5 : 2;
}

export function sr3SkillCost(newRating, attrRating, isActive = true) {
  return Math.floor(newRating * sr3SkillMultiplier(newRating, attrRating || 0, isActive));
}

// Specializations use their own column; Active and Knowledge/Language are the same (SR3 p. 245).
export function sr3SpecializationCost(newRating, attrRating) {
  const a = attrRating || 0;
  const mult = newRating <= a ? 0.5 : newRating <= a * 2 ? 1 : 1.5;
  return Math.floor(newRating * mult);
}

// A specialization may not be more than twice its base skill, except base 1 with specialization 3;
// a skill may have up to (linked Attribute) specializations (SR3 p. 245).
export const maxSpecializationRating = (baseRating) => (baseRating <= 1 ? 3 : baseRating * 2);
export const maxSpecializations = (attrRating) => Math.max(0, attrRating || 0);

// New skills cost 1, whether Active, Knowledge or Language (SR3 p. 245).
export const SR3_NEW_SKILL_COST = 1;

// Intelligence is the linked Attribute for all Knowledge Skills (SR3 p. 59). Language Skills are bought
// from the same Intelligence-based points, so they use Intelligence too.
export const skillLinkedAttribute = (skill) => skill?.attribute || (skill?.type && skill.type !== 'Active' ? 'INT' : null);

// Attributes (SR3 p. 244): 2 x the new natural rating up to the Racial Modified Limit, 3 x above it,
// up to the Attribute Maximum (limit x 1.5, as the Racial Attribute Limit Table rounds: 7 -> 11, 5 -> 8).
// Essence, Magic and Reaction can't be raised with Good Karma.
export const SR3_RAISEABLE_ATTRIBUTES = ['Body', 'Quickness', 'Strength', 'Charisma', 'Intelligence', 'Willpower'];
export const attributeMaximum = (racialLimit) => Math.ceil(racialLimit * 1.5);

export function sr3AttributeStep(currentNatural, racialLimit) {
  const next = currentNatural + 1;
  if (next <= racialLimit) return { next, cost: next * 2, aboveLimit: false };
  if (next <= attributeMaximum(racialLimit)) return { next, cost: next * 3, aboveLimit: true };
  return null;
}

// Initiation (MitS p. 64): (5 + new grade) x 3 alone, x 2.5 with an ordeal, x 2 in a group, x 1.5 both.
export function initiationCost(grade, { group = false, ordeal = false } = {}) {
  const mult = group ? (ordeal ? 1.5 : 2) : ordeal ? 2.5 : 3;
  return Math.floor((5 + grade) * mult);
}

// Submersion (Matrix p. 143): (grade x 2) + 10.
export const submersionCost = (grade) => grade * 2 + 10;

// Complex forms (Matrix p. 139): 1 Good Karma each after creation, whatever the rating.
export const COMPLEX_FORM_KARMA = 1;

// Adept Power Points (SR3 p. 168): 20 Good Karma each.
export const POWER_POINT_KARMA = 20;
