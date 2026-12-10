import {
  parseStockMounts, modMounts, getVehicleMounts, mountPointUsage, classifyWeapon, canMount,
  parseAmmoRating, ammoCapacity, mountWeapon, unmountWeapon, fireMountedWeapon, reloadMountedWeapon,
  updateMountedWeapon, gearWeapons, mountedCounts, availableCount, orphanedWeapons,
} from './vehicleWeaponMounts';

const doberman = {
  name: 'GM-Nissan Doberman',
  'Body/Armor': '2/6',
  Notes: 'Remote-Control Interface, Rigger Adaptation, External Fixed Firmpoint(0.4 CF Ammo Bin), Remote Micro-turret(1 CF Ammo Bin)',
  vehicleMods: [],
};

describe('parseStockMounts', () => {
  test('reads a firmpoint and its ammo bin, skips turrets', () => {
    const mounts = parseStockMounts(doberman.Notes);
    expect(mounts).toHaveLength(1);
    expect(mounts[0]).toMatchObject({ key: 'stock-firmpoint-1', type: 'firmpoint', location: 'External', defaultBinCF: 0.4 });
  });

  test('reads counts, pintle and ring mounts, lowercase hardpoints', () => {
    expect(parseStockMounts('Gas Enviroseal, 2 Pintle Mounts').map((m) => m.type)).toEqual(['pintle', 'pintle']);
    expect(parseStockMounts('Partial Basic Living Amenities, folding Bench Seats, Ring Mount')[0].type).toBe('ring');
    expect(parseStockMounts('Remote-Control Interface; fixed hardpoint (weapon not incl.); mech arm')[0].type).toBe('hardpoint');
    expect(parseStockMounts('External Fixed Hardpoint w/MMG(w/GasVent-III and 500 rds. ammo)')[0].type).toBe('hardpoint');
  });

  test('reads hardpoints without "Fixed" and per-wing mounts', () => {
    expect(parseStockMounts('VTOL, Anti-Theft System (Rating 6), 2 External Hardpoints').map((m) => m.type)).toEqual(['hardpoint', 'hardpoint']);
    expect(parseStockMounts('4 External Rocket Mounts and 1 Fixed Firmpoint on each Wing (8 mounts and 2 firmpoints total)')).toHaveLength(2);
    expect(parseStockMounts('Can carry 1 under-chin hardpoint or 1 hardpoint each side (+30,000¥)')).toEqual([]);
  });

  test('stock launch control systems use mount points', () => {
    const v = { 'Body/Armor': '4/2', Notes: '2 External Fixed Hardpoints, 3 Medium Launch Control Systems' };
    expect(mountPointUsage(v)).toEqual({ used: 7, body: 4, over: true });
  });

  test('skips optional mounts and handles empty notes', () => {
    expect(parseStockMounts('Remote Popup Micro-Turret (weapon n/i), optional pintle mount for pilot')).toEqual([]);
    expect(parseStockMounts(undefined)).toEqual([]);
  });
});

describe('mount points', () => {
  test('mods add slots with stable keys', () => {
    const mounts = modMounts([{ id: 'fixed-mount-ext-firmpoint' }, { id: 'armor' }, { id: 'fixed-mount-ext-firmpoint' }, { id: 'ring-mount' }]);
    expect(mounts.map((m) => m.key)).toEqual(['mod-fixed-mount-ext-firmpoint-1', 'mod-fixed-mount-ext-firmpoint-2', 'mod-ring-mount-1']);
  });

  test('hardpoint = 2, firmpoint = 1, launch control counts, limit is Body', () => {
    const v = { ...doberman, vehicleMods: [{ id: 'fixed-mount-int-hardpoint' }] };
    expect(mountPointUsage(v)).toEqual({ used: 3, body: 2, over: true });
    const w = { ...doberman, vehicleMods: [{ id: 'launch-control-medium' }] };
    expect(mountPointUsage(w)).toEqual({ used: 2, body: 2, over: false });
    expect(getVehicleMounts(w)).toHaveLength(1);
  });
});

describe('classifyWeapon', () => {
  test('uses SR3 name codes', () => {
    expect(classifyWeapon({ Name: 'Ingram Valiant   (LMG)' })).toBe('light');
    expect(classifyWeapon({ Name: 'Ultimax MMG(MMG)' })).toBe('mg');
    expect(classifyWeapon({ Name: 'Panther Assault Cannon  (ACan)' })).toBe('cannon');
    expect(classifyWeapon({ Name: 'Ares Predator II (HPist)' })).toBe('light');
    expect(classifyWeapon({ Name: 'IWS Multi-Launcher (MisLn)' })).toBe('launcher');
  });

  test('falls back to keywords for SR2 names', () => {
    expect(classifyWeapon({ Name: 'Ingram Valiant' })).toBe('light');
    expect(classifyWeapon({ Name: 'Ultimax HMG' })).toBe('mg');
    expect(classifyWeapon({ Name: 'Panther Assault Cannon' })).toBe('cannon');
    expect(classifyWeapon({ Name: 'BudgetArms Laser-Niner' })).not.toBe('laser');
    expect(classifyWeapon({ Name: 'Mystery Boomstick' })).toBe('unknown');
  });

  test('uses vehicle weapon types and manual overrides', () => {
    expect(classifyWeapon({ Name: 'Ares Vengeance Minigun' }, { 'Ares Vengeance Minigun': 'MMG' })).toBe('mg');
    expect(classifyWeapon({ Name: 'Ares Vigilant Autocannon' }, { 'Ares Vigilant Autocannon': 'Autocannon' })).toBe('vehicle');
    expect(classifyWeapon({ Name: 'Mystery Boomstick', weaponClass: 'mg' })).toBe('mg');
  });
});

