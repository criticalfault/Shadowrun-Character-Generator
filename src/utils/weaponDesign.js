// Firearm design rules — Cannon Companion pp. 72–84 (SR3).
// Pure functions used by the Weapon Designer; no React here so the rules can be
// unit tested.
import weaponFrames from '../data/SR3/WeaponFrames';
import WeaponOptions, { AMMO_LOADING, AMMO_LOAD_LABELS, FIRING_MODE_COSTS, IMPROVED_AMMO } from '../data/SR3/WeaponOptions';
import WeaponModifications, { IMAGING_TYPES } from '../data/SR3/WeaponModifications';

export const MARK_UP = 5; // CC p. 78, Determine Final Cost
export const DAMAGE_LEVELS = { 1: 'L', 2: 'M', 3: 'S', 4: 'D', 7: 'S (Stun)' };

// Flechette ammunition raises the Damage Level one step, and a gun with flechette built
// into its Damage Code is marked (f) (SR3 p. 116). Canon flechette-only hold-outs from the
// hold-out frame (4L) are listed at 4M (f) and 5M (f) (CC p. 16).
export const flechetteDamageLevel = (lvl) => (lvl >= 1 && lvl < 4 ? lvl + 1 : lvl);

// Damage text for a design's stats, e.g. "M" or "M (f)". Older saved designs have no
// flechette flag and show as before.
export const formatDesignDamage = (stats = {}) => {
  const base = DAMAGE_LEVELS[stats.damageLevel] ?? stats.damageLevel ?? '';
  return stats.flechette ? `${base} (f)` : base;
};
const ALL_MODES = ['SS', 'SA', 'BF', 'FA'];

export function emptyDesign() {
  return { options: {}, ammoLoading: null, firingMode: null, ammoRounds: 0, metatype: 'Troll', mods: [] };
}

const round2 = (n) => Math.round(n * 100) / 100;
const parseModes = (s) => String(s).split('/').filter(Boolean);
const level = (design, name) => design.options?.[name] ?? 0;

export function finalLoad(frame, design) {
  if (design.ammoLoading && design.ammoLoading !== 'belt') return design.ammoLoading;
  return frame['Ammo Load'];
}

export function finalModes(frame, design) {
  const modes = design.firingMode ? parseModes(design.firingMode) : [...frame.Mode];
  return ALL_MODES.filter((m) => modes.includes(m));
}

export function frameMounts(frame, design) {
  // High-Velocity weapons cannot accept barrel mounts (CC p. 76).
  return (frame.Mounts ?? []).filter((m) => !(m === 'Barrel' && level(design, 'High-Velocity Capability') > 0));
}

export function optionCap(frame, name, design) {
  const frameCap = frame.Options?.[name] ?? 0;
  if (!frameCap) return 0;
  const opt = WeaponOptions[name];
  let cap = Math.min(frameCap, opt?.maxLevel ?? 1);
  // High-Velocity weapons may take one more level of Recoil Compensation (CC p. 77).
  if (name === 'Recoil Compensation' && level(design, 'High-Velocity Capability') > 0) cap += 1;
  return cap;
}

const installed = (design, key) => (design.mods ?? []).some((m) => m.key === key);

// Why a design option can't be taken right now (null when it can).
export function optionBlockReason(frame, design, name) {
  if (!frame.Options?.[name]) return 'Not available for this frame';
  const opt = WeaponOptions[name] ?? {};
  const clash = (opt.incompatibleWith ?? []).find((o) => level(design, o) > 0);
  if (clash) return `Not compatible with ${clash}`;
  const load = finalLoad(frame, design);
  const modes = finalModes(frame, design);
  if (name === 'High-Velocity Capability' && !(modes.includes('BF') && modes.includes('FA')))
    return 'Weapon must fire both burst and full-auto';
  if (name === 'Selectable Clip' && load !== 'c') return 'Clip-fed weapons only';
  if (name === 'Improved Ammo Capacity' && !['m', 'cy'].includes(load)) return 'Cylinder or internal magazine only';
  if (name === 'Ceramic Components' && installed(design, 'Custom Finish')) return 'Not compatible with Custom Finish';
  return null;
}

export function modDp(frame, mod) {
  if (mod.dpFrameMultiplier) return Math.round(frame.DPV * mod.dpFrameMultiplier * 100) / 100;
  return mod.dp ?? 0;
}

function modUsesFcu(mod, entry) {
  return !mod.fcuR || entry.builtIn;
}

