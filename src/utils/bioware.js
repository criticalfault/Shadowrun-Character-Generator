// Bioware rules from Man & Machine: Cyberware (pp. 77-79).
// Everything here is derived from the character's bioware, cyberware and adept powers.
import { calcEssence, calcBioIndex } from './essence';
import BiowareData from '../data/SR3/Bioware.json';
import { parseAvailability, CHARGEN_MAX_AVAILABILITY } from './cyberware';

export const MAX_BIO_INDEX = 9;

const up = (n) => Math.ceil(Number(n.toFixed(2)));

// "Damage Comp.[3]" -> "damage comp", "Adrenal Pump [1](trig)" -> "adrenal pump"
export const baseImplantName = (name) =>
  String(name ?? '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[.\s]+$/g, '')
    .trim()
    .toLowerCase();

const names = (list) => (list ?? []).map((x) => x?.Name ?? '');
const hasName = (list, re) => names(list).some((n) => re.test(n));

// Rough count of limbs replaced by cyberlimbs (pairs count as two).
export const countCyberlimbs = (cyberware = []) =>
  (cyberware ?? [])
    .filter((c) => c?.Type === 'CYBERLIMBS')
    .filter((c) => /arm|leg/i.test(c.Name) && !/cover|booster|holster|gyromount|spyke|quickness|str enh/i.test(c.Name))
    .reduce((n, c) => n + (/pair/i.test(c.Name) ? 2 : 1), 0);

// ── Drawbacks (p. 77-78) ────────────────────────────────────────────────
export const getBiowareDrawbacks = (character = {}) => {
  const bioIndex = calcBioIndex(character.bioware);
  const essence = calcEssence(character.cyberware);
  const essenceIndex = Number((essence + 3).toFixed(2));
  const excess = Math.max(0, Number((bioIndex - essenceIndex).toFixed(2)));
  const excessive = bioIndex > 0 && bioIndex >= essenceIndex;

  return {
    bioIndex,
    essenceIndex,
    overMax: bioIndex > MAX_BIO_INDEX,
    // Lesser Immunity: +1 Power per 2 points (or part) of Bio Index
    diseasePowerBonus: bioIndex > 0 ? up(bioIndex / 2) : 0,
    // Longer Healing: half Bio Index (round up) as a TN modifier on healing tests
    healingTnModifier: bioIndex > 0 ? up(bioIndex / 2) : 0,
    excessive,
    excess,
    // Easier to Die: -1 Physical Overflow per point (or part) Bio Index exceeds Essence Index
    overflowReduction: excess > 0 ? up(excess) : 0,
    // Excessive Lesser Immunity / Longer Healing: -1 die per 2 points (or part) of excess
    resistanceDiceLost: excess > 0 ? up(excess / 2) : 0,
    healingDiceLost: excess > 0 ? up(excess / 2) : 0,
    // System Overstress: Bio Index greater than Essence Index
    systemOverstress: bioIndex > essenceIndex,
  };
};

// ── Compatibility (p. 78-79) ────────────────────────────────────────────
const EYES = (cyberware) => (cyberware ?? []).some((c) => c?.Type === 'EYES');
const BIO_VS_CYBER = [
  { bio: /^adrenal pump/i, cyber: /move-by-wire/i, other: 'move-by-wire' },
  { bio: /^cat'?s eyes/i, cyberCheck: EYES, other: 'cybereyes or retinal modifications' },
  { bio: /^(chloroplast skin|sensitive skin)/i, cyber: /dermal (plating|sheath)/i, other: 'dermal plating or dermal sheathing' },
  { bio: /^skin pigmentation/i, cyber: /dermal sheath/i, other: 'dermal sheathing' },
  { bio: /^digestive expansion/i, cyber: /ingested toxin/i, other: 'the ingested toxin filter' },
  { bio: /^extended volume/i, cyber: /internal air tank/i, other: 'an internal air tank' },
  { bio: /^muscle (augmentation|toner)/i, cyber: /muscle replac/i, other: 'muscle replacement' },
  { bio: /^nictitating membranes/i, cyberCheck: EYES, other: 'cybereyes or flare compensation' },
  { bio: /^orthoskin/i, cyber: /dermal (plating|sheath)/i, other: 'dermal plating or dermal sheathing' },
  { bio: /^reflex rec/i, cyber: /skillwire/i, other: 'skillwires' },
  { bio: /^suprathyroid/i, cyber: /move-by-wire/i, other: 'move-by-wire' },
  { bio: /^synaptic accel/i, cyber: /wired reflexes|move-by-wire/i, other: 'wired reflexes or move-by-wire' },
  { bio: /^tracheal filter/i, cyber: /filter: air|cybergill/i, other: 'an air filtration system or cybergill' },
];

const firstMatch = (list, re) => names(list).find((n) => re.test(n));

// Returns [{ level: 'error' | 'warning' | 'info', text }]
export const getBiowareWarnings = (character = {}) => {
  const bioware = character.bioware ?? [];
  const cyberware = character.cyberware ?? [];
  const powers = character.powers ?? [];
  const out = [];
  if (bioware.length === 0) return out;

  // Only one of each implant (p. 77)
  const seen = {};
  bioware.forEach((b) => {
    const key = baseImplantName(b.Name);
    // Reflex recorders are bought once per skill
    if (!key || /^reflex rec/.test(key)) return;
    seen[key] = (seen[key] ?? 0) + 1;
  });
  Object.entries(seen).filter(([, n]) => n > 1).forEach(([key]) => {
    const name = bioware.find((b) => baseImplantName(b.Name) === key).Name.replace(/\s*\[[^\]]*\].*$/, '');
    out.push({ level: 'error', text: `${name} is installed ${seen[key]} times; a bioware implant can only be installed once.` });
  });

  // Bioware vs cyberware
  BIO_VS_CYBER.forEach((rule) => {
    const bio = firstMatch(bioware, rule.bio);
    if (!bio) return;
    const clash = rule.cyberCheck ? rule.cyberCheck(cyberware) : hasName(cyberware, rule.cyber);
    if (clash) out.push({ level: 'error', text: `${bio} is not compatible with ${rule.other}.` });
  });

  // Cyberlimb interactions
  const limbs = countCyberlimbs(cyberware);
  const articulation = firstMatch(bioware, /^enhanced articulation/i);
  if (articulation && limbs > 2) {
    out.push({ level: 'warning', text: `${articulation}: all bonuses are lost with more than two cyberlimbs (${limbs} found).` });
  } else if (articulation && hasName(cyberware, /^quickness/i)) {
    out.push({ level: 'warning', text: `${articulation}: the Reaction gain is lost with Quickness-enhanced cyberlimbs.` });
  } else if (articulation && limbs > 0) {
    out.push({ level: 'info', text: `${articulation} can't be built into a cyberlimb.` });
  }
  const muscle = firstMatch(bioware, /^muscle (augmentation|toner)/i);
  if (muscle && limbs > 0) out.push({ level: 'warning', text: `${muscle} can't be installed in cyberlimbs; its effects are reduced (Cyberware Compatibility, p. 32).` });
  const ortho = firstMatch(bioware, /^orthoskin/i);
  if (ortho && limbs > 0) out.push({ level: 'warning', text: `${ortho} can't be implanted on cyberlimbs; its effectiveness may be reduced (p. 33).` });

  // Skillsofts
  const mnemonic = firstMatch(bioware, /^mnemonic enhanc/i);
  if (mnemonic && hasName(cyberware, /skillwire/i)) out.push({ level: 'info', text: `${mnemonic} bonuses don't apply to skills from skillsofts.` });

  // Adept powers (Bioware and Magic Effects, p. 79)
  const painPower = firstMatch(powers, /^pain resistance/i);
  const painBio = firstMatch(bioware, /^(pain editor|damage comp)/i);
  if (painPower && painBio) out.push({ level: 'error', text: `The Pain Resistance power is not compatible with ${painBio}.` });
  const damper = firstMatch(bioware, /^trauma damper/i);
  if (painPower && damper) out.push({ level: 'info', text: `${damper} only affects damage that Pain Resistance doesn't nullify.` });
  const reflexPower = firstMatch(powers, /reflexes/i);
  const reflexBio = firstMatch(bioware, /^(synaptic accel|adrenal pump)/i);
  if (reflexPower && reflexBio) out.push({ level: 'warning', text: `${reflexBio} and ${reflexPower}: only the highest Reaction/Initiative bonus applies.` });
  const arrester = firstMatch(bioware, /^metabolic arrest/i);
  if (arrester && hasName(powers, /^suspended state/i)) out.push({ level: 'info', text: `${arrester} and Suspended State don't stack; only the strongest effect applies.` });

  return out;
};

// ── Checks when adding an implant ──────────────────────────────────────
// Acquiring basic bioware as cultured (M&M p. 77 box): Cost x4, Bio Index x.75,
// Availability +2 / time x5. Items in the Cultured Bioware section already include this.
export const CULTURED_COST_MULTIPLIER = 4;
export const CULTURED_INDEX_MULTIPLIER = 0.75;
export const CULTURED_AVAILABILITY_MOD = 2;
export const CULTURED_TIME_MULTIPLIER = 5; // "+2/x5" (M&M p. 77 box; ruling: Dean, 2026-12-18)
// Used bioware (M&M p. 77): 60% of the cost, 1 permanent Stress point, basic only.
export const USED_BIOWARE_COST_MULTIPLIER = 0.6;
export const USED_BIOWARE_STRESS = 1;

// Can this item be bought as cultured? Not the Cultured section (already cultured),
// not nanoware/genetech, and not the basic tailored pheromones, which have their own
// cultured entries with the doubled benefit (M&M p. 70).
export const culturedAllowed = (item, category) =>
  ['STANDARD', 'COSMETIC'].includes(category) && !/^tailored pherom/i.test(String(item?.Name ?? ''));

// Used bioware: basic grade only (M&M p. 77).
export const usedBiowareAllowed = (category, grade = 'standard') =>
  ['STANDARD', 'COSMETIC'].includes(category) && grade !== 'cultured';

export const biowareAvailability = (availability, grade = 'standard') => {
  const n = parseAvailability(availability);
  if (n === null) return null;
  return grade === 'cultured' ? n + CULTURED_AVAILABILITY_MOD : n;
};

// Full availability text for a grade, e.g. "6/6 days" as cultured -> "8/30 days".
// Cloning time is extra (M&M p. 77).
export const biowareAvailabilityText = (availability, grade = 'standard') => {
  const text = String(availability ?? '');
  if (grade !== 'cultured') return text;
  const m = text.match(/^\s*(\d+)\s*\/\s*(\d+(?:\.\d+)?)(\s*)(.*)$/);
  if (!m) return text;
  const rating = parseInt(m[1], 10) + CULTURED_AVAILABILITY_MOD;
  const time = Math.round(parseFloat(m[2]) * CULTURED_TIME_MULTIPLIER * 100) / 100;
  return `${rating}/${time}${m[3]}${m[4]}`;
};

// Bioware that clashes with other bioware (M&M pp. 69, 76).
const BIO_VS_BIO = [
  { a: /^suprathyroid/i, b: /^metabolic arrest/i },
  { a: /^skin pigmentation/i, b: /^chloroplast skin/i },
];

// Implants whose level is capped at half the unaugmented Body, rounded down (M&M pp. 68, 72).
const BODY_CAPPED = /^(pathogenic def|tracheal filter)/i;
export const implantLevel = (name) => {
  const m = String(name ?? '').match(/\[(\d+)\]/);
  return m ? parseInt(m[1], 10) : null;
};

// Problems that stop `item` being added. Returns a list of messages (empty = OK).
export const biowareAddProblems = (item, {
  bioware = [], cyberware = [], chargen = false, enforceAvailability = true,
  grade = 'standard', unaugmentedBody = null, edition = 'SR3',
} = {}) => {
  const problems = [];
  const name = String(item?.Name ?? '');
  const key = baseImplantName(name);

  // Only one of each implant (p. 77); reflex recorders are bought once per skill
  if (key && !/^reflex rec/.test(key) && (bioware ?? []).some((b) => baseImplantName(b?.Name) === key)) {
    problems.push(`${name.replace(/\s*\[[^\]]*\].*$/, '')} is already installed; a bioware implant can only be installed once (M&M p. 77).`);
  }

  if (edition !== 'SR3') return problems;

  BIO_VS_CYBER.forEach((rule) => {
    if (!rule.bio.test(name)) return;
    const clash = rule.cyberCheck ? rule.cyberCheck(cyberware) : hasName(cyberware, rule.cyber);
    if (clash) problems.push(`${name} is not compatible with ${rule.other} (M&M p. 79).`);
  });
  BIO_VS_BIO.forEach(({ a, b }) => {
    const other = a.test(name) ? firstMatch(bioware, b) : b.test(name) ? firstMatch(bioware, a) : null;
    if (other) problems.push(`${name} is not compatible with ${other} (M&M pp. 69, 76).`);
  });

  if (BODY_CAPPED.test(name) && unaugmentedBody !== null && unaugmentedBody !== undefined) {
    const level = implantLevel(name);
    const max = Math.floor((parseInt(unaugmentedBody, 10) || 0) / 2);
    if (level !== null && level > max) {
      problems.push(`${name}: the highest level allowed is half the unaugmented Body, rounded down (${max}) (M&M pp. 68, 72).`);
    }
  }

  if (chargen && enforceAvailability) {
    const avail = biowareAvailability(item?.Availability, grade);
    if (avail !== null && avail > CHARGEN_MAX_AVAILABILITY) {
      problems.push(`Availability ${avail} is over ${CHARGEN_MAX_AVAILABILITY}, the limit for gear bought at character creation (SR3 p. 60).`);
    }
  }
  return problems;
};

// ── Stress (pp. 124-128) ───────────────────────────────────────────────
// Stress Points are tracked per implant as `StressPoints`; `StressFailed` marks a failed
// Stress Test (the implant is then at Deadly). Per-item side effects can be added to the
// data as `StressEffects: { Light, Moderate, Serious, Deadly }`; they are cumulative.
export const STRESS_LEVELS = ['Light', 'Moderate', 'Serious', 'Deadly'];

// Stress Level Table: 1-2 Light, 3-5 Moderate, 6-9 Serious, 10+ Deadly
export const stressLevelForPoints = (points) => {
  const p = parseInt(points, 10) || 0;
  if (p >= 10) return 'Deadly';
  if (p >= 6) return 'Serious';
  if (p >= 3) return 'Moderate';
  if (p >= 1) return 'Light';
  return null;
};

const levelRank = (level) => (level ? STRESS_LEVELS.indexOf(level) : -1);
const worse = (a, b) => (levelRank(a) >= levelRank(b) ? a : b);

// Level an implant is at, counting a failed test and System Overstress (Light minimum)
export const effectiveStressLevel = (item, systemOverstress = false) => {
  let level = stressLevelForPoints(item?.StressPoints);
  if (item?.StressFailed) level = 'Deadly';
  if (systemOverstress) level = worse(level, 'Light');
  return level;
};

// Imported, not loaded at runtime: the browser build has no CommonJS loader.
const loadBiowareData = () => BiowareData;

let cosmeticNames = null;
const isCosmetic = (item) => {
  if (item?.Category) return item.Category === 'COSMETIC';
  if (!cosmeticNames) cosmeticNames = new Set((loadBiowareData().COSMETIC ?? []).map((x) => x.Name));
  return cosmeticNames.has(item?.Name);
};

// Stress effects from the bioware data, by item name. Characters keep a copy of each item
// from when it was added, so effects added to the data later are found this way.
let effectsByName = null;
export const dataStressEffects = (name) => {
  if (!effectsByName) {
    effectsByName = {};
    Object.values(loadBiowareData()).forEach((list) => (list ?? []).forEach((x) => {
      if (x?.StressEffects && !effectsByName[x.Name]) effectsByName[x.Name] = x.StressEffects;
    }));
  }
  return effectsByName[name] ?? null;
};

// Stress Dice Table: cosmetic 1, basic 2, cultured 4
export const stressTestDice = (item) => {
  if (item?.Grade === 'cultured' || item?.Type === 'c' || item?.Category === 'CULTURED') return 4;
  if (isCosmetic(item)) return 1;
  return 2;
};

export const COSMETIC_STRESS_NOTE =
  'Gamemasters are encouraged to create unusual side effects when cosmetic bioware becomes stressed.';

// Effects that apply at this level (cumulative), from the item's StressEffects data.
// Cosmetic bioware has no set effects per level, only the gamemaster note.
export const stressEffectsFor = (item, level) => {
  if (!level) return [];
  const effects = item?.StressEffects ?? dataStressEffects(item?.Name) ?? {};
  if (Object.keys(effects).length === 0 && isCosmetic(item)) return [{ level, text: COSMETIC_STRESS_NOTE }];
  return STRESS_LEVELS.slice(0, levelRank(level) + 1)
    .filter((l) => effects[l])
    .map((l) => ({ level: l, text: effects[l] }));
};