describe('canMount', () => {
  test('firmpoints take LMG and smaller only', () => {
    expect(canMount('firmpoint', 'light').ok).toBe(true);
    expect(canMount('firmpoint', 'mg')).toMatchObject({ ok: false });
    expect(canMount('pintle', 'cannon').ok).toBe(false);
  });

  test('hardpoints take everything, ring mounts only man-portable', () => {
    for (const cls of ['light', 'mg', 'cannon', 'launcher', 'laser', 'vehicle']) expect(canMount('hardpoint', cls).ok).toBe(true);
    expect(canMount('ring', 'mg').ok).toBe(true);
    expect(canMount('ring', 'vehicle').ok).toBe(false);
  });

  test('unclassified weapons must be classified first', () => {
    expect(canMount('hardpoint', 'unknown')).toEqual({ ok: false, reason: 'Choose a weapon class first' });
  });
});

describe('ammo', () => {
  test('parses ammo ratings', () => {
    expect(parseAmmoRating('40(c)/Belt')).toEqual({ rating: 40, belt: true });
    expect(parseAmmoRating('Belt')).toEqual({ rating: 0, belt: true });
    expect(parseAmmoRating('35(c) or belt')).toEqual({ rating: 35, belt: true });
  });

  test('mount holds twice the Ammo rating plus bins', () => {
    expect(ammoCapacity({ Ammunition: '50(c)' }, 'light', 0.4)).toMatchObject({ base: 100, bins: 4000, total: 4100 });
    expect(ammoCapacity({ Ammunition: '40(c)/Belt' }, 'mg', 1)).toMatchObject({ base: 80, bins: 1000, total: 1080 });
    expect(ammoCapacity({ Ammunition: 'Belt' }, 'cannon', 0.2)).toMatchObject({ base: 0, bins: 20, total: 20 });
    expect(ammoCapacity({ Ammunition: '4(m)' }, 'launcher', 1)).toMatchObject({ base: 8, bins: 0, binsApply: false });
  });

  test('mount, fire, reload, unmount', () => {
    const [mount] = getVehicleMounts(doberman);
    let v = mountWeapon(doberman, mount, { Name: 'Ingram Valiant (LMG)', Ammunition: '50(c)', Damage: '7S', Mode: 'BF/FA', uid: 'g1' }, 'light');
    expect(v.mountedWeapons[mount.key]).toMatchObject({ name: 'Ingram Valiant (LMG)', binCF: 0.4, ammoLoaded: 4100, gearUid: 'g1' });
    v = fireMountedWeapon(v, mount.key, 'FA');
    v = fireMountedWeapon(v, mount.key, 'BF');
    expect(v.mountedWeapons[mount.key].ammoLoaded).toBe(4087);
    v = updateMountedWeapon(v, mount.key, { ammoLoaded: 99999 });
    expect(v.mountedWeapons[mount.key].ammoLoaded).toBe(4100);
    v = updateMountedWeapon(v, mount.key, { ammoLoaded: 5, binCF: 0 });
    v = fireMountedWeapon(v, mount.key, 'FA');
    expect(v.mountedWeapons[mount.key].ammoLoaded).toBe(0);
    v = reloadMountedWeapon(v, mount.key);
    expect(v.mountedWeapons[mount.key].ammoLoaded).toBe(100);
    v = unmountWeapon(v, mount.key);
    expect(v.mountedWeapons).toEqual({});
  });
});

describe('gear availability', () => {
  test('lists only firearm-type gear', () => {
    const gear = [
      { Name: 'Ingram Valiant (LMG)', Type: 'Firearms', Damage: '7S', Ammunition: '50(c)' },
      { Name: 'Katana', Type: 'Melee weapons', Damage: '(STR+3)M' },
      { Name: 'Armor Jacket', Type: 'Clothing and Armor', Ballistic: 5 },
    ];
    expect(gearWeapons(gear).map((g) => g.Name)).toEqual(['Ingram Valiant (LMG)']);
  });

  test('a weapon mounted once is no longer available', () => {
    const weapon = { Name: 'Ingram Valiant (LMG)', uid: 'g1', Amount: 1 };
    const [mount] = getVehicleMounts(doberman);
    const v = mountWeapon(doberman, mount, weapon, 'light');
    expect(availableCount(weapon, mountedCounts([], [v]))).toBe(0);
    expect(availableCount({ ...weapon, Amount: 2 }, mountedCounts([], [v]))).toBe(1);
    expect(availableCount(weapon, mountedCounts([], [doberman]))).toBe(1);
  });

  test('weapons on a removed mount are reported, not counted', () => {
    const v = { ...doberman, mountedWeapons: { 'mod-ring-mount-1': { name: 'Ultimax MMG(MMG)', gearUid: 'g2' } } };
    expect(orphanedWeapons(v).map((w) => w.key)).toEqual(['mod-ring-mount-1']);
    expect(mountedCounts([v], [])).toEqual({});
  });
});
