import weaponFrames from '../data/SR3/WeaponFrames';
import {
  computeWeaponDesign, emptyDesign, optionCap, optionBlockReason, modBlockReason, newModEntry,
} from './weaponDesign';

const design = (over = {}) => ({ ...emptyDesign(), ...over });

describe('Ares Thunderer worked example (CC pp. 74–78)', () => {
  const thunderer = design({
    ammoLoading: 'c',
    firingMode: 'SA/BF',
    options: { 'Heavy Barrel': 1, 'Increased Power': 2, 'Selectable Clip': 1, 'Metahuman Design': 1 },
  });

  test('design options come to the book DPV of 475', () => {
    const s = computeWeaponDesign('Shotgun', thunderer);
    expect(s.dp).toBe(475);
    expect(s.power).toBe(10);
    expect(s.mode).toEqual(['SA', 'BF']);
    expect(s.concealability).toBe(1);
    expect(s.errors).toEqual([]);
  });

  test('with extended clips, foregrip and shock pads it reaches 585 DP and 2,925 nuyen', () => {
    const s = computeWeaponDesign('Shotgun', {
      ...thunderer,
      mods: [
        { key: 'Extended Clip', rounds: 5 },
        { key: 'Foregrip', mount: 'Under' },
        { key: 'Shock Pads' },
      ],
    });
    expect(s.dp).toBe(585);
    expect(s.finalCost).toBe(2925);
    expect(s.rc).toBe(3);
    expect(s.ammoLoad).toBe('(c)/(c)');
    expect(s.concealability).toBe(0);
    expect(s.errors).toEqual([]);
  });
});

describe('levelled design options', () => {
  test('frame caps limit levels', () => {
    const shotgun = weaponFrames['Shotgun'];
    const sniper = weaponFrames['Sniper Rifle'];
    expect(optionCap(shotgun, 'Ceramic Components', design())).toBe(1);
    expect(optionCap(sniper, 'Ceramic Components', design())).toBe(3);
    expect(optionCap(weaponFrames['Machine Pistol'], 'Improved FCU', design())).toBe(6);
    expect(optionCap(weaponFrames['Assault Rifle'], 'Improved FCU', design())).toBe(1);
  });

  test('levels stack their costs', () => {
    const s = computeWeaponDesign('Sniper Rifle', design({ options: { 'Ceramic Components': 3 } }));
    expect(s.dp).toBe(800 + 60);
    expect(s.fcu).toBe(1.75);
    expect(s.errors).toEqual([]);
  });

  test('going over the frame cap is an error', () => {
    const s = computeWeaponDesign('Shotgun', design({ options: { 'Ceramic Components': 2 } }));
    expect(s.errors.join(' ')).toMatch(/at most 1 level/);
  });

  test('High-Velocity raises the Recoil Compensation cap by one and removes the barrel mount', () => {
    const smg = weaponFrames['Submachine Gun'];
    const hv = design({ firingMode: 'SA/BF/FA', options: { 'High-Velocity Capability': 1 } });
    expect(optionCap(smg, 'Recoil Compensation', hv)).toBe(3);
    expect(computeWeaponDesign('Submachine Gun', hv).mounts).toEqual(['Top', 'Under']);
  });

  test('High-Velocity needs burst and full-auto', () => {
    expect(optionBlockReason(weaponFrames['Submachine Gun'], design(), 'High-Velocity Capability')).toMatch(/burst and full-auto/);
  });

  test('Bullpup and Improved Concealability exclude each other', () => {
    expect(optionBlockReason(weaponFrames['Assault Rifle'], design({ options: { 'Bullpup Configuration': 1 } }), 'Improved Concealability')).toMatch(/Bullpup/);
  });
});

describe('ammo and firing mode', () => {
  test('firing mode change pays for new modes and returns dropped ones (SMG SA/BF to BF/FA)', () => {
    const s = computeWeaponDesign('Submachine Gun', design({ firingMode: 'BF/FA' }));
    expect(s.dp).toBe(100 + 120 - 5);
  });

  test('Improved Ammo Capacity costs per round and is capped by the magazine', () => {
    const ok = computeWeaponDesign('Shotgun', design({ ammoRounds: 5 }));
    expect(ok.dp).toBe(130 + 10);
    expect(ok.fcu).toBe(2.5 - 0.5);
    expect(ok.concealability).toBe(3 - 1);
    expect(ok.errors).toEqual([]);
    const over = computeWeaponDesign('Shotgun', design({ ammoRounds: 6 }));
    expect(over.errors.join(' ')).toMatch(/at most 10/);
  });

  test('Improved Ammo Capacity is not for clip weapons', () => {
    const s = computeWeaponDesign('Heavy Pistol', design({ ammoRounds: 2 }));
    expect(s.errors.join(' ')).toMatch(/Cylinder or internal magazine/);
  });
});

