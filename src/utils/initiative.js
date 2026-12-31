// SR3 initiative and dice pools for the Sheet.
// Sources: SR3 p. 42 (Reaction and Initiative by situation), p. 43 (pools), p. 44 (Control Pool),
// pp. 55, 63 (who projects), p. 102 (passes), p. 126 (Damage Modifiers Table), p. 299 (vehicle control rig); Matrix pp. 18-24, 137, 145;
// Magic in the Shadows p. 58 (initiate Astral Reaction and Astral Pool).
import { isMagicianAdept } from './sr3Chargen';
import { magicalPowerLevel } from './magic';
import { naturalAttribute, naturalReaction } from './skills';
import { biowareNaturalBonus } from './attributeMods';
import { getBiowareDrawbacks, effectiveStressLevel } from './bioware';
import { reactionExcludedQuickness } from './cyberware';
import { matrixStats } from './decking';

const n = (v) => parseInt(v ?? 0, 10) || 0;

// ── Wounds (SR3 p. 126) ────────────────────────────────────────────────
// Light from the 1st box, Moderate from the 3rd, Serious from the 6th (10-box monitor).
export function woundLevel(boxes) {
  const b = n(boxes);
  if (b >= 6) return 3;
  if (b >= 3) return 2;
  if (b >= 1) return 1;
  return 0;
}
export const WOUND_LABELS = ['Uninjured', 'Light', 'Moderate', 'Serious'];

// Initiative modifier from Stun and Physical damage together (e.g. Serious Physical and Light Stun: -4).
// Pain resistance lets a character ignore that many boxes on each track for wound modifiers.
export function woundInitiativeModifier(stun = 0, physical = 0, painResistance = 0) {
  return -woundTNModifier(stun, physical, painResistance);
}

// Injury target number modifier: +1/+2/+3 per track, added together, on nearly all Success Tests
// except tests to resist or avoid damage (SR3 p. 126).
export function woundTNModifier(stun = 0, physical = 0, ignoredBoxes = 0) {
  const ignore = n(ignoredBoxes);
  return woundLevel(Math.max(0, n(stun) - ignore)) + woundLevel(Math.max(0, n(physical) - ignore));
}

// Damage compensators: subtract the level in boxes from each Condition Monitor before working out
// injury modifiers (M&M p. 72). Serious Stress: half the level, rounded down. Deadly Stress: none.
export function damageCompensatorLevel(character) {
  const { systemOverstress } = getBiowareDrawbacks(character ?? {});
  let best = 0;
  (character?.bioware ?? []).forEach((item) => {
    const m = String(item?.Name ?? '').match(/^Damage Comp\.?\s*\[(\d+)\]/i);
    if (!m) return;
    let level = parseInt(m[1], 10);
    const stress = effectiveStressLevel(item, systemOverstress);
    if (stress === 'Serious') level = Math.floor(level / 2);
    if (stress === 'Deadly') level = 0;
    best = Math.max(best, level);
  });
  return best;
}

// Boxes ignored on each Condition Monitor for injury modifiers, and where they come from:
// damage compensators (M&M p. 72), the adept Pain Resistance power (SR3 p. 170) and drugs.
// The book doesn't say how different sources stack, so the largest one applies.
// Pain Resistance and damage compensators are incompatible (M&M p. 79).
export function woundBoxesIgnored(character, drugPainResistance = 0) {
  const sources = [];
  const comp = damageCompensatorLevel(character);
  if (comp) sources.push({ label: 'damage compensators', boxes: comp });
  const power = (character?.powers ?? []).find((p) => /pain resistance/i.test(String(p?.Name ?? '')));
  const powerBoxes = n(power?.Rating);
  if (powerBoxes) sources.push({ label: 'Pain Resistance', boxes: powerBoxes });
  if (n(drugPainResistance)) sources.push({ label: 'drug', boxes: n(drugPainResistance) });
  const boxes = sources.reduce((m, src) => Math.max(m, src.boxes), 0);
  const source = sources.find((src) => src.boxes === boxes)?.label ?? null;
  const warning = comp && powerBoxes
    ? 'The Pain Resistance power doesn\'t work with damage compensators (M&M p. 79).'
    : null;
  return { boxes, source, sources, warning };
}

