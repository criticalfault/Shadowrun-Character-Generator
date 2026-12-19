// SR3 skill rules shared by the Skills tab and the Dashboard.
// Sources: Shadowrun, Third Edition (SR3), Shadowrun Companion (SRComp), Cannon Companion (CC),
// Magic in the Shadows (MitS).
import { edgeAttributeBonus } from './edgeAttributes';
import { isAwakened } from './essence';
import { biowareNaturalBonus } from './attributeMods';

const CODES = {
  QCK: 'Quickness', STR: 'Strength', BOD: 'Body', WIL: 'Willpower', INT: 'Intelligence', CHA: 'Charisma',
  KNO: 'Intelligence', LAN: 'Intelligence',
};

const int = (v) => parseInt(v, 10) || 0;

// Natural attribute rating used for skill costs: points spent + racial modifier + Bonus Attribute
// Point edge + bioware, which counts as natural and unaugmented (M&M p. 77; SR3 only).
// Cyberware and magic don't count (SR3 p. 57 prices skills against the attribute).
export const naturalAttribute = (character, attr) =>
  int(character?.attributes?.[attr]) + int(character?.raceBonuses?.[attr]) + edgeAttributeBonus(character, attr)
  + biowareNaturalBonus(character, attr);

// Reaction = (Quickness + Intelligence) / 2, rounded down (SR3 p. 56). The app doesn't store it,
// so Reaction-linked skills (vehicles) are priced against this.
export const naturalReaction = (character) =>
  Math.floor((naturalAttribute(character, 'Quickness') + naturalAttribute(character, 'Intelligence')) / 2)
  + biowareNaturalBonus(character, 'Reaction');

export const linkedAttributeValue = (character, code) =>
  (code === 'RCT' || code === 'Reaction')
    ? naturalReaction(character)
    : naturalAttribute(character, CODES[code] ?? code);

// Skill Cost Table (SR3 p. 57): 1 point per rating point up to the linked attribute, 2 above it.
// Knowledge and Language Skills cost the same (SR3 p. 58).
export const skillCost = (rating, attributeValue) => {
  const r = int(rating);
  const a = int(attributeValue);
  return r <= a ? r : r + (r - a);
};

export const hasEdge = (character, id) => (character?.edges ?? []).some((e) => e?.id === id);

// Knowledge Skill Points: Intelligence x 5 (SR3 p. 58); x 3 with Illiterate or Uneducated (SRComp pp. 23, 25).
export const knowledgeSkillPoints = (character) =>
  naturalAttribute(character, 'Intelligence') * (hasEdge(character, 'illiterate') || hasEdge(character, 'uneducated') ? 3 : 5);

// Language Skill Points: Intelligence x 1.5, rounded down (SR3 p. 58).
export const languageSkillPoints = (character) => Math.floor(naturalAttribute(character, 'Intelligence') * 1.5);

// Knowledge Skill Points can also buy languages (SR3 p. 58): language points spent past the
// language pool come out of the knowledge pool.
export const languageOverflow = (languageSpent, languageMax) => Math.max(0, int(languageSpent) - int(languageMax));

// Read/Write: half the language rating, rounded down (SR3 p. 58). None for Illiterate (SRComp p. 23).
export const readWriteRating = (rating, character) => (hasEdge(character, 'illiterate') ? 0 : Math.floor(int(rating) / 2));

// Knowledge categories closed by education flaws. prefix is the skill-name prefix ("AC", "BK").
export const knowledgeCategoryProblem = (character, prefix) => {
  if (prefix === 'AC' && hasEdge(character, 'illiterate')) return 'Illiterate characters can\'t have Academic Knowledge Skills (SRComp p. 23).';
  if ((prefix === 'AC' || prefix === 'BK') && hasEdge(character, 'uneducated')) return 'Uneducated characters can\'t start with Academic or Background Knowledge Skills (SRComp p. 25).';
  return null;
};

// Problems with adding an Active Skill at a rating.
export const activeSkillProblem = (character, { name, category, rating }) => {
  if (category === 'Magical skills' && !isAwakened(character?.magicalChoice)) {
    return `${name} needs a Magic Rating above 0 (SR3 p. 57, MitS p. 30).`;
  }
  if (name === 'Computer' && int(rating) > 1 && hasEdge(character, 'illiterate')) {
    return 'Illiterate characters can\'t have a Computer Skill higher than 1 (SRComp p. 23).';
  }
  return null;
};

// Uneducated characters may only know one language (SRComp p. 25).
export const languageProblem = (character, languages = []) =>
  hasEdge(character, 'uneducated') && (languages ?? []).length >= 1
    ? 'Uneducated characters may only know one language (SRComp p. 25).'
    : null;

// ── Martial arts (CC pp. 88–90) ─────────────────────────────────────────
export const isMartialArt = (name) => /^MA:/.test(String(name ?? ''));
export const MANEUVER_COST = 2; // Active Skill Points at character creation (CC p. 90)
const isBrawling = (styleName) => /^MA:\s*Brawling$/i.test(String(styleName ?? ''));

// One maneuver per 2 full points of the style.
export const maxManeuvers = (rating) => Math.floor(int(rating) / 2);

// A maneuver must be learned before the style rises another 2 points: Wildcat 3 can have none,
// Wildcat 4 needs one (CC p. 90). Brawling has no maneuver requirement (CC p. 88).
export const minManeuvers = (styleName, rating) => (isBrawling(styleName) ? 0 : Math.max(0, Math.floor((int(rating) - 2) / 2)));