describe('modifications', () => {
  test('a modification cannot be installed twice', () => {
    const d = design({ mods: [{ key: 'Personalized Grip' }] });
    expect(modBlockReason(weaponFrames['Heavy Pistol'], d, 'Personalized Grip')).toMatch(/Already installed/);
    const s = computeWeaponDesign('Heavy Pistol', { ...d, mods: [{ key: 'Personalized Grip' }, { key: 'Personalized Grip' }] });
    expect(s.errors.join(' ')).toMatch(/more than once/);
  });

  test('one item per mount location', () => {
    const s = computeWeaponDesign('Heavy Pistol', design({ mods: [
      { key: 'Gas Vent II', mount: 'Barrel' },
      { key: 'Silencer', mount: 'Barrel' },
    ] }));
    expect(s.errors.join(' ')).toMatch(/barrel mount already holds Gas Vent II/);
  });

  test('(r) items can be built in instead of mounted, then use FCU', () => {
    const mounted = computeWeaponDesign('Heavy Pistol', design({ mods: [{ key: 'Laser Sight (Low-power)', mount: 'Top' }] }));
    const builtIn = computeWeaponDesign('Heavy Pistol', design({ mods: [{ key: 'Laser Sight (Low-power)', builtIn: true }] }));
    expect(mounted.fcu).toBe(2);
    expect(builtIn.fcu).toBe(1.75);
    expect(builtIn.errors).toEqual([]);
  });

  test('new entries fall back to built in when the mounts are full', () => {
    const frame = weaponFrames['Heavy Pistol'];
    const d = design({ mods: [{ key: 'Smartgun System (External)', mount: 'Top' }] });
    const { entry } = newModEntry(frame, d, 'Range Finder');
    expect(entry).toEqual({ key: 'Range Finder', builtIn: true });
  });

  test('running out of FCU is an error', () => {
    const s = computeWeaponDesign('Hold-Out Pistol', design({ mods: [
      { key: 'Smartgun System (Internal)' },
      { key: 'Biometric Safety' },
      { key: 'Secondary Weapon' },
    ] }));
    expect(s.errors.join(' ')).toMatch(/Not enough FCU/);
  });

  test('internal smartgun DP follows the frame DPV', () => {
    expect(computeWeaponDesign('Heavy Pistol', design({ mods: [{ key: 'Smartgun System 2 (Internal)' }] })).dp).toBe(120 + 180);
  });

  test('combined imaging scope adds DP and FCU but takes one mount', () => {
    const s = computeWeaponDesign('Assault Rifle', design({ mods: [
      { key: 'Imaging System', mount: 'Top', builtIn: false, types: ['Low-light', 'Thermographic', 'Magnification 2'] },
    ] }));
    expect(s.dp).toBe(225 + 760);
    expect(s.mountUse).toEqual({ Top: 'Imaging System' });
    expect(s.errors).toEqual([]);
  });

  test('frame and requirement restrictions', () => {
    expect(modBlockReason(weaponFrames['Submachine Gun'], design(), 'Bipod')).toBeTruthy();
    expect(modBlockReason(weaponFrames['Assault Rifle'], design(), 'Tripod')).toBeTruthy();
    expect(modBlockReason(weaponFrames['Heavy Pistol'], design(), 'Underbarrel Weapon (Bayonet)')).toBeTruthy();
    expect(modBlockReason(weaponFrames['Heavy Pistol'], design(), 'Secondary Weapon')).toMatch(/Biometric Safety/);
    expect(modBlockReason(weaponFrames['Heavy Pistol'], design(), 'Range Finder')).toMatch(/smartgun/);
    expect(modBlockReason(weaponFrames['Heavy Pistol'], design(), 'Sound Suppressor')).toMatch(/BF or FA/);
    expect(modBlockReason(weaponFrames['Shotgun'], design(), 'Silencer')).toBeTruthy();
    expect(modBlockReason(weaponFrames['Assault Rifle'], design(), 'Stock (Rigid)')).toBeTruthy();
    expect(modBlockReason(weaponFrames['Heavy Pistol'], design({ options: { 'Ceramic Components': 1 } }), 'Custom Finish')).toMatch(/Ceramic/);
  });
});

describe('PR #222 follow-up: flechette and built-in silencers', () => {
  const { formatDesignDamage } = require('./weaponDesign');

  test('Flechette Only raises the Damage Level one step and marks it (f) (SR3 p. 116, CC p. 16)', () => {
    const plain = computeWeaponDesign('Hold-Out Pistol', design());
    const fl = computeWeaponDesign('Hold-Out Pistol', design({ options: { 'Flechette Only': 1 } }));
    expect(plain.damageLevel).toBe(1);
    expect(formatDesignDamage(plain)).toBe('L');
    expect(fl.damageLevel).toBe(2);
    expect(fl.flechette).toBe(true);
    expect(formatDesignDamage(fl)).toBe('M (f)');
    expect(formatDesignDamage({ power: 9, damageLevel: 2 })).toBe('M'); // older saved designs
  });

  test('Flechette Only on a heavy pistol gives 9S (f), like the Ares Viper (SR3 p. 279)', () => {
    const s = computeWeaponDesign('Heavy Pistol', design({ options: { 'Flechette Only': 1 } }));
    expect(s.power).toBe(9);
    expect(formatDesignDamage(s)).toBe('S (f)');
  });

  test('a silencer built into the barrel costs no Concealability; a mounted one costs 2', () => {
    const base = computeWeaponDesign('Heavy Pistol', design()).concealability;
    const builtIn = computeWeaponDesign('Heavy Pistol', design({ mods: [{ key: 'Silencer', builtIn: true }] }));
    const mounted = computeWeaponDesign('Heavy Pistol', design({ mods: [{ key: 'Silencer', mount: 'Barrel' }] }));
    expect(builtIn.errors).toEqual([]);
    expect(builtIn.concealability).toBe(base);
    expect(mounted.concealability).toBe(base - 2);
  });

  test('a built-in sound suppressor costs no Concealability either', () => {
    const d = (entry) => design({ firingMode: 'BF/FA', mods: [entry] });
    const base = computeWeaponDesign('Submachine Gun', design({ firingMode: 'BF/FA' }));
    const builtIn = computeWeaponDesign('Submachine Gun', d({ key: 'Sound Suppressor', builtIn: true }));
    expect(builtIn.concealability).toBe(base.concealability);
  });
});