// Why a modification can't be on this design (null when it can). Pass the
// index of an installed entry to check it against everything except itself.
export function modBlockReason(frame, design, key, selfIndex = -1) {
  const mod = WeaponModifications[key];
  if (!mod) return 'Unknown modification';
  const others = (design.mods ?? []).filter((_, i) => i !== selfIndex);
  // FactoryMods: equipment a stock gun already has (e.g. a built-in smartlink).
  const has = (k) => others.some((m) => m.key === k) || (frame.FactoryMods ?? []).includes(k);
  if (selfIndex < 0 && installed(design, key)) return 'Already installed (each modification once per gun)';
  if (mod.customizeOnly && !frame.Stock) return 'Only for existing guns, not new designs (CC p. 78)';
  if (mod.classes && !mod.classes.includes(frame.Class)) return 'Not available for this frame';
  if (mod.excludeClasses?.includes(frame.Class)) return 'Not available for this frame';
  if (mod.allowedFrames && !mod.allowedFrames.includes(frameKeyOf(frame))) return 'Not available for this frame';
  if (mod.requiresMods) {
    const missing = mod.requiresMods.find((k) => !has(k));
    if (missing) return `Requires ${missing}`;
  }
  if (mod.requiresAnyMods && !mod.requiresAnyMods.some(has)) return `Requires ${mod.requiresAnyMods.length > 2 ? 'a smartgun system' : 'an internal smartgun system'}`;
  const clash = others.find((m) => (mod.incompatibleWith ?? []).includes(m.key) || (WeaponModifications[m.key]?.incompatibleWith ?? []).includes(key));
  if (clash) return `Not compatible with ${clash.key}`;
  const optClash = (mod.incompatibleOptions ?? []).find((o) => level(design, o) > 0);
  if (optClash) return `Not compatible with ${optClash}`;
  const load = finalLoad(frame, design);
  if (mod.requiresLoad && load !== mod.requiresLoad) return `${AMMO_LOAD_LABELS[mod.requiresLoad]}-fed weapons only`;
  if (mod.excludeLoads?.includes(load)) return `Not for ${AMMO_LOAD_LABELS[load].toLowerCase()} weapons`;
  if (mod.requiresModes && !mod.requiresModes.some((m) => finalModes(frame, design).includes(m)))
    return `Weapon must have ${mod.requiresModes.join(' or ')} mode`;
  return null;
}

export function frameKeyOf(frame) {
  return frame.Key ?? Object.keys(weaponFrames).find((k) => weaponFrames[k] === frame);
}

export function usedMounts(design, selfIndex = -1) {
  return (design.mods ?? [])
    .filter((m, i) => i !== selfIndex && m.mount && !m.builtIn)
    .map((m) => m.mount);
}

export function freeMountsFor(frame, design, key, selfIndex = -1) {
  const mod = WeaponModifications[key];
  const used = usedMounts(design, selfIndex);
  return (mod?.mount ?? []).filter((m) => frameMounts(frame, design).includes(m) && !used.includes(m));
}

// A new entry for an installed modification with sensible defaults, or null
// with a reason when it has nowhere to go.
export function newModEntry(frame, design, key, remainingFcu = (trial) => computeWeaponDesign(frameKeyOf(frame), trial).fcuRemaining) {
  const mod = WeaponModifications[key];
  const reason = modBlockReason(frame, design, key);
  if (reason) return { entry: null, reason };
  const entry = { key };
  if (mod.mount.length) {
    const free = freeMountsFor(frame, design, key);
    if (free.length) entry.mount = free[0];
    else if (mod.fcuR) entry.builtIn = true;
    else return { entry: null, reason: `No free ${mod.mount.join('/').toLowerCase()} mount` };
  } else if (mod.fcuR) {
    // No mount to attach to, so it has to be built in.
    entry.builtIn = true;
  }
  if (mod.dpPerRound) entry.rounds = 1;
  if (mod.imaging) entry.types = ['Magnification 1'];
  const trial = { ...design, mods: [...(design.mods ?? []), entry] };
  if (remainingFcu(trial) < 0) {
    return { entry: null, reason: 'Not enough FCU' };
  }
  return { entry, reason: null };
}