// ── Helpers ────────────────────────────────────────────────────────────
// cyberAttributeBonuses also holds bioware; bioware Attribute bonuses are natural (M&M p. 77),
// so they are taken out here and counted in naturalAttribute instead.
const sumBonus = (character, key) => n(character?.cyberAttributeBonuses?.[key]) - biowareNaturalBonus(character, key) + n(character?.magicalAttributeBonuses?.[key]);

export const canAstrallyProject = (magicalChoice) => magicalChoice === 'Full Magician'; // SR3 pp. 55, 63
export const isAwakenedMagician = (magicalChoice) => ['Full Magician', 'Aspected Magician', 'Aspected'].includes(magicalChoice);

// Current rating: natural (base + racial + Bonus Attribute Point + bioware) + cyberware + magic + drugs.
function totalAttr(character, attr, drugBonuses = {}) {
  return naturalAttribute(character, attr) + sumBonus(character, attr) + n(drugBonuses[attr]);
}

// Reaction from the character's current Quickness and Intelligence, plus bioware Reaction (natural),
// before augmented Reaction boosts.
export function attributeReaction(character, drugBonuses = {}) {
  const q = totalAttr(character, 'Quickness', drugBonuses) - reactionExcludedQuickness(character?.cyberware ?? []);
  const i = totalAttr(character, 'Intelligence', drugBonuses);
  return Math.floor((q + i) / 2) + biowareNaturalBonus(character, 'Reaction');
}

export function physicalReaction(character, drugBonuses = {}) {
  return attributeReaction(character, drugBonuses) + sumBonus(character, 'Reaction') + n(drugBonuses.Reaction);
}

const livingPersonaMPCP = (character) => {
  const echoes = (character?.submersions ?? []).filter((s) => s?.echoName === 'Improved MPCP').length;
  const base = Math.ceil((naturalAttribute(character, 'Intelligence') + naturalAttribute(character, 'Willpower') + naturalAttribute(character, 'Charisma')) / 3);
  return base + echoes;
};
const echoCount = (character, name) => (character?.submersions ?? []).filter((s) => s?.echoName === name).length;

export const selectedDeck = (character) => {
  const decks = character?.decks ?? [];
  const i = Number.isInteger(character?.selectedDeckIndex) ? character.selectedDeckIndex : 0;
  return decks[i] ?? decks[0] ?? null;
};

/**
 * Every initiative a character can use, for the Sheet. Each row: { key, label, reaction, dice, note }.
 * Wound modifiers apply to all of them (SR3 p. 42); the caller adds them.
 */
