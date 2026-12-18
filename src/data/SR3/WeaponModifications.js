// Firearm modifications — Cannon Companion pp. 80–84 (Firearm Customization).
// No modification may be installed more than once on a gun. What limits a gun is
// space (CC p. 80): one item per mount location (barrel, top, under), and the
// total FCU used cannot exceed the frame's FCU.
//
// Fields:
//   mount      mount locations the item can use; [] = no mount (Mount: None)
//   fcu        FCU used; fcuR = true means "(r)": FCU is used only when the
//              item is permanently built in instead of attached to a mount
//   dp         design points; dpPerRound (Extended Clip) and dpFrameMultiplier
//              (internal smartguns: × frame base DPV) are special costs
//   conceal    Concealability change, from the accessory's entry in the
//              accessory tables (SR3 pp. 281–282; CC pp. 33–35) where listed
//   classes    frame classes allowed (omit = any); excludeClasses = not allowed
//
//   customizeOnly  can be added to an existing gun but not included in a new
//              design: Full-Auto and Sawed-Off Shotgun Barrel (CC p. 78)
//   modeChange / power  changes to the gun's firing modes or Power

export const IMAGING_TYPES = {
  "Flashlight": { dp: 25, conceal: -1 },
  "Gun Cam": { dp: 400, conceal: -1 },
  "Low-light": { dp: 300, conceal: -2 },
  "Magnification 1": { dp: 100, conceal: -1 },
  "Magnification 2": { dp: 160, conceal: -1 },
  "Magnification 3": { dp: 240, conceal: -1 },
  "Thermographic": { dp: 300, conceal: -2 },
};

const SMARTGUNS = [
  "Smartgun System (Internal)", "Smartgun System 2 (Internal)",
  "Smartgun System (External)", "Smartgun System 2 (External)",
];
const RIFLE_SIZED = ["shotgun", "rifle", "mg", "cannon"];

