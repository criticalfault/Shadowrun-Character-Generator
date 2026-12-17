// Base firearm frames — Cannon Companion p. 75 (Base Firearm Frames table).
// Options: the design options each frame may take, with the maximum number of
// levels allowed (CC pp. 76–77, Available Design Options By Frame). Options
// that are not bought in levels use 1. Where the table lists a levelled option
// without a limit, the option's own maximum applies (see WeaponOptions.js).
// AmmoLoading: the loading methods the frame may switch to (CC p. 74).
// FiringModes: the mode sets the frame may be redesigned to fire (CC p. 75).
// Class: used for modification restrictions (CC pp. 34, 80–84; SR3 p. 278–279).
// Damage Level: 1 = L, 2 = M, 3 = S, 4 = D, 7 = S (Stun).

const weaponFrames = {
  "Hold-Out Pistol": {
    Class: "pistol",
    "Power": 4, "Damage Level": 1, "Mode": ["SS"], "Concealability": 8, "Weight": 0.5,
    "Ammo Cap": 4, "Ammo Load": "c", "Mounts": [], "FCU": 1, "DPV": 25,
    AmmoLoading: ["b"],
    FiringModes: ["SA"],
    Options: {
      "Ceramic Components": 3, "Flechette Only": 1, "Improved Ammo Capacity": 1,
      "Improved Concealability": 2, "Increased Power": 1, "Melee Hardening": 1, "Metahuman Design": 1,
    },
  },
  "Light Pistol": {
    Class: "pistol",
    "Power": 6, "Damage Level": 1, "Mode": ["SA"], "Concealability": 6, "Weight": 1.25,
    "Ammo Cap": 12, "Ammo Load": "c", "Mounts": ["Barrel", "Top"], "FCU": 1.5, "DPV": 90,
    AmmoLoading: ["b", "m", "cy"],
    FiringModes: ["SS", "BF", "SA/BF"],
    Options: {
      "Ceramic Components": 3, "Flechette Only": 1, "Improved Concealability": 2, "Improved Ammo Capacity": 1,
      "Improved FCU": 2, "Increased Power": 1, "Melee Hardening": 1, "Metahuman Design": 1, "Weight Decrease": 2,
    },
  },
  "Machine Pistol": {
    Class: "pistol",
    "Power": 6, "Damage Level": 1, "Mode": ["SA", "BF"], "Concealability": 6, "Weight": 3.5,
    "Ammo Cap": 30, "Ammo Load": "c", "Mounts": ["Barrel", "Top"], "FCU": 1, "DPV": 180,
    AmmoLoading: [],
    FiringModes: ["FA", "BF/FA"],
    Options: {
      "Ceramic Components": 3, "Flechette Only": 1, "Heavy Barrel": 1, "Improved Concealability": 2,
      "Improved FCU": 6, "Increased Power": 1, "Melee Hardening": 1, "Metahuman Design": 1,
      "Recoil Compensation": 1, "Selectable Clip": 1, "Weight Decrease": 2,
    },
  },
  "Heavy Pistol": {
    Class: "pistol",
    "Power": 9, "Damage Level": 2, "Mode": ["SA"], "Concealability": 5, "Weight": 2.75,
    "Ammo Cap": 10, "Ammo Load": "c", "Mounts": ["Barrel", "Top"], "FCU": 2, "DPV": 120,
    AmmoLoading: ["b", "m", "cy"],
    FiringModes: ["SS", "BF", "SA/BF"],
    Options: {
      "Ceramic Components": 3, "Flechette Only": 1, "Heavy Barrel": 1, "Improved Ammo Capacity": 1,
      "Improved Concealability": 2, "Improved FCU": 4, "Increased Power": 1, "Melee Hardening": 1,
      "Metahuman Design": 1, "Recoil Compensation": 1, "Weight Decrease": 6,
    },
  },
  "Submachine Gun": {
    Class: "smg",
    "Power": 6, "Damage Level": 2, "Mode": ["SA", "BF"], "Concealability": 4, "Weight": 4,
    "Ammo Cap": 20, "Ammo Load": "c", "Mounts": ["Barrel", "Top", "Under"], "FCU": 1.5, "DPV": 100,
    AmmoLoading: [],
    FiringModes: ["BF", "FA", "BF/FA", "SA/BF/FA"],
    Options: {
      "Ceramic Components": 1, "Heavy Barrel": 1, "High-Velocity Capability": 1, "Improved Concealability": 2,
      "Improved FCU": 4, "Increased Power": 1, "Melee Hardening": 1, "Metahuman Design": 1,
      "Recoil Compensation": 2, "Selectable Clip": 1, "Weight Decrease": 8,
    },
  },
  "Shotgun": {
    Class: "shotgun",
    "Power": 8, "Damage Level": 3, "Mode": ["SA"], "Concealability": 3, "Weight": 4.5,
    "Ammo Cap": 5, "Ammo Load": "m", "Mounts": ["Barrel", "Top", "Under"], "FCU": 2.5, "DPV": 130,
    AmmoLoading: ["b", "c"],
    FiringModes: ["SS", "BF", "SA/BF"],
    Options: {
      "Barrel Extension": 1, "Barrel Reduction": 1, "Bullpup Configuration": 1, "Ceramic Components": 1,
      "Heavy Barrel": 1, "Improved Ammo Capacity": 1, "Improved Concealability": 1, "Improved FCU": 4,
      "Increased Power": 2, "Melee Hardening": 1, "Metahuman Design": 1, "Recoil Compensation": 1,
      "Selectable Clip": 1, "Weight Decrease": 6,
    },
  },
  "Taser": {
    Class: "taser",
    "Power": 10, "Damage Level": 7, "Mode": ["SA"], "Concealability": 5, "Weight": 2.5,
    "Ammo Cap": 3, "Ammo Load": "m", "Mounts": ["Top"], "FCU": 1, "DPV": 200,
    AmmoLoading: [],
    FiringModes: [],
    Options: {
      "Ceramic Components": 3, "Improved Concealability": 2, "Increased Power": 2, "Melee Hardening": 1,
      "Metahuman Design": 1, "Weight Decrease": 2,
    },
  },
  "Sport Rifle": {
    Class: "rifle",
    "Power": 7, "Damage Level": 3, "Mode": ["SA"], "Concealability": 2, "Weight": 4.5,
    "Ammo Cap": 5, "Ammo Load": "m", "Mounts": ["Barrel", "Top", "Under"], "FCU": 2.5, "DPV": 125,
    AmmoLoading: ["c"],
    FiringModes: ["SS", "SA/BF"],
    Options: {
      "Barrel Extension": 1, "Barrel Reduction": 1, "Bullpup Configuration": 1, "Ceramic Components": 1,
      "Easy Breakdown": 1, "Heavy Barrel": 1, "Improved Ammo Capacity": 1, "Improved Concealability": 1,
      "Improved FCU": 4, "Increased Power": 2, "Melee Hardening": 1, "Metahuman Design": 1,
      "Recoil Compensation": 1, "Selectable Clip": 1, "Weight Decrease": 6,
    },
  },
  "Assault Rifle": {
    Class: "rifle",
    "Power": 8, "Damage Level": 2, "Mode": ["SA", "BF", "FA"], "Concealability": 3, "Weight": 6,
    "Ammo Cap": 30, "Ammo Load": "c", "Mounts": ["Barrel", "Top", "Under"], "FCU": 3, "DPV": 225,
    AmmoLoading: [],
    FiringModes: [],
    Options: {
      "Barrel Extension": 1, "Barrel Reduction": 1, "Bullpup Configuration": 1, "Ceramic Components": 1,
      "Easy Breakdown": 1, "Heavy Barrel": 1, "High-Velocity Capability": 1, "Improved Concealability": 2,
      "Improved FCU": 1, "Increased Power": 1, "Melee Hardening": 1, "Metahuman Design": 1,
      "Recoil Compensation": 2, "Selectable Clip": 1, "Weight Decrease": 8,
    },
  },
  "Sniper Rifle": {
    Class: "rifle",
    "Power": 14, "Damage Level": 3, "Mode": ["SA"], "Concealability": null, "Weight": 6,
    "Ammo Cap": 6, "Ammo Load": "m", "Mounts": ["Barrel", "Top", "Under"], "FCU": 2.5, "DPV": 800,
    AmmoLoading: ["c"],
    FiringModes: ["SS"],
    Options: {
      "Barrel Extension": 1, "Barrel Reduction": 1, "Ceramic Components": 3, "Easy Breakdown": 1,
      "Heavy Barrel": 1, "Improved Ammo Capacity": 1, "Improved FCU": 4, "Increased Power": 2,
      "Metahuman Design": 1, "Recoil Compensation": 1, "Selectable Clip": 1, "Weight Decrease": 6,
    },
  },
  "Light Machine Gun": {
    Class: "mg",
    "Power": 7, "Damage Level": 3, "Mode": ["BF", "FA"], "Concealability": null, "Weight": 12,
    "Ammo Cap": 40, "Ammo Load": "c", "Mounts": ["Barrel", "Top", "Under"], "FCU": 4, "DPV": 425,
    AmmoLoading: ["belt"],
    FiringModes: ["SA", "BF", "FA", "SA/BF", "SA/BF/FA"],
    Options: {
      "Heavy Barrel": 1, "High-Velocity Capability": 1, "Increased Power": 1, "Metahuman Design": 1,
      "Recoil Compensation": 2, "Selectable Clip": 1, "Weight Decrease": 12,
    },
  },
  "Medium Machine Gun": {
    Class: "mg",
    "Power": 9, "Damage Level": 3, "Mode": ["FA"], "Concealability": null, "Weight": 15,
    "Ammo Cap": 30, "Ammo Load": "c", "Mounts": ["Barrel", "Top", "Under"], "FCU": 4, "DPV": 700,
    AmmoLoading: ["belt"],
    FiringModes: [],
    Options: {
      "Heavy Barrel": 1, "High-Velocity Capability": 1, "Increased Power": 1, "Metahuman Design": 1,
      "Recoil Compensation": 2, "Selectable Clip": 1, "Weight Decrease": 16,
    },
  },
  "Heavy Machine Gun": {
    Class: "mg",
    "Power": 10, "Damage Level": 3, "Mode": ["FA"], "Concealability": null, "Weight": 18,
    "Ammo Cap": 30, "Ammo Load": "c", "Mounts": ["Barrel", "Top", "Under"], "FCU": 4, "DPV": 1000,
    AmmoLoading: ["belt"],
    FiringModes: [],
    Options: {
      "Heavy Barrel": 1, "High-Velocity Capability": 1, "Increased Power": 1, "Metahuman Design": 1,
      "Recoil Compensation": 2, "Selectable Clip": 1, "Weight Decrease": 16,
    },
  },
  "Assault Cannon": {
    Class: "cannon",
    "Power": 18, "Damage Level": 4, "Mode": ["SS"], "Concealability": null, "Weight": 22,
    "Ammo Cap": 20, "Ammo Load": "c", "Mounts": ["Barrel", "Top", "Under"], "FCU": 4, "DPV": 1400,
    AmmoLoading: ["belt"],
    FiringModes: [],
    Options: {
      "Heavy Barrel": 1, "Increased Power": 2, "Metahuman Design": 1, "Recoil Compensation": 1,
      "Weight Decrease": 12,
    },
  },
};

export default weaponFrames;
