// SR3 character creation rules shared by the Priorities, Point Buy, Attributes and
// Edges & Flaws tabs. Page references: SR3 = Shadowrun Third Edition,
// SRComp = Shadowrun Companion (SR3 edition), Matrix = Matrix (SR3).

import { edgeAttributeBonus } from './edgeAttributes';

export const SR3_ATTRIBUTES = ['Body', 'Quickness', 'Strength', 'Charisma', 'Intelligence', 'Willpower'];

const mods = (Body = 0, Quickness = 0, Strength = 0, Charisma = 0, Intelligence = 0, Willpower = 0, Notes = '') =>
  ({ Body, Quickness, Strength, Charisma, Willpower, Intelligence, Notes });

// Racial modifications. Base races: Racial Modifications Table, SR3 p. 56.
// Metavariants: Metahuman Variants, SRComp pp. 37-43. Keys are the names the app saves
// (Character.race for base races, Character.metaVariantType for metavariants).
export const SR3_RACE_MODIFIERS = {
  Human: mods(),
  Dwarf: mods(1, 0, 2, 0, 0, 1, 'Thermographic Vision, Resistance (+2 Body) to any disease or toxin'),
  Elf: mods(0, 1, 0, 2, 0, 0, 'Low-light Vision'),
  Ork: mods(3, 0, 2, -1, -1, 0, 'Low-light Vision'),
  Troll: mods(5, -1, 4, -2, -2, 0, 'Thermographic Vision, +1 Reach for Armed/Unarmed Combat, Dermal Armor (+1 Body)'),
  // Troll variants
  Cyclops: mods(5, -1, 6, -2, -2, 0, '+1 Reach for Armed/Unarmed Combat, +2 target modifier for ranged attacks (no depth perception). No dermal armor or thermographic vision.'),
  Fomori: mods(4, -1, 3, 0, -2, 0, 'Thermographic Vision, +1 Reach for Armed/Unarmed Combat. No dermal armor.'),
  Giant: mods(5, -1, 5, -2, -2, 0, 'Thermographic Vision, +1 Reach for Armed/Unarmed Combat. No dermal armor.'),
  Minotaur: mods(4, -1, 3, -1, -1, 0, 'Thermographic Vision, +1 Reach for Armed/Unarmed Combat, Dermal Armor (+1 Body)'),
  // Dwarf variants
  Koborokuru: mods(1, 0, 2, 0, 0, 1, 'Thermographic Vision, Resistance (+2 Body) to any disease or toxin, Quickness running multiplier 3, free Natural Immunity Edges (1 and 3 point): choose one natural and one man-made toxin'),
  Menehune: mods(2, 0, 1, 0, 0, 1, 'Thermographic Vision, Resistance (+2 Body) to any disease or toxin'),
  Gnome: mods(1, 0, 1, 0, 0, 2, 'Thermographic Vision. No dwarf resistance to disease and toxins.'),
  // Ork variants
  Hobgoblin: mods(2, 0, 2, -1, 0, 0, 'Low-light Vision'),
  Ogre: mods(3, 0, 2, 0, -1, 0, 'No Low-light Vision (unlike other orks)'),
  Oni: mods(2, 0, 2, -1, -1, 1, 'Low-light Vision'),
  Satyr: mods(3, -1, 2, -1, -1, 1, 'Low-light Vision, x4 Running multiplier'),
  // Elf variants
  Wakyambi: mods(0, 0, 0, 2, 0, 1, 'Low-light Vision'),
  'Night One': mods(0, 2, 0, 2, 0, 0, 'Mild Allergy to sunlight'),
  Dryad: mods(-1, 1, -1, 3, 0, 0, 'Mild allergy to urban areas, Animal Empathy Edge (birds and small tree-living animals only)'),
};

// Fewest Attribute points that can be assigned to an Attribute. No Attribute can be given less than
// 1 point, and none can be lower than 1 after racial modifiers (SR3 p. 55; SRComp p. 15 applies the
// same rules to Building Points). A troll therefore needs 3 points in Charisma and Intelligence.
// The Bonus Attribute Point Edge counts; implants and magic don't. SR2 keeps the 1-point floor only.
export const minAttributePoints = (character, attribute, edition = 'SR3') => {
  if (edition !== 'SR3') return 1;
  const modifier = (parseInt(character?.raceBonuses?.[attribute], 10) || 0) + edgeAttributeBonus(character, attribute);
  return Math.max(1, 1 - modifier);
};
export const minAttributePointsTotal = (character, edition = 'SR3') =>
  SR3_ATTRIBUTES.reduce((sum, a) => sum + minAttributePoints(character, a, edition), 0);

// The attributes object with anything under its minimum raised to it; the same object if nothing was.
export const raiseToMinimums = (character, edition = 'SR3') => {
  const attributes = character?.attributes ?? {};
  const raised = {};
  SR3_ATTRIBUTES.forEach((a) => {
    const min = minAttributePoints(character, a, edition);
    if (!(parseInt(attributes[a], 10) >= min)) raised[a] = min;
  });
  return Object.keys(raised).length ? { ...attributes, ...raised } : attributes;
};

