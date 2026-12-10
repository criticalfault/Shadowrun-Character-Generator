// Vehicle weapon mounts — Rigger 3 hardpoint/firmpoint rules (R3 pp.126-129).
//
// - Firmpoints take LMGs and smaller weapons; hardpoints take MMGs and larger
//   (and anything a firmpoint can take).
// - A hardpoint uses 2 mount points, a firmpoint 1. Hardpoints + firmpoints
//   on a vehicle may not exceed its Body.
// - Pintle mounts take firmpoint weapons and count as a firmpoint.
//   Ring mounts take LMGs and man-portable heavy weapons and count as a hardpoint.
//   Neither can be controlled remotely by a rigger or drone pilot.
// - Launch control systems use a firmpoint (medium) or hardpoint (heavy) but
//   do not hold a gun, so they count against Body without adding a weapon slot.
// - Fixed mounts hold ammo equal to twice the weapon's Ammo rating; more needs
//   ammunition bins: 0.2 CF holds 2,000 LMG/rifle rounds, 200 MMG/HMG rounds,
//   or 20 grenade launcher/assault cannon rounds. Mounts take belted ammo only.
//
// Turrets (Weapon Value rules, p.140) are not handled here yet.

export const MOUNT_TYPES = {
  firmpoint: { label: 'Firmpoint', points: 1, accepts: ['light'], remote: true },
  hardpoint: { label: 'Hardpoint', points: 2, accepts: ['light', 'mg', 'cannon', 'launcher', 'laser', 'vehicle'], remote: true },
  pintle:    { label: 'Pintle Mount', points: 1, accepts: ['light'], remote: false },
  ring:      { label: 'Ring Mount', points: 2, accepts: ['light', 'mg', 'cannon', 'launcher', 'laser'], remote: false },
};

export const WEAPON_CLASSES = {
  light:    { label: 'LMG or smaller (pistol, SMG, shotgun, rifle, LMG)', short: 'LMG or smaller', roundsPerBin: 2000 },
  mg:       { label: 'MMG / HMG / minigun', short: 'MMG/HMG', roundsPerBin: 200 },
  cannon:   { label: 'Assault cannon / grenade launcher', short: 'Cannon/GL', roundsPerBin: 20 },
  launcher: { label: 'Missile or rocket launcher', short: 'Launcher', roundsPerBin: null },
  laser:    { label: 'Man-portable laser', short: 'Laser', roundsPerBin: null },
  vehicle:  { label: 'Vehicle-scale weapon (autocannon, railgun, naval gun…)', short: 'Vehicle weapon', roundsPerBin: 20 },
  unknown:  { label: 'Unclassified — choose a class', short: 'Unclassified', roundsPerBin: null },
};

// Rounds used per firing mode (SR3 p.117-118: burst 3, full-auto burst 10).
export const ROUNDS_PER_SHOT = { SS: 1, SA: 1, BF: 3, FA: 10 };

// Mods from VehicleMods.json that create weapon slots, or only use mount points.
const MOD_MOUNTS = {
  'fixed-mount-ext-hardpoint': { type: 'hardpoint', location: 'External' },
  'fixed-mount-ext-firmpoint': { type: 'firmpoint', location: 'External' },
  'fixed-mount-int-hardpoint': { type: 'hardpoint', location: 'Internal' },
  'fixed-mount-int-firmpoint': { type: 'firmpoint', location: 'Internal' },
  'pintle-mount':              { type: 'pintle',    location: 'External' },
  'ring-mount':                { type: 'ring',      location: 'External' },
};
const MOD_POINTS_ONLY = {
  'launch-control-medium': 1,
  'launch-control-heavy': 2,
};

const WORD_COUNTS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

