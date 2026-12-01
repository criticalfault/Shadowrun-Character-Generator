// Helpers for foci that hold a sustained spell during play:
//   SR3 — Sustaining Spell Focus (holds one sustained spell of Force <= focus Force)
//   SR2 — Spell Lock
// The chosen spell is stored on the focus as `SustainedSpell` (the spell's Name).

export const isSpellHolder = (focus) =>
  /^sustaining spell focus/i.test(focus?.Name ?? '') || /^spell lock/i.test(focus?.Name ?? '');

// Highest spell Force the focus can hold, or null when there is no limit to enforce.
export const holderForceLimit = (focus) => {
  if (!/^sustaining spell focus/i.test(focus?.Name ?? '')) return null;
  const force = parseInt(focus.Force ?? focus.Rating, 10);
  return Number.isNaN(force) ? null : force;
};

export const isSustainedSpell = (spell) => String(spell?.Duration ?? '').trim().toUpperCase() === 'S';

export const sustainedSpells = (spells) => (spells ?? []).filter(isSustainedSpell);

// Why a spell can't go in this focus, or null if it can.
export const spellBlockReason = (focus, spell) => {
  const limit = holderForceLimit(focus);
  const force = parseInt(spell?.Rating, 10);
  if (limit != null && !Number.isNaN(force) && force > limit) return `Force ${force} > focus Force ${limit}`;
  return null;
};

// Map of spell Name -> names of the foci currently holding it.
export const fociHoldingSpells = (foci) => {
  const map = {};
  (foci ?? []).forEach((f) => {
    if (isSpellHolder(f) && f.SustainedSpell) {
      (map[f.SustainedSpell] ??= []).push(f.Name);
    }
  });
  return map;
};
