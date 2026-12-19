// Attribute mods on cyberware and bioware, e.g. "+1RCK,+2RTR".
// Shared by the Cyberware tab (which stores the totals) and the SR3 natural-attribute rules.

// Mod code -> character field. The R-prefixed codes are the same attributes.
export const MOD_CODES = {
  BOD: 'Body',
  ROD: 'Body',
  STR: 'Strength',
  RTR: 'Strength',
  QCK: 'Quickness',
  RCK: 'Quickness',
  INT: 'Intelligence',
  RNT: 'Intelligence',
  CHA: 'Charisma',
  WIL: 'Willpower',
  RCT: 'Reaction',
  NCT: 'Reaction',
  INI: 'Initative',
  NNI: 'Initative',
  IMP: 'Impact',
  BAL: 'Ballastic',
  TAS: 'Task_Pool',
  HAC: 'Hacking_Pool',
  VNI: 'Vehicle_Initative',
  VCT: 'Vehicle_Control_Reaction',
  VCR: 'Vehicle_Control_Rig_Level',
};

// ["+1RCK", "+2RTR"] -> [{ Quickness: 1 }, { Strength: 2 }]
export function parseMods(mods = []) {
  return mods.map((mod) => {
    const matches = String(mod).match(/([+-])(\d+)([A-Z]\w+)/);
    if (!matches) return null;
    const [, sign, amount, code] = matches;
    const attribute = MOD_CODES[code] || code;
    const value = sign === '-' ? -parseInt(amount, 10) : parseInt(amount, 10);
    return { [attribute]: value };
  }).filter((mod) => mod !== null);
}

// Totals of every mod on a list of implants: { Quickness: 1, Strength: 2, ... }
export function sumImplantMods(implants = []) {
  const totals = {};
  (implants ?? []).forEach((implant) => {
    if (!implant?.Mods) return;
    parseMods(String(implant.Mods).split(',')).forEach((mod) => {
      const [attribute, value] = Object.entries(mod)[0];
      totals[attribute] = (totals[attribute] ?? 0) + value;
    });
  });
  return totals;
}

// Bioware Attribute bonuses are natural and unaugmented: they count as changes to the
// character's base Attributes (M&M p. 77). Only Attributes: Initiative dice, armor and
// pool dice from bioware stay augmentations.
export const NATURAL_BIOWARE_ATTRIBUTES = ['Body', 'Quickness', 'Strength', 'Charisma', 'Intelligence', 'Willpower', 'Reaction'];

export function biowareAttributeBonuses(bioware = []) {
  const totals = sumImplantMods(bioware);
  const out = {};
  NATURAL_BIOWARE_ATTRIBUTES.forEach((attr) => { out[attr] = totals[attr] ?? 0; });
  return out;
}

// SR3 only (SR2 gets its own pass). The Cyberware tab still stores bioware in
// cyberAttributeBonuses, so totals are unchanged; callers use this to move it to the natural side.
export function biowareNaturalBonus(character, attr) {
  if (character?.Edition === 'SR2') return 0;
  return biowareAttributeBonuses(character?.bioware)[attr] ?? 0;
}
