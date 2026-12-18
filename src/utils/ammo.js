// Ammunition effects on a firearm's Damage Code (SR3 p. 116; Cannon Companion pp. 38-39).
// The Sheet lets a player pick the loaded ammo for each gun and shows the changed code with a note.

const LEVELS = ['L', 'M', 'S', 'D'];

// "9M", "9S(f)", "10S Stun", "8S/10D(f)" (slug/shot) -> parts of the first (slug) code
export const parseDamageCode = (damage) => {
  const s = String(damage ?? '').trim();
  const first = s.split('/')[0].trim();
  const m = first.match(/^(\d+)\s*([LMSD])\s*(\(f\))?\s*(stun)?/i);
  if (!m) return null;
  return {
    power: parseInt(m[1], 10),
    level: m[2].toUpperCase(),
    flechette: Boolean(m[3]),
    stun: Boolean(m[4]) || /stun/i.test(first),
    hasShot: s.includes('/'),
  };
};

export const formatDamageCode = ({ power, level, flechette, stun }) =>
  `${Math.max(power, 0)}${level}${flechette ? '(f)' : ''}${stun ? ' Stun' : ''}`;

const levelUp = (level) => LEVELS[Math.min(LEVELS.indexOf(level) + 1, LEVELS.length - 1)];

// Each type: how it changes the code, and the note shown with it.
// `matches` finds the type in an owned ammo item's name ("12-Rnd Clip (APDS)").
export const AMMO_TYPES = [
  { key: 'Regular', label: 'Regular', matches: /\((regular|standard|normal)\)/i, apply: (c) => c, note: '' },
  {
    key: 'APDS', label: 'APDS', matches: /\(apds\)/i, apply: (c) => c,
    note: 'Halves (round down) the target\'s Ballistic armor and Barrier Ratings. Not anti-vehicle (SR3 p. 116).',
  },
  {
    key: 'AV', label: 'AV', matches: /\(av\)/i, apply: (c) => c,
    note: 'APDS rules against non-vehicles; anti-vehicle rules against vehicles (CC p. 38, SR3 p. 149).',
  },
  {
    key: 'Explosive', label: 'Explosive', matches: /\(explosive\)/i, apply: (c) => ({ ...c, power: c.power + 1 }),
    note: 'Power +1. Barriers: twice the Barrier Rating as TN, barrier takes damage as half rating. Misfires if every attack die is a 1 (SR3 p. 116).',
  },
  {
    key: 'EX Explosive', label: 'EX explosive', matches: /\(ex[ -]?explosive\)/i, apply: (c) => ({ ...c, power: c.power + 2 }),
    note: 'Power +2; otherwise as explosive rounds, including misfires (SR3 p. 116).',
  },
  {
    key: 'Flechette', label: 'Flechette', matches: /\(flechette\)/i,
    apply: (c) => (c.flechette ? c : { ...c, level: levelUp(c.level), flechette: true }),
    note: 'Code shown is against unarmored targets (+1 Damage Level). Against armor use the higher of double Impact or Ballistic, at the normal Damage Level. Dermal armor negates the level increase. Double barrier and vehicle armor (SR3 p. 116).',
  },
  {
    key: 'Gel', label: 'Gel', matches: /\(gel\)/i, apply: (c) => ({ ...c, power: c.power - 2, stun: true, flechette: false }),
    note: 'Power −2, Stun damage. Impact armor applies, not Ballistic. Knockdown: Body Test against the attack\'s Power (SR3 pp. 116, 124).',
  },
  {
    key: 'Capsule', label: 'Capsule', matches: /\(capsule\)/i, apply: (c) => ({ ...c, power: c.power - 2, stun: true, flechette: false }),
    note: 'As gel rounds without the knockdown bonus. A payload uses its own exposure rules; Vulnerability +1 Damage Level, Moderate/Severe allergy +2 Power (CC p. 38).',
  },
  {
    key: 'Glazer', label: 'Glazer', matches: /\(glazer\)/i, apply: (c) => ({ ...c, power: c.power + 2, level: levelUp(c.level) }),
    note: 'Code shown is against unarmored targets (Power +2, +1 Damage Level). Against armor: Power +2 only, minus double the target\'s highest armor rating. Double barrier and vehicle armor (CC p. 38).',
  },
  {
    key: 'Mercury', label: 'Mercury', matches: /\(mercury\)/i, apply: (c) => ({ ...c, level: levelUp(c.level) }),
    note: 'Code shown is against unarmored targets (+1 Damage Level). Against armor: normal code minus double the target\'s highest armor rating. Double barrier and vehicle armor (CC p. 39).',
  },
  {
    key: 'Hollow Point', label: 'Hollow point', matches: /\(hollow ?point\)/i, apply: (c) => ({ ...c, power: c.power + 1 }),
    note: 'Power +1 (shown); against unarmored targets Power +3 instead. Armored targets subtract Ballistic plus Impact from the Power (CC p. 39).',
  },
  {
    key: 'Hi-C Plastic', label: 'Hi-C plastic', matches: /\(hi-?c/i, apply: (c) => c,
    note: 'Doubles the recoil penalty per round; Power −1 at long and extreme range; the higher of Impact or Ballistic armor applies. Harder to detect with MAD (CC p. 38).',
  },
  {
    key: 'Incendiary', label: 'Incendiary', matches: /\(incendiary\)/i, apply: (c) => c,
    note: 'Tracer bonus as tracer rounds. Burns: Body Resistance Test each turn, Power 2 × rounds hit, Damage L, −2 Power per turn, no armor or Combat Pool. Bursts in the gun if more than half the attack dice are 1s (CC p. 38).',
  },
  {
    key: 'Tracer', label: 'Tracer', matches: /\(tracer\)/i, apply: (c) => c,
    note: 'Full-auto only, every third round. Non-smartgun users get −1 TN beyond Short range per three rounds fired (SR3 p. 117).',
  },
  {
    key: 'Tracker', label: 'Tracker', matches: /\(tracker/i, apply: (c) => c,
    note: 'If the target takes damage the tracker lodges past the armor; if the damage is resisted, it lodges in the armor on a 1D6 roll of 1 or 6 (CC p. 39).',
  },
];

const BY_KEY = Object.fromEntries(AMMO_TYPES.map((t) => [t.key, t]));

// Guns that can swap ammo: a numeric Damage Code, not Stun, not a taser or a launcher.
// Tasers, assault cannons and similar have their own ammo built into the code (SR3 p. 116).
export const canSwapAmmo = (weapon) => {
  if (!weapon?.Ammunition) return false;
  if (/\((tasr|acan|grln|misln|mrtr|gatgm|flthr)\)\s*$/i.test(String(weapon.Name ?? '').trim())) return false;
  const code = parseDamageCode(weapon.Damage);
  return Boolean(code) && !code.stun;
};

// The Damage Code and note for a weapon with a given ammo loaded.
// `baseDamage` lets weapon modifications be applied first.
export const ammoDamage = (weapon, ammoKey = 'Regular', baseDamage = weapon?.Damage) => {
  const type = BY_KEY[ammoKey] ?? BY_KEY.Regular;
  const code = parseDamageCode(baseDamage);
  if (!code || type.key === 'Regular') return { damage: baseDamage, note: '', type };
  const changed = type.apply({ ...code });
  let note = type.note;
  if (code.hasShot) note = `Slug rounds (special ammo is loaded as slugs, CC p. 39). ${note}`;
  if (type.key === 'Flechette' && code.flechette) note = `Already a flechette code. ${note}`;
  return { damage: formatDamageCode(changed), note, type };
};

// Ammo types the character owns, from Ammunition items on the character.
export const ownedAmmoTypes = (gear = []) => {
  const owned = new Set();
  (gear ?? []).forEach((g) => {
    if (g?.Type !== 'Ammunition') return;
    const t = AMMO_TYPES.find((a) => a.matches.test(String(g.Name ?? '')));
    if (t) owned.add(t.key);
  });
  return owned;
};
