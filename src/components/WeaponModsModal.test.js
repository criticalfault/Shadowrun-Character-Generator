import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import WeaponModsModal, { applyWeaponMods } from './WeaponModsModal';

const predator = {
  Name: 'Ares Predator  (HPist)', Concealability: '5', Ammunition: '15(c)', Mode: 'SA', Damage: '9M',
  Accessories: 'None', Cost: '450',
};

test('adds a mod once, prices it at DP × 8 and saves mods with the frame setup', () => {
  const onSave = jest.fn();
  render(<WeaponModsModal open weapon={predator} weaponIndex={0} onClose={() => {}} onSave={onSave} />);

  const add = screen.getByRole('button', { name: 'Add Gas Vent II' });
  fireEvent.click(add);
  expect(screen.getByRole('button', { name: 'Add Gas Vent II' })).toBeDisabled();
  expect(screen.getByText('720¥')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Save Modifications' }));
  const [index, mods, setup] = onSave.mock.calls[0];
  expect(index).toBe(0);
  expect(mods).toEqual([{ key: 'Gas Vent II', mount: 'Barrel' }]);
  expect(setup.frameKey).toBe('Heavy Pistol');
});

test('applyWeaponMods reports cost and stats for the Gear and Sheet tables', () => {
  const r = applyWeaponMods(predator, [{ key: 'Gas Vent II', mount: 'Barrel' }]);
  expect(r).toMatchObject({ conceal: 4, recoilComp: 2, cost: 720, damage: '9M', mode: 'SA' });
});
