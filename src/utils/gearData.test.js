import fs from 'fs';
import path from 'path';
import { renderHook, waitFor } from '@testing-library/react';
import { createGearLoader, useGearData } from './gearData';

const cat = (name, n = 1) => ({ Name: name, attributes: ['Name'], entries: Array.from({ length: n }, (_, i) => ({ Name: `${name} ${i}` })) });

// A fake split edition: importers count their calls so tests can see what was fetched.
function fakeSplit() {
  const calls = {};
  const files = {};
  const index = [
    { category: 'Melee weapons', file: 'melee.json' },
    { category: 'Firearms', file: 'firearms.json' },
    { category: 'Vehicle Weapons', file: 'vw.json' },
  ];
  for (const e of index) {
    files[`dir/${e.file}`] = jest.fn(() => {
      calls[e.category] = (calls[e.category] ?? 0) + 1;
      return Promise.resolve({ default: cat(e.category) });
    });
  }
  return { cfg: { index, files, dir: 'dir' }, calls };
}

describe('createGearLoader: split editions (SR3)', () => {
  test('nothing is fetched until asked for', () => {
    const { cfg, calls } = fakeSplit();
    createGearLoader({ split: { SR3: cfg } });
    expect(calls).toEqual({});
  });

  test('loads every category in index order', async () => {
    const { cfg } = fakeSplit();
    const { loadGear } = createGearLoader({ split: { SR3: cfg } });
    const data = await loadGear('SR3');
    expect(Object.keys(data)).toEqual(['Melee weapons', 'Firearms', 'Vehicle Weapons']);
    expect(data.Firearms.entries[0].Name).toBe('Firearms 0');
  });

  test('loads only the categories asked for, skipping unknown names', async () => {
    const { cfg, calls } = fakeSplit();
    const { loadGear } = createGearLoader({ split: { SR3: cfg } });
    const data = await loadGear('SR3', ['Vehicle Weapons', 'VehicleFire']);
    expect(Object.keys(data)).toEqual(['Vehicle Weapons']);
    expect(calls).toEqual({ 'Vehicle Weapons': 1 });
  });

  test('each file is fetched once, then cached', async () => {
    const { cfg, calls } = fakeSplit();
    const { loadGear } = createGearLoader({ split: { SR3: cfg } });
    await Promise.all([loadGear('SR3', ['Firearms']), loadGear('SR3')]);
    await loadGear('SR3');
    expect(calls).toEqual({ 'Melee weapons': 1, Firearms: 1, 'Vehicle Weapons': 1 });
  });

  test('a failed fetch can be retried', async () => {
    const { cfg } = fakeSplit();
    const ok = cfg.files['dir/firearms.json'];
    cfg.files['dir/firearms.json'] = jest.fn()
      .mockImplementationOnce(() => Promise.reject(new Error('offline')))
      .mockImplementation(ok);
    const { loadGear } = createGearLoader({ split: { SR3: cfg } });
    await expect(loadGear('SR3', ['Firearms'])).rejects.toThrow('offline');
    await expect(loadGear('SR3', ['Firearms'])).resolves.toHaveProperty('Firearms');
  });

  test('a file missing from the bundle is reported by name', async () => {
    const { cfg } = fakeSplit();
    delete cfg.files['dir/vw.json'];
    const { loadGear } = createGearLoader({ split: { SR3: cfg } });
    await expect(loadGear('SR3')).rejects.toThrow('vw.json');
  });
});

describe('createGearLoader: single-file editions (SR2)', () => {
  const sr2 = { Armor: cat('Armor'), VehicleFire: cat('VehicleFire') };

  test('loads the whole Gear.json, or just the categories asked for', async () => {
    const importer = jest.fn(() => Promise.resolve({ default: sr2 }));
    const { loadGear } = createGearLoader({ legacy: { '../data/SR2/Gear.json': importer } });
    expect(await loadGear('SR2')).toBe(sr2);
    expect(Object.keys(await loadGear('SR2', ['VehicleFire', 'Vehicle Weapons']))).toEqual(['VehicleFire']);
    expect(importer).toHaveBeenCalledTimes(1);
  });

  test('an edition with no gear gives an empty catalog', async () => {
    const { loadGear } = createGearLoader();
    expect(await loadGear('SR1')).toEqual({});
  });
});

describe('useGearData', () => {
  test('is empty while loading, then returns the data', async () => {
    const data = { Firearms: cat('Firearms') };
    const loader = jest.fn(() => Promise.resolve(data));
    const { result } = renderHook(() => useGearData('SR3', undefined, loader));
    expect(result.current.data).toBeNull();
    await waitFor(() => expect(result.current.data).toBe(data));
  });

  test('never shows the previous edition while the next one loads', async () => {
    let resolveSR2;
    const loader = jest.fn((ed) => (ed === 'SR3' ? Promise.resolve({ sr3: true }) : new Promise((r) => { resolveSR2 = r; })));
    const { result, rerender } = renderHook(({ ed }) => useGearData(ed, undefined, loader), { initialProps: { ed: 'SR3' } });
    await waitFor(() => expect(result.current.data).toEqual({ sr3: true }));
    rerender({ ed: 'SR2' });
    expect(result.current.data).toBeNull();
    resolveSR2({ sr2: true });
    await waitFor(() => expect(result.current.data).toEqual({ sr2: true }));
  });

  test('passes load errors through', async () => {
    const loader = () => Promise.reject(new Error('offline'));
    const { result } = renderHook(() => useGearData('SR3', undefined, loader));
    await waitFor(() => expect(result.current.error?.message).toBe('offline'));
  });
});

describe('SR3 gear files on disk', () => {
  const dir = path.join(__dirname, '../data/SR3/gear');
  const index = require('../data/SR3/gear/index.json');

  test('index.json and the folder list the same files, with no duplicates', () => {
    const onDisk = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json').sort();
    expect(index.map((e) => e.file).sort()).toEqual(onDisk);
    expect(new Set(index.map((e) => e.category)).size).toBe(index.length);
  });

  test('every file is a gear category with entries', () => {
    for (const e of index) {
      const c = require(`../data/SR3/gear/${e.file}`);
      expect(typeof c.Name).toBe('string');
      expect(Array.isArray(c.attributes)).toBe(true);
      expect(Array.isArray(c.entries)).toBe(true);
    }
  });

  test('the old single Gear.json and its stale copies are gone', () => {
    for (const f of ['Gear.json', 'Armor.json', 'Firearms.json']) {
      expect(fs.existsSync(path.join(__dirname, '../data/SR3', f))).toBe(false);
    }
  });
});
