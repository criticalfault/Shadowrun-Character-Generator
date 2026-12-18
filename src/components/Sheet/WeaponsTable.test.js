import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import WeaponsTable from './WeaponsTable';

const gear = [
  { Name: 'Ares Predator (HPist)', Damage: '9M', Ammunition: '15(c)', Concealability: '5', Mode: 'SA', Type: 'Firearms' },
  { Name: '15-Rnd Clip (Flechette)', Type: 'Ammunition', Cost: '150' },
];

test('picking an ammo changes the Damage Code, shows the note and saves it on the weapon', () => {
  const onChangeGear = jest.fn();
  const { rerender } = render(<WeaponsTable gear={gear} onChangeGear={onChangeGear} />);
  expect(screen.getByText('9M')).toBeTruthy();
  const select = screen.getByLabelText('Ammo loaded in Ares Predator (HPist)');
  expect(screen.getByText('Flechette (owned)')).toBeTruthy();
  fireEvent.change(select, { target: { value: 'Flechette' } });
  const saved = onChangeGear.mock.calls[0][0];
  expect(saved[0].loadedAmmo).toBe('Flechette');
  expect(saved[1]).toBe(gear[1]);
  rerender(<WeaponsTable gear={saved} onChangeGear={onChangeGear} />);
  expect(screen.getByText('9S(f)')).toBeTruthy();
  expect(screen.getByText(/against unarmored targets/)).toBeTruthy();
});

test('no ammo picker for SR2 characters yet', () => {
  render(<WeaponsTable gear={gear} onChangeGear={() => {}} edition="SR2" />);
  expect(screen.queryByLabelText('Ammo loaded in Ares Predator (HPist)')).toBeNull();
});
