// SR3 magic rules used by the Magic tab (and the Cyberware tab for Improved Reflexes).
// Sources: Shadowrun, Third Edition (SR3), Magic in the Shadows (MitS), Shadowrun Companion (SRComp).

// ── Limited spells (SR3 p. 180) ─────────────────────────────────────────
// A fetish (-1) or exclusive (-2) limit reduces either the spell's Force for Drain or its
// Spell Point / Karma cost, chosen when the spell is learned. A spell can have both limits.
export const limitModifier = (spell) => (spell?.Fetish ? 1 : 0) + (spell?.Exclusive ? 2 : 0);

// Old saves have no LimitOn; they were bought at full cost, so treat them as Drain limits.
export const spellPointCost = (spell) => {
  const force = parseInt(spell?.Rating, 10) || 0;
  return spell?.LimitOn === 'cost' ? force - limitModifier(spell) : force;
};

export const drainForce = (spell) => {
  const force = parseInt(spell?.Rating, 10) || 0;
  return spell?.LimitOn === 'cost' ? force : force - limitModifier(spell);
};

// The book gives no minimum, so the app won't let a limit take a spell's cost to 0 or below.
export const canLimitCost = (force, spell) => (parseInt(force, 10) || 0) - limitModifier(spell) >= 1;

// ── Weapon foci (SR3 pp. 190, 288) ──────────────────────────────────────
export const weaponFocusCost = (reach, force) => (reach + 1) * 100000 + force * 90000;
export const weaponFocusKarma = (reach, force) => (3 + reach) * force;

export const weaponFoci = () => {
  const list = [];
  [0, 1, 2].forEach((reach) => {
    for (let force = 1; force <= 6; force += 1) {
      list.push({
        Name: `Weapon Focus (Reach ${reach}) lvl ${force}`,
        NeedsExtra: true,
        Rating: force,
        Cost: weaponFocusCost(reach, force),
        Force: force,
        KarmaCost: weaponFocusKarma(reach, force),
        Reach: reach,
      });
    }
  });
  return list;
};

// ── Magician adepts (MitS p. 22) ─────────────────────────────────────────
// Levels of Magical Power are the effective Magic Attribute for Sorcery and Conjuring, and
// each level gives 6 Spell Points during character creation only.
export const SPELL_POINTS_PER_MAGICAL_POWER = 6;
export const isMagicalPower = (power) => /^Magical Power/i.test(String(power?.Name ?? ''));
export const magicalPowerLevel = (powers = []) =>
  (powers ?? []).filter(isMagicalPower).reduce((sum, p) => sum + (parseInt(p.Rating, 10) || 1), 0);

// ── Adept power conflicts ───────────────────────────────────────────────
const REACTION_OR_INITIATIVE = /[+-]\d+(RCT|INI|NCT|NNI)\b/;
export const augmentsReactionOrInitiative = (implants = []) =>
  (implants ?? []).filter((c) => REACTION_OR_INITIATIVE.test(String(c?.Mods ?? '')));

const isImprovedReflexes = (power) => /^Imp\.? Reflexes/i.test(String(power?.Name ?? ''));
const isCombatSense = (power) => /^Combat Sense/i.test(String(power?.Name ?? ''));

export const IMPROVED_REFLEXES_MSG = 'Improved Reflexes can\'t be combined with technological or other magical increases to Reaction or Initiative (SR3 p. 169).';

// Problems with adding an adept power, given the rest of the character.
export const adeptPowerProblem = (power, { cyberware = [], bioware = [], edges = [] } = {}) => {
  if (isImprovedReflexes(power)) {
    const tech = augmentsReactionOrInitiative([...(cyberware ?? []), ...(bioware ?? [])]);
    if (tech.length) return `${IMPROVED_REFLEXES_MSG} The character has ${tech.map((c) => c.Name).join(', ')}.`;
  }
  if (isCombatSense(power) && (edges ?? []).some((e) => e?.id === 'lightning-reflexes')) {
    return 'Combat Sense isn\'t compatible with the Lightning Reflexes Edge (SRComp p. 20).';
  }
  return null;
};

// The other direction, for the Cyberware tab.
export const hasImprovedReflexes = (powers = []) => (powers ?? []).some(isImprovedReflexes);
