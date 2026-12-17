// Customizing stock firearms — Cannon Companion pp. 79–84 (SR3).
// A stock gun is modified as if it were built on one of the base frames (CC
// p. 80, Space Restrictions): the frame gives the mount locations and FCU.
// Mods added to a gun already owned cost DP × 8 nuyen (CC p. 80).
import weaponFrames from '../data/SR3/WeaponFrames';
import WeaponModifications from '../data/SR3/WeaponModifications';
import { modsEffect, freeMountsFor } from './weaponDesign';

export const STOCK_MARK_UP = 8;
const ALL_MODES = ['SS', 'SA', 'BF', 'FA'];
export const MOUNT_LOCATIONS = ['Barrel', 'Top', 'Under'];

// Gear-name class tags that match a Cannon Companion frame one-to-one. Other
// tags (VHP, Carb, LHOP, ...) have no matching frame, so the player picks one.
export const CLASS_TO_FRAME = {
  HOPist: 'Hold-Out Pistol', LPist: 'Light Pistol', MPist: 'Machine Pistol', HPist: 'Heavy Pistol',
  SMG: 'Submachine Gun', ShtG: 'Shotgun', Tasr: 'Taser', SptR: 'Sport Rifle', AsRf: 'Assault Rifle',
  Snip: 'Sniper Rifle', LMG: 'Light Machine Gun', MMG: 'Medium Machine Gun', HMG: 'Heavy Machine Gun',
  ACan: 'Assault Cannon',
};

export function guessFrame(gear) {
  const m = String(gear?.Name ?? '').match(/\(([^()]*)\)\s*$/);
  return m ? CLASS_TO_FRAME[m[1].trim()] ?? null : null;
}

export function parseLoad(ammo) {
  const m = String(ammo ?? '').match(/\((belt|cy|c|m|b)\)/i);
  return m ? m[1].toLowerCase() : null;
}