// Split a Notes string on commas/semicolons that are not inside parentheses.
function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of String(text)) {
    if (ch === '(') depth++;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if ((ch === ',' || ch === ';') && depth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts.map((p) => p.trim()).filter(Boolean);
}

function parseCount(prefix) {
  if (!prefix) return 1;
  const p = prefix.trim().toLowerCase();
  if (/^\d+$/.test(p)) return parseInt(p, 10);
  return WORD_COUNTS[p] ?? 1;
}

function parseBinCF(segment) {
  const m = /([\d.]+)\s*CF\s*Ammo\s*Bin/i.exec(segment);
  return m ? parseFloat(m[1]) : 0;
}

// Mounts that come with the vehicle, read from its Notes text.
export function parseStockMounts(notes) {
  if (!notes) return [];
  const mounts = [];
  const counters = {};
  const add = (type, location, count, binCF) => {
    for (let i = 0; i < count; i++) {
      counters[type] = (counters[type] ?? 0) + 1;
      mounts.push({
        key: `stock-${type}-${counters[type]}`,
        type,
        location,
        source: 'stock',
        defaultBinCF: binCF,
      });
    }
  };

  for (const segment of splitTopLevel(notes)) {
    if (/optional|turret|can carry/i.test(segment)) continue;
    const fixed = /(?:^|\s)(\d+|one|two|three|four)?\s*(external|externeal|internal|ext\.?|int\.?)?\s*(?:fixed\s+)?(firm|hard)\s*points?/i.exec(segment);
    if (fixed) {
      const location = fixed[2] && /^int/i.test(fixed[2]) ? 'Internal' : 'External';
      const perWing = /each wing/i.test(segment) ? 2 : 1;
      add(fixed[3].toLowerCase() === 'hard' ? 'hardpoint' : 'firmpoint', location, parseCount(fixed[1]) * perWing, parseBinCF(segment));
      continue;
    }
    const pintle = /(?:^|\s)(\d+|one|two|three|four)?\s*pintle\s+mounts?/i.exec(segment);
    if (pintle) {
      add('pintle', 'External', parseCount(pintle[1]), parseBinCF(segment));
      continue;
    }
    const ring = /(?:^|\s)(\d+|one|two|three|four)?\s*ring\s+mounts?/i.exec(segment);
    if (ring) add('ring', 'External', parseCount(ring[1]), parseBinCF(segment));
  }
  return mounts;
}

// Mounts added through the vehicle modification dialog.
export function modMounts(vehicleMods = []) {
  const seen = {};
  const mounts = [];
  for (const mod of vehicleMods) {
    const def = MOD_MOUNTS[mod.id];
    if (!def) continue;
    seen[mod.id] = (seen[mod.id] ?? 0) + 1;
    mounts.push({
      key: `mod-${mod.id}-${seen[mod.id]}`,
      type: def.type,
      location: def.location,
      source: 'mod',
      defaultBinCF: 0,
    });
  }
  return mounts;
}

export function getVehicleMounts(vehicle) {
  if (!vehicle) return [];
  return [...parseStockMounts(vehicle.Notes), ...modMounts(vehicle.vehicleMods)];
}

export function vehicleBody(vehicle) {
  return parseInt(String(vehicle?.['Body/Armor'] ?? '').split('/')[0], 10) || 0;
}

// Stock launch control systems in Notes ("3 Medium Launch Control Systems").
function stockLaunchControlPoints(notes) {
  let points = 0;
  for (const segment of splitTopLevel(notes ?? '')) {
    const m = /(?:^|\s)(\d+|one|two|three|four)?\s*(medium|heavy)\s+launch\s+control/i.exec(segment);
    if (m) points += parseCount(m[1]) * (m[2].toLowerCase() === 'heavy' ? 2 : 1);
  }
  return points;
}

// Mount points used (hardpoint = 2, firmpoint = 1) against the vehicle's Body.
export function mountPointUsage(vehicle) {
  let used = getVehicleMounts(vehicle).reduce((sum, m) => sum + MOUNT_TYPES[m.type].points, 0);
  used += stockLaunchControlPoints(vehicle?.Notes);
  for (const mod of vehicle?.vehicleMods ?? []) used += MOD_POINTS_ONLY[mod.id] ?? 0;
  const body = vehicleBody(vehicle);
  return { used, body, over: used > body };
}

export function mountLabel(mount) {
  const type = MOUNT_TYPES[mount.type].label;
  const fixed = mount.type === 'firmpoint' || mount.type === 'hardpoint';
  return `${fixed ? `${mount.location} Fixed ` : ''}${type}${mount.source === 'stock' ? ' (stock)' : ''}`;
}

// ── Weapon classification ───────────────────────────────────────────────────

// Type codes at the end of SR3 firearm names, e.g. "Ingram Valiant (LMG)".
const NAME_CODES = {
  light: ['MPist', 'SMG', 'LPist', 'AsRf', 'VHP', 'HPist', 'ShtG', 'LMG', 'Snip', 'Carb', 'SptR', 'HOPist',
    'Tasr', 'MaPist', 'LHOP', 'LCarb', 'NtGn', 'Net', 'SpGn', 'GJPist'],
  mg: ['MMG', 'HMG', 'MinG', 'HSnip', 'HSR', 'AmRf'],
  cannon: ['ACan', 'GrLn', 'MrTr'],
  launcher: ['MisLn', 'BlsTa', 'GATGM'],
  laser: ['Las'],
};

// "Type" column of the vehicle weapon gear categories.
const VEHICLE_TYPES = [
  [/^(mmg|hmg)$/i, 'mg'],
  [/shotgun/i, 'light'],
  [/missile|rocket|launcher|assault/i, 'launcher'],
  [/autocannon|cannon|laser|railgun|naval|ship|sniper/i, 'vehicle'],
];

const KEYWORDS = [
  [/assault cannon|autocannon|grenade launcher|mortar|\bcannon\b/i, 'cannon'],
  [/missile|rocket|launcher|ballista/i, 'launcher'],
  [/laser(?![-\w])/i, 'laser'],
  [/\b(hmg|mmg)\b|minigun|chaingun|vindicator|vanquisher|vengeance|heavy machine|medium machine/i, 'mg'],
  [/\blmg\b|light machine|valiant|negev|minimi|\bsaw\b/i, 'light'],
  [/pistol|smg|sub-?machine|shotgun|carbine|rifle|taser|uzi|predator/i, 'light'],
];

export function classifyWeapon(weapon, vehicleWeaponTypes = {}) {
  if (!weapon) return 'unknown';
  if (weapon.weaponClass && WEAPON_CLASSES[weapon.weaponClass]) return weapon.weaponClass;
  const name = String(weapon.Name ?? weapon.name ?? '');

  const vehicleType = weapon.WeaponType ?? vehicleWeaponTypes[name];
  if (vehicleType) {
    for (const [re, cls] of VEHICLE_TYPES) if (re.test(vehicleType)) return cls;
    return 'unknown';
  }

  const code = /\(([^()]*)\)\s*$/.exec(name.trim())?.[1]?.trim().toLowerCase();
  if (code) {
    for (const [cls, codes] of Object.entries(NAME_CODES)) {
      if (codes.some((c) => c.toLowerCase() === code)) return cls;
    }
  }
  for (const [re, cls] of KEYWORDS) if (re.test(name)) return cls;
  return 'unknown';
}

export function canMount(mountType, weaponClass) {
  const mount = MOUNT_TYPES[mountType];
  if (!mount) return { ok: false, reason: 'Unknown mount type' };
  if (!weaponClass || weaponClass === 'unknown') {
    return { ok: false, reason: 'Choose a weapon class first' };
  }
  if (mount.accepts.includes(weaponClass)) return { ok: true, reason: null };
  const cls = WEAPON_CLASSES[weaponClass].short;
  if (mountType === 'firmpoint' || mountType === 'pintle') {
    return { ok: false, reason: `${mount.label}s take LMGs and smaller only; ${cls} needs a hardpoint` };
  }
  if (mountType === 'ring') {
    return { ok: false, reason: 'Ring mounts take LMGs and man-portable heavy weapons only' };
  }
  return { ok: false, reason: `${cls} does not fit a ${mount.label}` };
}

// ── Ammunition ──────────────────────────────────────────────────────────────

// "40(c)/Belt" → { rating: 40, belt: true }; "Belt" → { rating: 0, belt: true }.
export function parseAmmoRating(ammo) {
  const text = String(ammo ?? '');
  const numbers = (text.match(/\d+/g) ?? []).map(Number);
  return { rating: numbers.length ? Math.max(...numbers) : 0, belt: /belt/i.test(text) };
}

export function ammoCapacity(weapon, weaponClass, binCF = 0) {
  const { rating, belt } = parseAmmoRating(weapon?.Ammunition ?? weapon?.ammunition);
  const base = rating * 2;
  const perBin = WEAPON_CLASSES[weaponClass]?.roundsPerBin;
  const bins = perBin ? Math.floor((Number(binCF) || 0) / 0.2 + 1e-9) * perBin : 0;
  return { base, bins, total: base + bins, belt, binsApply: perBin != null };
}

// ── Mounting / un-mounting ──────────────────────────────────────────────────

export function mountWeapon(vehicle, mount, weapon, weaponClass, { binCF, ammoType } = {}) {
  const bin = binCF ?? mount.defaultBinCF ?? 0;
  const capacity = ammoCapacity(weapon, weaponClass, bin).total;
  const entry = {
    name: weapon.Name ?? weapon.name,
    damage: weapon.Damage ?? '',
    mode: weapon.Mode ?? '',
    ammunition: weapon.Ammunition ?? '',
    bookPage: weapon.BookPage ?? weapon['Book.Page'] ?? '',
    gearUid: weapon.uid ?? null,
    weaponClass,
    binCF: bin,
    ammoType: ammoType || 'Standard',
    ammoLoaded: capacity,
  };
  return { ...vehicle, mountedWeapons: { ...(vehicle.mountedWeapons ?? {}), [mount.key]: entry } };
}

export function unmountWeapon(vehicle, mountKey) {
  const next = { ...(vehicle.mountedWeapons ?? {}) };
  delete next[mountKey];
  return { ...vehicle, mountedWeapons: next };
}

export function updateMountedWeapon(vehicle, mountKey, changes) {
  const current = vehicle.mountedWeapons?.[mountKey];
  if (!current) return vehicle;
  const merged = { ...current, ...changes };
  const cap = ammoCapacity(merged, merged.weaponClass, merged.binCF).total;
  merged.ammoLoaded = Math.max(0, Math.min(cap, Number(merged.ammoLoaded) || 0));
  return { ...vehicle, mountedWeapons: { ...vehicle.mountedWeapons, [mountKey]: merged } };
}

export function fireMountedWeapon(vehicle, mountKey, mode) {
  const current = vehicle.mountedWeapons?.[mountKey];
  if (!current) return vehicle;
  return updateMountedWeapon(vehicle, mountKey, { ammoLoaded: current.ammoLoaded - (ROUNDS_PER_SHOT[mode] ?? 1) });
}

export function reloadMountedWeapon(vehicle, mountKey) {
  const current = vehicle.mountedWeapons?.[mountKey];
  if (!current) return vehicle;
  const cap = ammoCapacity(current, current.weaponClass, current.binCF).total;
  return updateMountedWeapon(vehicle, mountKey, { ammoLoaded: cap });
}

// ── Character gear ──────────────────────────────────────────────────────────

const WEAPON_GEAR_TYPES = ['Firearms', 'Vehicle Weapons', 'VehicleFire'];

export function gearWeapons(gear = []) {
  return gear.filter((g) => g && g.Damage !== undefined
    && (WEAPON_GEAR_TYPES.includes(g.Type) || (!g.Type && g.Ammunition !== undefined)));
}

// How many of each gear weapon are already mounted across all vehicles and drones.
// A weapon bought with uid is tracked by uid; older saves fall back to the name.
export function mountedCounts(vehicles = [], drones = []) {
  const counts = {};
  for (const v of [...vehicles, ...drones]) {
    const mountKeys = new Set(getVehicleMounts(v).map((m) => m.key));
    for (const [key, w] of Object.entries(v?.mountedWeapons ?? {})) {
      if (!mountKeys.has(key)) continue;
      const id = w.gearUid ?? `name:${w.name}`;
      counts[id] = (counts[id] ?? 0) + 1;
    }
  }
  return counts;
}

export function availableCount(weapon, counts) {
  const owned = parseInt(weapon.Amount, 10) || 1;
  const used = (weapon.uid ? counts[weapon.uid] ?? 0 : 0) + (counts[`name:${weapon.Name}`] ?? 0);
  return Math.max(0, owned - used);
}

// Weapons whose mount was removed (mod deleted) — shown so nothing silently vanishes.
export function orphanedWeapons(vehicle) {
  const keys = new Set(getVehicleMounts(vehicle).map((m) => m.key));
  return Object.entries(vehicle?.mountedWeapons ?? {})
    .filter(([key]) => !keys.has(key))
    .map(([key, w]) => ({ key, ...w }));
}