export function computeWeaponDesign(frameKey, design = emptyDesign()) {
  const frame = weaponFrames[frameKey];
  if (!frame) throw new Error(`Unknown frame ${frameKey}`);
  const errors = [];
  const notes = [];
  const buildNotes = [];

  let power = frame.Power;
  let conceal = frame.Concealability;
  let weight = frame.Weight;
  let fcu = frame.FCU;
  let dp = frame.DPV;
  let rc = 0;
  let ammoCap = frame['Ammo Cap'];
  const addConceal = (n) => { if (conceal != null && n) conceal += n; };

  // Ammo loading (CC p. 74)
  const baseLoad = frame['Ammo Load'];
  let belt = false;
  if (design.ammoLoading) {
    const code = design.ammoLoading;
    const cost = AMMO_LOADING[code];
    if (!cost || !(frame.AmmoLoading ?? []).includes(code)) {
      errors.push(`Ammo Loading (${AMMO_LOAD_LABELS[code] ?? code}) is not available for this frame`);
    } else if (code === 'belt') {
      belt = true;
      dp += cost.dp;
    } else {
      dp += cost.dp - (AMMO_LOADING[baseLoad]?.dp ?? 0);
      addConceal(cost.conceal);
      ammoCap = Math.min(ammoCap, cost.ammoCap);
    }
  }
  const load = finalLoad(frame, design);

  // Firing mode (CC p. 75)
  const baseModes = frame.Mode;
  if (design.firingMode) {
    if (!(frame.FiringModes ?? []).includes(design.firingMode)) {
      errors.push(`Firing Mode ${design.firingMode} is not available for this frame`);
    } else {
      const target = parseModes(design.firingMode);
      for (const m of target.filter((x) => !baseModes.includes(x))) {
        dp += FIRING_MODE_COSTS[m].dp;
        fcu += FIRING_MODE_COSTS[m].fcu;
        weight += FIRING_MODE_COSTS[m].weight;
      }
      for (const m of baseModes.filter((x) => !target.includes(x))) dp -= FIRING_MODE_COSTS[m].dp;
    }
  }
  const modes = finalModes(frame, design);

  // Levelled and single design options
  for (const [name, lvl] of Object.entries(design.options ?? {})) {
    if (!lvl) continue;
    const opt = WeaponOptions[name];
    if (!opt || opt.special === 'rounds') continue;
    const cap = optionCap(frame, name, design);
    const reason = optionBlockReason(frame, design, name);
    if (reason) errors.push(`${name}: ${reason}`);
    else if (lvl > cap) errors.push(`${name}: at most ${cap} level${cap === 1 ? '' : 's'} on this frame`);
    dp += (opt.dp ?? 0) * lvl;
    fcu += (opt.fcu ?? 0) * lvl;
    weight += (opt.weight ?? 0) * lvl;
    addConceal((opt.conceal ?? 0) * lvl);
    rc += (opt.rc ?? 0) * lvl;
    power += (opt.power ?? 0) * lvl;
    if (opt.special === 'metatype') notes.push(`Metahuman Design (${design.metatype ?? 'Troll'}): ${opt.note}`);
    else if (opt.note) notes.push(`${name}${opt.maxLevel > 1 ? ` ${lvl}` : ''}: ${opt.note}`);
  }

  // Improved Ammo Capacity (CC p. 76)
  const rounds = Math.max(0, Math.floor(design.ammoRounds ?? 0));
  if (rounds > 0) {
    const reason = optionBlockReason(frame, design, 'Improved Ammo Capacity');
    if (reason) errors.push(`Improved Ammo Capacity: ${reason}`);
    const max = IMPROVED_AMMO.maxTotal[load];
    if (max != null && ammoCap + rounds > max) errors.push(`Improved Ammo Capacity: ${AMMO_LOAD_LABELS[load]} holds at most ${max} rounds`);
    dp += IMPROVED_AMMO.dpPerRound * rounds;
    fcu += IMPROVED_AMMO.fcuPer2Rounds * Math.floor(rounds / 2);
    addConceal(IMPROVED_AMMO.concealPer4Rounds * Math.floor(rounds / 4));
    ammoCap += rounds;
  }

  // Modifications (CC pp. 78–84)
  const clips = level(design, 'Selectable Clip') > 0 ? 2 : 1;
  const fx = modsEffect(frame, design, { ammoCap, clips });
  dp += fx.dp; fcu += fx.fcu; weight += fx.weight; rc += fx.rc; power += fx.power;
  addConceal(fx.conceal);
  ammoCap = fx.ammoCap;
  errors.push(...fx.errors);
  notes.push(...fx.notes);
  buildNotes.push(...fx.buildNotes);
  const { mounts, mountUse } = fx;

  if (fcu < -1e-9) errors.push(`Not enough FCU: ${round2(-fcu)} over the frame's space`);

  const loadText = clips === 2 ? `(${load})/(${load})` : `(${load})`;
  const flechette = level(design, 'Flechette Only') > 0;
  return {
    power,
    damageLevel: flechette ? flechetteDamageLevel(frame['Damage Level']) : frame['Damage Level'],
    flechette,
    mode: modes,
    concealability: conceal,
    weight: round2(weight),
    ammoCap: clips === 2 ? `${ammoCap}/${ammoCap}` : String(ammoCap),
    ammoLoad: belt ? `${loadText} + belt` : loadText,
    fcu: round2(fcu),
    fcuRemaining: round2(fcu),
    dp: round2(dp),
    rc,
    finalCost: Math.round(dp * MARK_UP),
    mounts,
    mountUse,
    notes,
    buildNotes,
    errors,
  };
}