export function initiativeRows(character, { drugBonuses = {}, drugInitiativeDice = 0, magicalChoice, isOtaku } = {}) {
  const rows = [];
  const physDice = 1 + sumBonus(character, 'Initative') + n(drugInitiativeDice);
  rows.push({
    key: 'physical', label: 'Physical Init',
    reaction: physicalReaction(character, drugBonuses), dice: physDice,
    note: 'Reaction + 1D6, plus wired reflexes, adept powers and drugs (SR3 p. 42). Also used for astral perception.',
  });

  const hasDatajack = (character?.cyberware ?? []).some((c) => /datajack/i.test(String(c?.Name ?? '')));
  if (hasDatajack) {
    rows.push({
      key: 'datajack', label: 'Driving (datajack port)',
      reaction: attributeReaction(character, drugBonuses) + 1, dice: 1,
      note: 'Driving a vehicle with a datajack port: +1 Reaction; no other Reaction or Initiative modifiers (SR3 p. 42).',
    });
  }

  if (canAstrallyProject(magicalChoice)) {
    const grade = n(character?.initiateGrade);
    rows.push({
      key: 'astral', label: 'Astral Init',
      reaction: naturalAttribute(character, 'Intelligence') + grade + 20, dice: 1,
      note: `Astral projection: Intelligence${grade ? ` + initiate grade ${grade}` : ''} + 20 + 1D6; no other modifiers (SR3 p. 42; MitS p. 58).`,
    });
  }

  const deck = selectedDeck(character);
  if (deck) {
    const m = matrixStats(deck, {
      intelligence: naturalAttribute(character, 'Intelligence'),
      reaction: naturalReaction(character),
    });
    rows.push({
      key: 'matrix', label: m.hot ? 'Matrix Init (pure DNI)' : 'Matrix Init (cold ASIST)',
      reaction: m.hot ? m.dniReaction : m.manualReaction, dice: m.hot ? m.dniDice : m.manualDice,
      note: `${deck.Name ?? 'Deck'}: ${m.hot ? 'Intelligence + 2 + 1D6 for pure DNI, plus Response Increase' : 'cyberterminal, no speed bonus'} (Matrix pp. 18, 24).`,
    });
    if (m.hot) {
      rows.push({
        key: 'matrix-manual', label: 'Matrix Init (keyboard/manual)',
        reaction: m.manualReaction, dice: m.manualDice,
        note: 'Reaction + Response Increase; physical boosts don\'t count in the Matrix (SR3 p. 223).',
      });
    }
  }

  if (isOtaku) {
    const mpcp = livingPersonaMPCP(character);
    const matrixReaction = Math.min(naturalAttribute(character, 'Intelligence') + echoCount(character, 'Improved Reaction'), Math.floor(mpcp * 1.5));
    rows.push({
      key: 'otaku', label: 'Matrix Init (living persona)',
      reaction: matrixReaction, dice: 4 + Math.min(5, echoCount(character, 'Overclock')),
      note: 'Matrix Reaction = Intelligence (+ Improved Reaction echoes, max MPCP × 1.5) + 4D6 (+ Overclock) (Matrix pp. 137, 145).',
    });
  }

  const vcr = n(character?.cyberAttributeBonuses?.Vehicle_Control_Rig_Level);
  if (vcr > 0) {
    const vcrReaction = n(character?.cyberAttributeBonuses?.Vehicle_Control_Reaction) || vcr * 2;
    const vcrDice = n(character?.cyberAttributeBonuses?.Vehicle_Initative) || vcr;
    rows.push({
      key: 'rigger', label: `Rigger Init (VCR ${vcr})`,
      reaction: attributeReaction(character, drugBonuses) + vcrReaction, dice: 1 + vcrDice,
      note: 'Jumped in: Reaction + 2 per VCR level, +1D6 per level; no other Reaction or Initiative modifiers (SR3 pp. 42, 299).',
    });
  }
  return rows;
}

