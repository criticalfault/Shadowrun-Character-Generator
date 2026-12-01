// Helpers for foci that hold a sustained spell during play:
//   SR3 — Sustaining Spell Focus (holds one sustained spell of Force <= focus Force;
//         a spell known at a higher Force is simply cast at the focus's Force)
//   SR2 — Spell Lock
// The chosen spell is stored on the focus as `SustainedSpell` (the spell's Name) and the
// Force it is held at as `SustainedForce`.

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

// Force the spell is held at: its known Force, cast down to the focus's Force if higher.
// Returns null when the spell's Force isn't a number.
export const heldForce = (focus, spell) => {
  const known = parseInt(spell?.Rating, 10);
  if (Number.isNaN(known)) return null;
  const limit = holderForceLimit(focus);
  return limit != null && known > limit ? limit : known;
};

// Map of spell Name -> [{ name, force }] for the foci currently holding it.
export const fociHoldingSpells = (foci) => {
  const map = {};
  (foci ?? []).forEach((f) => {
    if (isSpellHolder(f) && f.SustainedSpell) {
      (map[f.SustainedSpell] ??= []).push({ name: f.Name, force: f.SustainedForce ?? null });
    }
  });
  return map;
};