export function parseAmmoCap(ammo) {
  const m = String(ammo ?? '').match(/^\s*(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}

export function parseModes(mode) {
  const parts = String(mode ?? '').toUpperCase().split(/[/,\s]+/);
  return ALL_MODES.filter((m) => parts.includes(m));
}

export function hasFactorySmartgun(gear) {
  return /smart/i.test(String(gear?.Accessories ?? ''));
}

export function defaultSetup(gear) {
  return { frameKey: guessFrame(gear), occupiedMounts: [], factorySmartgun: hasFactorySmartgun(gear) };
}

// The frame a stock gun is customized on, adjusted for the gun's own modes,
// ammo, factory-fitted mounts and factory smartlink.
export function stockFrame(gear, setup) {
  const base = weaponFrames[setup?.frameKey];
  if (!base) return null;
  const occupied = setup.occupiedMounts ?? [];
  return {
    ...base,
    Key: setup.frameKey,
    Stock: true,
    Mode: parseModes(gear.Mode).length ? parseModes(gear.Mode) : base.Mode,
    'Ammo Load': parseLoad(gear.Ammunition) ?? base['Ammo Load'],
    Mounts: base.Mounts.filter((m) => !occupied.includes(m)),
    FactoryMods: setup.factorySmartgun ? ['Smartgun System (Internal)'] : [],
  };
}

// ── Mods saved by the old Modify window (src/data/SR3/WeaponMods.json) ──
const LEGACY_SIMPLE = {
  'custom-finish': 'Custom Finish', 'embossing-engraving': 'Embossing/Engraving',
  'gas-vent-2': 'Gas Vent II', 'gas-vent-3': 'Gas Vent III', 'gas-vent-4': 'Gas Vent IV',
  'safe-target-system': 'Safe Target System', 'secondary-weapon': 'Secondary Weapon',
  'voice-activation': 'Voice Activation', 'biometric-safety': 'Biometric Safety', 'bipod': 'Bipod',
  'foregrip': 'Foregrip', 'full-auto': 'Full-Auto', 'laser-target-designator': 'Laser Target Designator',
  'personalized-grip': 'Personalized Grip', 'range-finder': 'Range Finder', 'remove-safety': 'Remove Safety',
  'remove-trigger': 'Remove Trigger', 'sawed-off-barrel': 'Sawed-Off Shotgun Barrel (Shop)',
  'shock-pads': 'Shock Pads', 'silencer': 'Silencer', 'sound-suppressor': 'Sound Suppressor',
  'stock-folding': 'Stock (Folding)', 'stock-rigid': 'Stock (Rigid)', 'tripod': 'Tripod',
  'ultrasound-sight': 'Ultrasound Sight', 'underbarrel-weight': 'Underbarrel Weight',
};
const LEGACY_OPTIONS = {
  'smartgun-internal': ['Smartgun System (Internal)', 'Smartgun System 2 (Internal)'],
  'smartgun-external': ['Smartgun System (External)', 'Smartgun System 2 (External)'],
  'laser-sight': ['Laser Sight (Low-power)', 'Laser Sight (High-power)'],
  'underbarrel-weapon': ['Underbarrel Weapon (Bayonet)', 'Underbarrel Weapon (Grapple Gun)',
    'Underbarrel Weapon (Grenade Launcher)', 'Underbarrel Weapon (Flamethrower)'],
};
const LEGACY_IMAGING = ['Flashlight', 'Gun Cam', 'Low-light', 'Magnification 1', 'Magnification 2', 'Magnification 3', 'Thermographic'];

function legacyEntry(old) {
  const idx = old.dpOptionIndex ?? 0;
  if (old.id === 'imaging-systems') return { key: 'Imaging System', types: [LEGACY_IMAGING[idx] ?? 'Magnification 1'] };
  if (old.id === 'extended-clip') return { key: 'Extended Clip', rounds: Math.max(1, parseInt(old.note, 10) || 1) };
  if (LEGACY_OPTIONS[old.id]) return { key: LEGACY_OPTIONS[old.id][idx] ?? LEGACY_OPTIONS[old.id][0] };
  if (LEGACY_SIMPLE[old.id]) return { key: LEGACY_SIMPLE[old.id] };
  return null;
}

// Converts old-format entries and gives any entry without a place a mount (or
// builds it in when it can be). Duplicates are dropped: each modification can
// be installed only once (CC p. 80).
export function normalizeMods(gear, setup, mods = []) {
  const frame = stockFrame(gear, setup);
  const out = [];
  for (const raw of mods) {
    const entry = raw?.key ? { ...raw } : legacyEntry(raw ?? {});
    if (!entry || !WeaponModifications[entry.key] || out.some((m) => m.key === entry.key)) continue;
    const mod = WeaponModifications[entry.key];
    if (frame && mod.mount.length && !entry.mount && !entry.builtIn) {
      const free = freeMountsFor(frame, { options: {}, mods: out }, entry.key);
      if (free.length) entry.mount = free[0];
      else if (mod.fcuR) entry.builtIn = true;
    }
    if (mod.fcuR && !mod.mount.length) entry.builtIn = true;
    out.push(entry);
  }
  return out;
}

export const isLegacyMods = (mods = []) => mods.some((m) => m && !m.key);

function applyModeChanges(modeText, changes) {
  let modes = parseModes(modeText);
  if (!modes.length) return modeText ?? '';
  for (const { from, to } of changes) {
    if (modes.includes(from)) modes = modes.filter((m) => m !== from);
    if (!modes.includes(to)) modes.push(to);
  }
  return ALL_MODES.filter((m) => modes.includes(m)).join('/');
}

function applyPower(damage, delta) {
  if (!delta) return damage;
  const m = String(damage ?? '').match(/^(\d+)(.*)$/);
  return m ? `${parseInt(m[1], 10) + delta}${m[2]}` : damage;
}

// Stats, cost and rule problems for a stock gun with its modifications.
export function computeCustomization(gear, setupIn, modsIn) {
  const setup = setupIn ?? gear?.weaponModSetup ?? defaultSetup(gear);
  const mods = normalizeMods(gear, setup, modsIn ?? gear?.weaponMods ?? []);
  const baseConceal = parseInt(gear?.Concealability ?? 0, 10) || 0;
  const frame = stockFrame(gear, setup);
  if (!frame) {
    return {
      setup, mods, frame: null, conceal: baseConceal, mode: gear?.Mode ?? '', damage: gear?.Damage ?? '',
      recoilComp: 0, dp: 0, cost: 0, fcuUsed: 0, fcuCap: 0, mountUse: {}, mounts: [],
      notes: [], buildNotes: [], errors: mods.length ? ['Choose the frame this gun is built on'] : [],
    };
  }
  const design = { options: {}, mods };
  const fx = modsEffect(frame, design, { ammoCap: parseAmmoCap(gear.Ammunition), clips: 1 });
  const fcuUsed = Math.round(-fx.fcu * 100) / 100;
  const errors = [...fx.errors];
  if (fcuUsed > frame.FCU + 1e-9) errors.push(`Not enough FCU: uses ${fcuUsed} of the ${frame.Key} frame's ${frame.FCU}`);
  return {
    setup, mods, frame,
    conceal: baseConceal + fx.conceal,
    mode: applyModeChanges(gear.Mode, fx.modeChanges),
    damage: applyPower(gear.Damage, fx.power),
    recoilComp: fx.rc,
    dp: fx.dp,
    cost: Math.round(fx.dp * STOCK_MARK_UP),
    fcuUsed,
    fcuCap: frame.FCU,
    mounts: fx.mounts,
    mountUse: fx.mountUse,
    notes: fx.notes,
    buildNotes: fx.buildNotes,
    errors,
  };
}

// Remaining FCU for a trial set of mods (used when adding a mod).
export function stockRemainingFcu(gear, setup) {
  return (trial) => {
    const c = computeCustomization(gear, setup, trial.mods);
    return c.fcuCap - c.fcuUsed;
  };
}