// Metavariants of each base race, SRComp pp. 38-43.
export const SR3_METAVARIANTS = {
  Troll: ['Cyclops', 'Fomori', 'Giant', 'Minotaur'],
  Dwarf: ['Koborokuru', 'Menehune', 'Gnome'],
  Ork: ['Hobgoblin', 'Ogre', 'Oni', 'Satyr'],
  Elf: ['Wakyambi', 'Night One', 'Dryad'],
  Human: [],
};

// Older saves used plural names for two variants.
const VARIANT_ALIASES = { Giants: 'Giant', Minotaurs: 'Minotaur' };
export const normalizeRaceKey = (name) => VARIANT_ALIASES[name] ?? name;

// The race whose modifiers and limits apply: the metavariant when one is chosen.
export const effectiveRaceKey = (character) => {
  const variant = normalizeRaceKey(character?.metaVariantType);
  if (character?.isMetaVariant && variant && SR3_RACE_MODIFIERS[variant]) return variant;
  return normalizeRaceKey(character?.race) || 'Human';
};

// Racial Modified Limit = 6 + racial modifier, Attribute Maximum = limit x 1.5 rounded up
// (Racial Attribute Limit Table, SR3 p. 245; the table's five races all follow this).
// Exceptional Attribute raises the limit by 1 and the maximum is worked out again from it
// (SRComp p. 17: a human with Body limit 7 has Body maximum 11).
export const attributeMaximum = (limit) => Math.ceil(limit * 1.5);

export const sr3RacialLimit = (raceKey, attribute, exceptional = 0) => {
  const race = SR3_RACE_MODIFIERS[normalizeRaceKey(raceKey)] ?? SR3_RACE_MODIFIERS.Human;
  const limit = 6 + (race[attribute] ?? 0) + exceptional;
  return { limit, max: attributeMaximum(limit) };
};

// Karma to raise a Physical or Mental Attribute by 1 (SR3 p. 244): 2 x new rating up to the
// Racial Modified Limit, 3 x new rating above it, up to the Attribute Maximum. null = not allowed.
export const sr3AttributeKarmaCost = (current, { limit, max }) => {
  const next = (parseInt(current, 10) || 0) + 1;
  if (next > max) return null;
  return next * (next > limit ? 3 : 2);
};

// Magician adepts (the Magician's Way, MitS pp. 22, 24) are Magic Priority A characters and
// adepts in all other ways. They come from Magic in the Shadows, so that book must be enabled.
export const MAGICIAN_ADEPT = 'Magician Adept';
export const isMagicianAdept = (magicChoice) => magicChoice === MAGICIAN_ADEPT;
export const magicianAdeptAllowed = (edition, books) => edition === 'SR3' && (books ?? []).includes('mits');

// Spell Points at character creation (SR3 pp. 54-55, SRComp p. 14):
// full magicians 25, aspected magicians 35. Adepts get Power Points instead.
// Magician adepts get 6 per level of Magical Power (utils/magic.js), not a fixed allotment.
export const sr3SpellPoints = (magicChoice) => {
  if (magicChoice === 'Full Magician') return 25;
  if (magicChoice === 'Aspected' || magicChoice === 'Aspected Magician') return 35;
  return 0;
};

// Purchased Spell Points to keep when the free allotment changes. Free and purchased points
// together can't pass 50 at character creation (SR3 pp. 55, 60).
export const SR3_MAX_SPELL_POINTS = 50;
export const sr3KeepPurchasedSpellPoints = (purchased, freePoints) =>
  Math.max(0, Math.min(purchased ?? 0, SR3_MAX_SPELL_POINTS - freePoints));

// Building Points (SRComp p. 14 Building Points Table). The table has no magician adept; they cost
// the same as a full magician because both are Magic Priority A (MitS p. 22; Dean's ruling).
export const SR3_BP_RACE = { Human: 0, Dwarf: 5, Ork: 5, Elf: 10, Troll: 10 };
export const SR3_BP_MAGIC = { None: 0, 'Full Magician': 30, Aspected: 25, 'Aspected Magician': 25, 'Physical Adept': 25, [MAGICIAN_ADEPT]: 30 };
export const SR3_BP_RESOURCES = { 500: -5, 5000: 0, 20000: 5, 90000: 10, 200000: 15, 400000: 20, 650000: 25, 1000000: 30 };
export const SR3_BP_METAVARIANT = 5;
export const SR3_BP_OTAKU = 30;
// Recommended caps (SRComp pp. 14-15): 60 BP on Attributes (30 points), 60 BP on Active Skills.
export const SR3_MAX_BP_ATTRIBUTES = 60;
export const SR3_MAX_BP_SKILLS = 60;
// Otaku start with 5,000 nuyen whatever is spent on Resources (Matrix p. 137, SRComp p. 15).
export const SR3_OTAKU_STARTING_NUYEN = 5000;
