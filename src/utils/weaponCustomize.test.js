import {
  computeCustomization, guessFrame, parseLoad, parseModes, normalizeMods, defaultSetup, stockFrame,
} from './weaponCustomize';
import { modBlockReason } from './weaponDesign';

const predator = {
  Name: 'Ares Predator  (HPist)', Concealability: '5', Ammunition: '15(c)', Mode: 'SA', Damage: '9M',
  Accessories: 'None', Cost: '450',
};
const predator2 = { ...predator, Name: 'Ares Predator II (HPist)', Accessories: 'Smartlink' };
const mp = { Name: 'Ingram Something (MPist)', Concealability: '6', Ammunition: '30(c)', Mode: 'SA/BF', Damage: '6L', Accessories: 'None' };
const shotgun = { Name: 'Remington Roomsweeper (ShtG)', Concealability: '6', Ammunition: '8(m)', Mode: 'SA', Damage: '9S', Accessories: 'None' };

test('parsing gear fields', () => {
  expect(guessFrame(predator)).toBe('Heavy Pistol');
  expect(guessFrame({ Name: 'Ares Predator III ERASe  (VHP)' })).toBeNull();
  expect(parseLoad('15(c)')).toBe('c');
  expect(parseLoad('6(cy)')).toBe('cy');
  expect(parseModes('SA/BF')).toEqual(['SA', 'BF']);
  expect(defaultSetup(predator2).factorySmartgun).toBe(true);
});

test('mods cost DP × 8 and change stats', () => {
  const c = computeCustomization(predator, null, [
    { key: 'Gas Vent II', mount: 'Barrel' },
    { key: 'Laser Sight (Low-power)', mount: 'Top' },
  ]);
  expect(c.errors).toEqual([]);
  expect(c.cost).toBe((90 + 100) * 8);
  expect(c.recoilComp).toBe(2);
  expect(c.conceal).toBe(5 - 1 - 1);
});

test('the same modification twice is refused', () => {
  const c = computeCustomization(predator, null, [{ key: 'Personalized Grip' }, { key: 'Personalized Grip' }]);
  // normalizeMods drops the duplicate
  expect(c.mods).toHaveLength(1);
});

test('one item per mount and factory-occupied mounts', () => {
  const c = computeCustomization(predator, { frameKey: 'Heavy Pistol', occupiedMounts: ['Top'] }, [
    { key: 'Laser Sight (Low-power)', mount: 'Top' },
  ]);
  expect(c.errors.join(' ')).toMatch(/no free top mount/);
});

test('FCU limit of the frame', () => {
  const c = computeCustomization(predator, null, [
    { key: 'Smartgun System (Internal)' }, { key: 'Biometric Safety' }, { key: 'Secondary Weapon' },
    { key: 'Safe Target System' }, { key: 'Gas Vent III', mount: 'Barrel' },
  ]);
  expect(c.errors.join(' ')).toMatch(/Not enough FCU/);
});

test('factory smartlink satisfies smartgun requirements', () => {
  const frame = stockFrame(predator2, defaultSetup(predator2));
  expect(modBlockReason(frame, { mods: [] }, 'Range Finder')).toBeNull();
  expect(modBlockReason(stockFrame(predator, defaultSetup(predator)), { mods: [] }, 'Range Finder')).toMatch(/smartgun/);
});

test('Full-Auto and Sawed-Off are allowed on existing guns', () => {
  const fa = computeCustomization(mp, null, [{ key: 'Full-Auto' }]);
  expect(fa.errors).toEqual([]);
  expect(fa.mode).toBe('SA/FA');
  const so = computeCustomization(shotgun, null, [{ key: 'Sawed-Off Shotgun Barrel (Shop)', mount: 'Barrel' }]);
  expect(so.errors).toEqual([]);
  expect(so.damage).toBe('8S');
  expect(so.conceal).toBe(8);
});

test('old-format mods are converted', () => {
  const mods = normalizeMods(predator, defaultSetup(predator), [
    { id: 'gas-vent-2', label: 'Gas Vent II', cost: 720 },
    { id: 'laser-sight', dpOptionIndex: 1, cost: 4000 },
    { id: 'imaging-systems', dpOptionIndex: 2 },
    { id: 'gas-vent-2' },
  ]);
  expect(mods).toEqual([
    { key: 'Gas Vent II', mount: 'Barrel' },
    { key: 'Laser Sight (High-power)', mount: 'Top' },
    { key: 'Imaging System', types: ['Low-light'], builtIn: true },
  ]);
});

test('weapon type with no matching frame asks for one', () => {
  const c = computeCustomization({ ...predator, Name: 'X (VHP)' }, null, [{ key: 'Personalized Grip' }]);
  expect(c.errors[0]).toMatch(/Choose the frame/);
});
