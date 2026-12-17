import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import MountedWeaponsBlock from './MountedWeaponsBlock';
import { getVehicleMounts, mountWeapon } from '../../utils/vehicleWeaponMounts';

const base = {
  name: 'GM-Nissan Doberman',
  'Body/Armor': '2/6',
  Notes: 'Remote-Control Interface, External Fixed Firmpoint(0.4 CF Ammo Bin)',
  vehicleMods: [{ id: 'pintle-mount' }],
};
const [firmpoint] = getVehicleMounts(base);
const armed = mountWeapon(base, firmpoint,
  { Name: 'Ingram Valiant (LMG)', Ammunition: '50(c)', Damage: '7S', Mode: 'BF/FA' }, 'light', { binCF: 0 });

test('shows mounts, ammo and empty slots', () => {
  render(<MountedWeaponsBlock vehicle={armed} />);
  expect(screen.getByText('Ingram Valiant (LMG)')).toBeInTheDocument();
  expect(screen.getByText(/100 \/ 100/)).toBeInTheDocument();
  expect(screen.getByText(/^Pintle Mount/)).toBeInTheDocument();
  expect(screen.getByText('Empty')).toBeInTheDocument();
  expect(screen.getByText('Mount points 2 / Body 2')).toBeInTheDocument();
});

test('read-only sheet has no fire or reload buttons', () => {
  render(<MountedWeaponsBlock vehicle={armed} />);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByRole('spinbutton')).toBeNull();
});

test('editable sheet fires the weapon modes, reloads and sets rounds', () => {
  const onChange = jest.fn();
  const { rerender } = render(<MountedWeaponsBlock vehicle={armed} onChange={onChange} />);
  expect(screen.queryByRole('button', { name: 'SS' })).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'FA' }));
  let updated = onChange.mock.calls[0][0];
  expect(updated.mountedWeapons[firmpoint.key].ammoLoaded).toBe(90);

  rerender(<MountedWeaponsBlock vehicle={updated} onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'BF' }));
  updated = onChange.mock.calls[1][0];
  expect(updated.mountedWeapons[firmpoint.key].ammoLoaded).toBe(87);

  rerender(<MountedWeaponsBlock vehicle={updated} onChange={onChange} />);
  fireEvent.change(screen.getByLabelText('Ingram Valiant (LMG) rounds loaded'), { target: { value: '5' } });
  updated = onChange.mock.calls[2][0];
  expect(updated.mountedWeapons[firmpoint.key].ammoLoaded).toBe(5);

  rerender(<MountedWeaponsBlock vehicle={updated} onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'FA' }));
  expect(onChange.mock.calls[3][0].mountedWeapons[firmpoint.key].ammoLoaded).toBe(0);

  fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
  expect(onChange.mock.calls[4][0].mountedWeapons[firmpoint.key].ammoLoaded).toBe(100);
});
