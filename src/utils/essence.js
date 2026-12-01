// Essence and the Magic it allows.
// Cybereyes: Essence for eye cyberware is reduced by 0.5 when the eyes are replaced
// (an item with Replacement: true), matching the Cyberware tab and the sheet.

export const calcEssenceSpent = (cyberware = []) => {
  let spent = 0;
  let eyeSpent = 0;
  let replacedEyes = false;
  (cyberware ?? []).forEach((cyber) => {
    if (cyber?.Replacement === true) replacedEyes = true;
    const cost = parseFloat(cyber?.EssCost) || 0;
    if (cyber?.Type === 'EYES' && !Object.prototype.hasOwnProperty.call(cyber, 'Replacement')) {
      eyeSpent += cost;
    } else {
      spent += cost;
    }
  });
  spent += replacedEyes ? Math.max(0, eyeSpent - 0.5) : eyeSpent;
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

export const effectiveMagic = (magic, bioIndex = 0) =>
  Math.max(0, Math.floor(Number(((parseFloat(magic) || 0) - (parseFloat(bioIndex) || 0)).toFixed(2))));