// Effect of the installed modifications on a gun: used for new designs and for
// customizing stock guns (src/utils/weaponCustomize.js).
export function modsEffect(frame, design, { ammoCap = 0, clips = 1 } = {}) {
  const fx = { dp: 0, fcu: 0, weight: 0, conceal: 0, rc: 0, power: 0, ammoCap, modeChanges: [], errors: [], notes: [], buildNotes: [], mountUse: {} };
  const mounts = frameMounts(frame, design);
  fx.mounts = mounts;
  (design.mods ?? []).forEach((entry, i) => {
    const mod = WeaponModifications[entry.key];
    if (!mod) { fx.errors.push(`Unknown modification ${entry.key}`); return; }
    const reason = modBlockReason(frame, design, entry.key, i);
    if (reason) fx.errors.push(`${entry.key}: ${reason}`);
    if ((design.mods ?? []).findIndex((m) => m.key === entry.key) !== i) fx.errors.push(`${entry.key}: installed more than once`);

    if (mod.mount.length && !entry.builtIn) {
      if (!entry.mount || !mod.mount.includes(entry.mount)) fx.errors.push(`${entry.key}: choose a ${mod.mount.join(' or ').toLowerCase()} mount`);
      else if (!mounts.includes(entry.mount)) fx.errors.push(`${entry.key}: no free ${entry.mount.toLowerCase()} mount on this weapon`);
      else if (fx.mountUse[entry.mount]) fx.errors.push(`${entry.key}: ${entry.mount.toLowerCase()} mount already holds ${fx.mountUse[entry.mount]}`);
      else fx.mountUse[entry.mount] = entry.key;
    }
    if (entry.builtIn && !mod.fcuR) fx.errors.push(`${entry.key}: cannot be built in`);

    let thisDp;
    if (mod.dpPerRound) {
      const r = Math.max(0, Math.floor(entry.rounds ?? 0));
      if (r < 1) fx.errors.push(`${entry.key}: enter the rounds added`);
      if (fx.ammoCap + r > mod.maxClipRounds) fx.errors.push(`${entry.key}: clips hold at most ${mod.maxClipRounds} rounds`);
      thisDp = mod.dpPerRound * r * clips;
      fx.ammoCap += r;
    } else if (mod.imaging) {
      const types = (entry.types ?? []).filter((t) => IMAGING_TYPES[t]);
      if (types.length < 1 || types.length > mod.maxTypes) fx.errors.push(`${entry.key}: choose 1 to ${mod.maxTypes} imaging types`);
      thisDp = types.reduce((s, t) => s + IMAGING_TYPES[t].dp, 0);
      // FCU and DP add up for a combined scope (CC p. 82).
      if (modUsesFcu(mod, entry)) fx.fcu += mod.fcu * Math.max(1, types.length);
      // Concealability for a combined scope is not given; use the largest single penalty.
      fx.conceal += Math.min(0, ...types.map((t) => IMAGING_TYPES[t].conceal));
    } else {
      thisDp = modDp(frame, mod);
    }
    fx.dp += thisDp;
    if (!mod.imaging && modUsesFcu(mod, entry)) fx.fcu += mod.fcu ?? 0;
    fx.weight += mod.weight ?? 0;
    // A silencer or sound suppressor built into the barrel doesn't cost Concealability:
    // CC p. 83 lists no Concealability change for either, and the Ares Viper Slivergun's
    // built-in silencer leaves it at 6, like other heavy pistols (SR3 p. 279). The -2 is
    // for the attachable accessory (SR3 p. 281).
    if (!mod.imaging) fx.conceal += entry.builtIn && mod.builtInConceal !== undefined ? mod.builtInConceal : (mod.conceal ?? 0);
    fx.rc += mod.rc ?? 0;
    fx.power += mod.power ?? 0;
    if (mod.modeChange) fx.modeChanges.push(mod.modeChange);
    const label = mod.imaging ? `Imaging System (${(entry.types ?? []).join(' + ')})` : entry.key;
    if (mod.note) fx.notes.push(`${label}: ${mod.note}`);
    fx.buildNotes.push({ name: label, skill: mod.skill, time: mod.hours, tn: mod.tn, tools: mod.tools, dp: thisDp });
  });
  return fx;
}
