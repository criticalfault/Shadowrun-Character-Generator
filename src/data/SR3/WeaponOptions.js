// Firearm design options — Cannon Companion pp. 74–77.
// "Unless otherwise noted, each option may be taken only once" (CC p. 74).
// Options with maxLevel > 1 are bought in levels; each level adds the listed
// dp/fcu/weight/conceal/rc/power again. A frame may cap the level lower
// (see Options in WeaponFrames.js).
// Ammo Loading, Firing Mode and Improved Ammo Capacity have special costing
// and are handled in src/utils/weaponDesign.js using the tables below.

export const AMMO_LOAD_LABELS = { b: "Break Action", c: "Clip", m: "Internal Magazine", cy: "Cylinder", belt: "Belt" };

// CC p. 74, Ammo Loading. The new method replaces the old one and the old
// method's points are returned (belt is in addition to the base load).
export const AMMO_LOADING = {
  belt: { dp: 10, conceal: 0 },
  b: { dp: -5, conceal: 1, ammoCap: 1 },
  c: { dp: 10, conceal: -1, ammoCap: 4 },
  cy: { dp: 8, conceal: -1, ammoCap: 4 },
  m: { dp: 5, conceal: 0, ammoCap: 4 },
};

// CC p. 75, Firing Mode. Each mode is bought individually; a dropped mode
// returns its points.
export const FIRING_MODE_COSTS = {
  SS: { dp: -5, fcu: 0, weight: 0 },
  SA: { dp: 5, fcu: 0, weight: 0 },
  BF: { dp: 100, fcu: -1, weight: 0.5 },
  FA: { dp: 120, fcu: -1, weight: 0.5 },
};

// CC p. 76, Improved Ammo Capacity (cylinder or internal magazine only).
export const IMPROVED_AMMO = { dpPerRound: 2, fcuPer2Rounds: -0.25, concealPer4Rounds: -1, maxTotal: { m: 10, cy: 7 } };

const WeaponOptions = {
  "Barrel Extension": {
    dp: 15, fcu: -0.5, weight: 0.25, conceal: -2, page: "CC p. 74",
    incompatibleWith: ["Barrel Reduction"],
    note: "Ranges +10%.",
  },
  "Barrel Reduction": {
    dp: 8, fcu: -0.5, weight: -0.25, conceal: 2, page: "CC p. 74",
    incompatibleWith: ["Barrel Extension"],
    note: "Ranges –10%. Shotguns with a shortened barrel cannot set choke above 6.",
  },
  "Bullpup Configuration": {
    dp: 25, fcu: -0.5, conceal: 2, rc: 1, page: "CC p. 74",
    incompatibleWith: ["Improved Concealability"],
  },
  "Ceramic Components": {
    dp: 20, fcu: -0.25, weight: -0.1, maxLevel: 3, page: "CC p. 74",
    note: "+2 Concealability per level vs. MAD systems; level 3 is undetectable by MAD.",
  },
  "Easy Breakdown": {
    dp: 40, fcu: -1, page: "CC p. 75",
    note: "Breaks down or reassembles in 3 Complex Actions; fits a large briefcase.",
  },
  "Flechette Only": {
    dp: 10, fcu: 0.5, page: "CC p. 75",
    note: "Fires flechette ammunition only (slivergun). Damage Level +1, marked (f) (SR3 p. 116).",
  },
  "Heavy Barrel": {
    dp: 25, fcu: -0.25, weight: 0.5, rc: 1, page: "CC p. 75–76",
  },
  "High-Velocity Capability": {
    dp: 100, fcu: -1.5, weight: 1, page: "CC p. 76",
    note: "6-round bursts (+6 recoil per burst); up to 18 rounds per Combat Phase; no barrel mounts.",
  },
  "Improved Ammo Capacity": {
    special: "rounds", page: "CC p. 76",
    note: "+2 DP per round; –.25 FCU per 2 rounds; –1 Concealability per 4 rounds. Max 10 (internal magazine) or 7 (cylinder).",
  },
  "Improved Concealability": {
    dp: 20, fcu: -0.25, conceal: 1, maxLevel: 2, page: "CC p. 76",
    incompatibleWith: ["Bullpup Configuration"],
  },
  "Improved FCU": {
    dp: 10, fcu: 0.25, maxLevel: 6, page: "CC p. 76",
  },
  "Increased Power": {
    dp: 80, fcu: -0.25, weight: 0.25, power: 1, maxLevel: 2, page: "CC p. 77",
  },
  "Melee Hardening": {
    dp: 15, fcu: -0.5, weight: 0.25, page: "CC p. 77",
    note: "+1 Power when used in melee combat.",
  },
  "Metahuman Design": {
    dp: 20, page: "CC p. 77", special: "metatype",
    note: "Other metatypes +2 TN; dwarf using a troll design (or vice versa) +4 TN.",
  },
  "Recoil Compensation": {
    dp: 70, fcu: -0.5, weight: 0.25, rc: 1, maxLevel: 2, page: "CC p. 77",
    note: "Max 1 level for pistols and tasers, 2 for larger weapons; +1 level for High-Velocity weapons.",
  },
  "Selectable Clip": {
    dp: 35, fcu: -0.5, weight: 0.1, conceal: -1, page: "CC p. 77–78",
    note: "Two clips; Simple Action to switch (Free Action if smartlinked).",
  },
  "Weight Decrease": {
    dp: 5, weight: -0.25, maxLevel: 16, page: "CC p. 78",
  },
};

export default WeaponOptions;