const WeaponModifications = {
  // ── Cosmetic (CC p. 80) ──
  "Custom Finish": {
    category: "Cosmetic", skill: "(Weapon) B/R", tn: 4, hours: 24, mount: [],
    tools: "Kit (Shop for gold/silver/nickel/chrome frame)", weight: 0, fcu: 0, dp: 20,
    incompatibleOptions: ["Ceramic Components"], page: "CC p. 80",
  },
  "Embossing/Engraving": {
    category: "Cosmetic", skill: "(Weapon) B/R", tn: 4, hours: 12, mount: [],
    tools: "Kit", weight: 0, fcu: 0, dp: 20, page: "CC p. 80",
  },

  // ── Internal accessories (CC pp. 80–81) ──
  "Gas Vent II": {
    category: "Internal", skill: "(Weapon) B/R", tn: 5, hours: 24, mount: ["Barrel"],
    tools: "Shop", weight: 0.5, fcu: -0.5, dp: 90, rc: 2, conceal: -1, page: "CC p. 80; SR3 p. 280",
  },
  "Gas Vent III": {
    category: "Internal", skill: "(Weapon) B/R", tn: 5, hours: 24, mount: ["Barrel"],
    tools: "Shop", weight: 0.75, fcu: -0.75, dp: 140, rc: 3, conceal: -2, page: "CC p. 80; SR3 p. 280",
  },
  "Gas Vent IV": {
    category: "Internal", skill: "(Weapon) B/R", tn: 5, hours: 24, mount: ["Barrel"],
    tools: "Shop", weight: 0.75, fcu: -1, dp: 200, rc: 4, conceal: -2, page: "CC pp. 34, 80",
    note: "Cannot be removed once installed.",
  },
  "Safe Target System": {
    category: "Internal", skill: "Electronics B/R, (Weapon) B/R", tn: 5, hours: 18, mount: [],
    tools: "Shop", weight: 1, fcu: -0.25, dp: 40, conceal: -1, page: "CC pp. 33, 81",
  },
  "Secondary Weapon": {
    category: "Internal", skill: "(Weapon) B/R", tn: 8, hours: 48, mount: [],
    tools: "Shop", weight: 0.5, fcu: -0.75, dp: 450, requiresMods: ["Biometric Safety"], page: "CC p. 81",
    note: "Handle spikes (6M), electroshock (6S Stun) or chemical release (1 dose, 1 m). Resisted with Body only.",
  },
  "Smartgun System (Internal)": {
    category: "Internal", skill: "Electronics B/R, (Weapon) B/R", tn: 5, hours: 24, mount: [],
    tools: "Shop", weight: 0.5, fcu: -0.5, dpFrameMultiplier: 1, page: "CC p. 81",
    incompatibleWith: ["Smartgun System 2 (Internal)"],
    note: "–2 TN with smart goggles or smartlink. DP = frame's base DPV.",
  },
  "Smartgun System 2 (Internal)": {
    category: "Internal", skill: "Electronics B/R, (Weapon) B/R", tn: 5, hours: 24, mount: [],
    tools: "Shop", weight: 0.25, fcu: -0.5, dpFrameMultiplier: 1.5, page: "CC p. 81; M&M p. 31",
    incompatibleWith: ["Smartgun System (Internal)"],
    note: "Smartlink-2. DP = 1.5 × frame's base DPV.",
  },
  "Voice Activation": {
    category: "Internal", skill: "Electronics B/R", tn: 6, hours: 24, mount: [],
    tools: "Shop", weight: 0.1, fcu: -0.25, dp: 50,
    requiresAnyMods: ["Smartgun System (Internal)", "Smartgun System 2 (Internal)"], page: "CC p. 81",
    note: "Effects at gamemaster's discretion.",
  },

  // ── Physical (CC pp. 81–84) ──
  "Biometric Safety": {
    category: "Physical", skill: "(Weapon) B/R", tn: 6, hours: 24, mount: [],
    tools: "Shop", weight: 0.1, fcu: -0.25, dp: 450, page: "CC pp. 32, 81",
  },
  "Bipod": {
    category: "Physical", skill: "(Weapon) B/R", tn: 3, hours: 8, mount: ["Under"],
    tools: "Kit", weight: 2, fcu: 0, dp: 80, rc: 2, excludeClasses: ["smg"], page: "CC p. 81",
    note: "RC only when extended (Simple Action).",
  },
  "Extended Clip": {
    category: "Physical", skill: "(Weapon) B/R", tn: 3, hours: 8, mount: [],
    tools: "Shop", weight: 0, fcu: 0, dpPerRound: 2, requiresLoad: "c", maxClipRounds: 50, page: "CC p. 81",
    note: "+2 DP per round added (per clip). Clip guns max 50 rounds.",
  },
  "Full-Auto": {
    category: "Physical", skill: "(Weapon) B/R", tn: 9, hours: 72, mount: [],
    tools: "Kit", weight: 0, fcu: -1, fcuR: true, dp: 120, customizeOnly: true,
    allowedFrames: ["Machine Pistol", "Submachine Gun"], requiresModes: ["BF"],
    modeChange: { from: "BF", to: "FA" }, page: "CC p. 82",
    note: "Burst fire replaced by full-auto; +1 recoil modifier whenever fired full-auto.",
  },
  "Foregrip": {
    category: "Physical", skill: "(Weapon) B/R", tn: 3, hours: 36, mount: ["Under"],
    tools: "Kit", weight: 0.5, fcu: 0, dp: 50, rc: 1, conceal: -1,
    allowedFrames: ["Submachine Gun", "Assault Rifle", "Shotgun"], page: "CC pp. 34, 81",
    note: "RC when used two-handed.",
  },
  "Imaging System": {
    category: "Physical", skill: "Electronics B/R", tn: 4, hours: 24, mount: ["Top", "Under"],
    tools: "Kit", weight: 0.25, fcu: -0.25, fcuR: true, imaging: true, maxTypes: 3,
    incompatibleWith: [...SMARTGUNS, "Range Finder"], page: "CC pp. 34, 82",
    note: "Up to three imaging types can be combined into one scope (add their DP and FCU); installed as one item.",
  },
  "Laser Sight (Low-power)": {
    category: "Physical", skill: "Electronics B/R", tn: 4, hours: 24, mount: ["Top", "Under"],
    tools: "Kit", weight: 0.25, fcu: -0.25, fcuR: true, dp: 100, conceal: -1,
    incompatibleWith: [...SMARTGUNS, "Laser Sight (High-power)"], page: "CC p. 82; SR3 p. 281",
    note: "–1 TN.",
  },
  "Laser Sight (High-power)": {
    category: "Physical", skill: "Electronics B/R", tn: 4, hours: 24, mount: ["Top", "Under"],
    tools: "Kit", weight: 0.25, fcu: -0.25, fcuR: true, dp: 280, conceal: -1,
    incompatibleWith: [...SMARTGUNS, "Laser Sight (Low-power)"], page: "CC pp. 35, 82",
    note: "–1 TN; extended range.",
  },
  "Laser Target Designator": {
    category: "Physical", skill: "Electronics B/R", tn: 4, hours: 48, mount: ["Top", "Under"],
    tools: "Kit", weight: 0.5, fcu: -0.25, fcuR: true, dp: 740, conceal: -2, page: "CC pp. 35, 82",
    note: "Marks targets for seeker munitions; smoke modifiers doubled.",
  },
  "Personalized Grip": {
    category: "Physical", skill: "(Weapon) B/R", tn: 5, hours: 24, mount: [],
    tools: "Kit", weight: 0, fcu: 0, dp: 25, page: "CC p. 82",
    note: "–1 recoil modifier for the designated user only.",
  },
  "Range Finder": {
    category: "Physical", skill: "Electronics B/R", tn: 4, hours: 24, mount: ["Top", "Under"],
    tools: "Kit", weight: 0.1, fcu: -0.25, fcuR: true, dp: 30,
    requiresAnyMods: SMARTGUNS, incompatibleWith: ["Imaging System"], page: "CC pp. 33, 82",
    note: "Feeds range data through a smartgun link.",
  },
  "Remove Safety": {
    category: "Physical", skill: "(Weapon) B/R", tn: 5, hours: 18, mount: [],
    tools: "Kit", weight: 0, fcu: 0, dp: 30, page: "CC p. 82",
    note: "May fire in surprise situations; may discharge if struck (GM).",
  },
  "Remove Trigger": {
    category: "Physical", skill: "Electronics B/R", tn: 5, hours: 24, mount: [],
    tools: "Shop", weight: 0, fcu: -0.5, fcuR: true, dp: 50,
    requiresAnyMods: SMARTGUNS, page: "CC p. 82",
    note: "Fires only through a smartlink.",
  },
  "Sawed-Off Shotgun Barrel (Kit)": {
    category: "Physical", skill: "Shotguns B/R", tn: 3, hours: 2, mount: ["Barrel"],
    tools: "Kit", weight: -1, fcu: 0, dp: 8, conceal: 2, power: -1, customizeOnly: true,
    allowedFrames: ["Shotgun"], incompatibleWith: ["Sawed-Off Shotgun Barrel (Shop)"], page: "CC p. 83",
    note: "Heavy pistol ranges; choke max 6. Kit job: +1 TN on all shots with this weapon.",
  },
  "Sawed-Off Shotgun Barrel (Shop)": {
    category: "Physical", skill: "Shotguns B/R", tn: 3, hours: 2, mount: ["Barrel"],
    tools: "Shop", weight: -1, fcu: 0, dp: 8, conceal: 2, power: -1, customizeOnly: true,
    allowedFrames: ["Shotgun"], incompatibleWith: ["Sawed-Off Shotgun Barrel (Kit)"], page: "CC p. 83",
    note: "Heavy pistol ranges; choke max 6.",
  },
  "Shock Pads": {
    category: "Physical", skill: "(Weapon) B/R", tn: 3, hours: 2, mount: [],
    tools: "Kit", weight: 2.5, fcu: 0, dp: 40, rc: 1, classes: RIFLE_SIZED, page: "CC p. 83",
  },
  "Hip Pads": {
    category: "Physical", skill: "(Weapon) B/R", tn: 3, hours: 2, mount: [],
    tools: "Kit", weight: 2, fcu: 0, dp: 40, rc: 1, conceal: -4, classes: ["mg", "cannon"], page: "CC pp. 34, 83",
    note: "For trolls and others large enough to carry heavy weapons.",
  },
  "Silencer": {
    category: "Physical", skill: "(Weapon) B/R", tn: 4, hours: 24, mount: ["Barrel"],
    tools: "Kit", weight: 0.2, fcu: -0.25, fcuR: true, dp: 100, conceal: -2, builtInConceal: 0,
    requiresModes: ["SS", "SA"], excludeLoads: ["cy"], excludeClasses: ["smg", "shotgun"],
    incompatibleWith: ["Sound Suppressor"], page: "CC p. 83; SR3 pp. 278–279, 281",
    note: "SS and SA modes only.",
  },
  "Sound Suppressor": {
    category: "Physical", skill: "(Weapon) B/R", tn: 4, hours: 24, mount: ["Barrel"],
    tools: "Kit", weight: 0.5, fcu: -0.25, fcuR: true, dp: 150, conceal: -2, builtInConceal: 0,
    requiresModes: ["BF", "FA"], excludeClasses: ["shotgun"],
    incompatibleWith: ["Silencer"], page: "CC p. 83; SR3 pp. 279, 281",
    note: "BF and FA modes only.",
  },
  "Smartgun System (External)": {
    category: "Physical", skill: "Electronics B/R", tn: 4, hours: 2, mount: ["Top", "Under"],
    tools: "Kit", weight: 1, fcu: -0.25, fcuR: true, dp: 120, conceal: -2,
    incompatibleWith: ["Smartgun System 2 (External)"], page: "CC p. 83; SR3 p. 282",
  },
  "Smartgun System 2 (External)": {
    category: "Physical", skill: "Electronics B/R", tn: 4, hours: 2, mount: ["Top", "Under"],
    tools: "Kit", weight: 0.75, fcu: -0.25, fcuR: true, dp: 160, conceal: -2,
    incompatibleWith: ["Smartgun System (External)"], page: "CC p. 83",
  },
  "Stock (Rigid)": {
    category: "Physical", skill: "(Weapon) B/R", tn: 4, hours: 36, mount: [],
    tools: "Kit", weight: 0.5, fcu: 0, dp: 40, rc: 1, conceal: -1, classes: ["pistol", "smg", "taser"],
    incompatibleWith: ["Stock (Folding)"], page: "CC pp. 34, 83",
  },
  "Stock (Folding)": {
    category: "Physical", skill: "(Weapon) B/R", tn: 4, hours: 36, mount: [],
    tools: "Kit", weight: 0.5, fcu: 0, dp: 40, rc: 1, conceal: -1, classes: ["pistol", "smg", "taser"],
    incompatibleWith: ["Stock (Rigid)"], page: "CC pp. 34, 83",
    note: "RC and –1 Concealability only when unfolded.",
  },
  "Tripod": {
    category: "Physical", skill: "(Weapon) B/R", tn: 3, hours: 12, mount: ["Under"],
    tools: "Kit", weight: 8, fcu: 0, dp: 120, rc: 6, classes: ["mg", "cannon"], page: "CC p. 83",
    note: "Cannot be concealed. Simple Action to set up; fire prone or sitting.",
  },
  "Ultrasound Sight": {
    category: "Physical", skill: "Electronics B/R", tn: 4, hours: 24, mount: ["Top", "Under"],
    tools: "Kit", weight: 0.25, fcu: -0.25, fcuR: true, dp: 260, conceal: -2, page: "CC p. 83; SR3 p. 282",
    note: "Halves visibility/lighting modifiers (round up).",
  },
  "Underbarrel Weapon (Bayonet)": {
    category: "Physical", skill: "(Weapon) B/R", tn: 4, hours: 24, mount: ["Under"],
    tools: "Kit", weight: 0.75, fcu: -0.25, fcuR: true, dp: 10, conceal: -1, classes: RIFLE_SIZED, page: "CC pp. 33, 84",
  },
  "Underbarrel Weapon (Grapple Gun)": {
    category: "Physical", skill: "(Weapon) B/R", tn: 4, hours: 24, mount: ["Under"],
    tools: "Kit", weight: 2, fcu: -0.25, fcuR: true, dp: 100, conceal: -1, classes: RIFLE_SIZED, page: "CC pp. 33, 84",
  },
  "Underbarrel Weapon (Grenade Launcher)": {
    category: "Physical", skill: "(Weapon) B/R", tn: 4, hours: 24, mount: ["Under"],
    tools: "Kit", weight: 2, fcu: -0.25, fcuR: true, dp: 360, classes: RIFLE_SIZED, page: "CC p. 84; SR3 p. 279",
  },
  "Underbarrel Weapon (Flamethrower)": {
    category: "Physical", skill: "(Weapon) B/R", tn: 4, hours: 24, mount: ["Under"],
    tools: "Kit", weight: 0, fcu: -0.25, fcuR: true, dp: 240, classes: RIFLE_SIZED, page: "CC pp. 30, 84",
  },
  "Underbarrel Weight": {
    category: "Physical", skill: "(Weapon) B/R", tn: 4, hours: 24, mount: ["Under"],
    tools: "Kit", weight: 1, fcu: -0.25, fcuR: true, dp: 25, rc: 1, conceal: -1, page: "CC pp. 34, 84",
  },
};

export default WeaponModifications;
