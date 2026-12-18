// Essence and the Magic it allows.
// Cybereyes and cyberears each hold up to .5 Essence of accessories with no further Essence
// loss (SR3 p. 299). The replacement eyes or ears carry Replacement: true; accessories of the
// same type have no Replacement field. Items with Replacement: false (e.g. independent
// cybereyes) are neither accessories nor a replacement.

export const FREE_ACCESSORY_ESSENCE = 0.5;
const ACCESSORY_TYPES = ['EYES', 'EARS'];

// Characters saved before cyberears were marked as replacements still get the allowance.
const isReplacement = (cyber) =>
  cyber?.Replacement === true || (cyber?.Type === 'EARS' && /^ears cyber repl/i.test(String(cyber?.Name ?? '')));

export const calcEssenceSpent = (cyberware = []) => {
  let spent = 0;
  const pool = { EYES: 0, EARS: 0 };
  const replaced = { EYES: false, EARS: false };
  (cyberware ?? []).forEach((cyber) => {
    const cost = parseFloat(cyber?.EssCost) || 0;
    const type = ACCESSORY_TYPES.includes(cyber?.Type) ? cyber.Type : null;
    if (isReplacement(cyber)) {
      replaced[type ?? 'EYES'] = true; // old saves may lack Type on the cybereyes
      spent += cost;
    } else if (type && !Object.prototype.hasOwnProperty.call(cyber, 'Replacement')) {
      pool[type] += cost;
    } else {
      spent += cost;
    }
  });
  ACCESSORY_TYPES.forEach((type) => {
    spent += replaced[type] ? Math.max(0, pool[type] - FREE_ACCESSORY_ESSENCE) : pool[type];
  });
  return Number(spent.toFixed(2));
};

export const calcEssence = (cyberware = [], baseEssence = 6) =>
  Number((baseEssence - calcEssenceSpent(cyberware)).toFixed(2));

// Magic for an awakened character before finalization: Essence rounded down, max 6, min 0.
export const magicFromEssence = (essence, maxMagic = 6) =>
  Math.max(0, Math.min(maxMagic, Math.floor(Number(essence.toFixed(2)))));

// Otaku and mundanes have no Magic attribute to adjust.
export const isAwakened = (magicalChoice) =>
  !!magicalChoice && !['none', 'otaku'].includes(String(magicalChoice).trim().toLowerCase());

// Bioware and the Awakened: an Awakened character's
// Magic Rating is treated as Magic minus Bio Index, rounded down. Magic itself isn't lost;
// this "effective Magic" is used for power points, Drain, power levels and other Magic checks.
export const calcBioIndex = (bioware = []) =>
  Number((bioware ?? []).reduce((sum, bio) => sum + (parseFloat(bio?.BioIndex) || 0), 0).toFixed(2));

// Magic lost to bioware. SR3 (M&M p. 78 as corrected by the M&M errata): Magic is reduced by Bio Index ÷ 2,
// combined with Essence loss before rounding down, so the loss is floor(Essence) − floor(Essence − Bio Index ÷ 2).
// Example from the errata: Essence 5.8, Bio Index 1 → Magic 5; Bio Index 2 → Magic 4.
// Without an Essence value, it falls back to Bio Index ÷ 2, rounded down.
export const bioMagicLoss = (bioIndex = 0, essence) => {
  const half = (parseFloat(bioIndex) || 0) / 2;
  if (!half) return 0;
  const e = parseFloat(essence);
  if (!Number.isFinite(e)) return Math.floor(half);
  return Math.max(0, Math.floor(e) - Math.floor(Number((e - half).toFixed(2))));
};

// Magic Rating in play after bioware. SR2 keeps the old rule (Magic − Bio Index) until the SR2 pass.
export const effectiveMagic = (magic, bioIndex = 0, { essence, edition = 'SR3' } = {}) => {
  const m = parseFloat(magic) || 0;
  if (edition !== 'SR3') return Math.max(0, Math.floor(Number((m - (parseFloat(bioIndex) || 0)).toFixed(2))));
  return Math.max(0, Math.floor(m) - bioMagicLoss(bioIndex, essence));
};