// ── Dice pools (SR3 pp. 43-44, 63) ────────────────────────────────────────
export function dicePools(character, { drugBonuses = {}, magicalChoice, isOtaku, effectiveMagicRating = 0 } = {}) {
  const pools = [];
  const t = (a) => totalAttr(character, a, drugBonuses);
  pools.push({ label: 'Combat Pool', value: Math.floor((t('Quickness') + t('Intelligence') + t('Willpower')) / 2) + n(character?.magicalAttributeBonuses?.Combat_Pool), refresh: 'turn' });

  const sorcery = (character?.skills ?? []).find((s) => s?.name === 'Sorcery');
  // Magician adepts use Magical Skills with a Magic Attribute equal to their Magical Power (MitS p. 22).
  const magicianAdept = isMagicianAdept(magicalChoice);
  const spellMagic = magicianAdept ? magicalPowerLevel(character?.powers) : n(effectiveMagicRating);
  if ((isAwakenedMagician(magicalChoice) || (magicianAdept && spellMagic > 0)) && n(sorcery?.rating) > 0) {
    pools.push({ label: 'Spell Pool', value: Math.floor((spellMagic + t('Intelligence') + t('Willpower')) / 3), refresh: 'turn', note: 'No more Spell Pool dice than Sorcery dice in the test (SR3 p. 180).' });
  }
  if (canAstrallyProject(magicalChoice)) {
    pools.push({ label: 'Astral Combat Pool', value: Math.floor((t('Charisma') + t('Intelligence') + t('Willpower')) / 2), refresh: 'turn' });
  }
  if (n(character?.initiateGrade) > 0) {
    pools.push({ label: 'Astral Pool', value: n(character.initiateGrade), refresh: 'turn', note: 'Initiates: any test on the astral plane except Magical Skill Tests (MitS p. 58).' });
  }

  const deck = selectedDeck(character);
  let hacking = 0;
  if (deck) hacking = matrixStats(deck, { intelligence: naturalAttribute(character, 'Intelligence') }).hackingPool;
  if (isOtaku) hacking = Math.max(hacking, Math.floor((livingPersonaMPCP(character) + naturalAttribute(character, 'Intelligence')) / 3));
  if (hacking) hacking += n(character?.cyberAttributeBonuses?.Hacking_Pool);
  if (hacking) pools.push({ label: 'Hacking Pool', value: hacking, refresh: 'turn' });

  if (n(character?.cyberAttributeBonuses?.Task_Pool)) {
    pools.push({ label: 'Task Pool', value: n(character.cyberAttributeBonuses.Task_Pool), refresh: 'turn' });
  }
  const vcr = n(character?.cyberAttributeBonuses?.Vehicle_Control_Rig_Level);
  if (vcr > 0) {
    const vcrReaction = n(character?.cyberAttributeBonuses?.Vehicle_Control_Reaction) || vcr * 2;
    pools.push({ label: `Control Pool (VCR ${vcr})`, value: attributeReaction(character, drugBonuses) + vcrReaction, refresh: 'turn', note: 'Only for vehicles you are rigged into (SR3 p. 44).' });
  }
  const karma = n(character?.karmaPool) - n(character?.karmaPoolBurned);
  if (karma > 0) pools.push({ label: 'Karma Pool', value: karma, refresh: 'scene', note: 'Refreshes when the gamemaster says, roughly every scene and often once per game session; not each Combat Turn (SR3 p. 246).' });
  return pools;
}

// ── Karma Pool costs (SR3 p. 246) ──────────────────────────────────────
// Re-rolling failures or buying extra dice: 1 point, then 2 more, then 3 more...
export const incrementalKarmaCost = (nth) => nth; // cost of the nth re-roll / extra die
export const totalIncrementalCost = (count) => (count * (count + 1)) / 2;

// ── Robots (Rigger 3 p. 44) ──────────────────────────────────────────────
// Standard drones act in the rigger's Combat Phase, right after the rigger (SR3 p. 157). Robots
// (drones with a robotic pilot) roll their own Initiative when acting under their own control:
// Reaction = Pilot x 2, 1D6 + 1 die per level of Robotic Reflexes (R3 p. 121), at most 4D6.
export const isRobot = (drone) => /robotic pilot|robot-pilot/i.test(String(drone?.Notes ?? ''));

export function roboticReflexes(drone) {
  const fromNotes = String(drone?.Notes ?? '').match(/robotic reflexes\s*(\d+)/i);
  const fromMods = (drone?.vehicleMods ?? []).find((m) => /robotic reflexes/i.test(String(m?.name ?? m?.Name ?? '')));
  return Math.max(fromNotes ? parseInt(fromNotes[1], 10) : 0, n(fromMods?.rating ?? fromMods?.Rating ?? fromMods?.level));
}

export function robotInitiative(drone, pilot) {
  const p = n(pilot);
  return { reaction: p * 2, dice: Math.min(4, 1 + roboticReflexes(drone)) };
}
