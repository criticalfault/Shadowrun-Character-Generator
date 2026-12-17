import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import WeaponDesigner from './WeaponDesigner';

test('adds levels and modifications, and saves the design', () => {
  const onSave = jest.fn();
  render(<WeaponDesigner onSave={onSave} />);

  // Heavy Pistol: Weight Decrease can be taken up to 6 levels.
  const addLevel = screen.getByRole('button', { name: 'Add a level of Weight Decrease' });
  fireEvent.click(addLevel);
  fireEvent.click(addLevel);
  expect(screen.getByText('2/6')).toBeInTheDocument();

  // A modification can only be added once.
  const gripRow = screen.getByText('Personalized Grip').closest('div').parentElement;
  const addGrip = gripRow.querySelector('button');
  fireEvent.click(addGrip);
  expect(addGrip).toBeDisabled();
  expect(addGrip).toHaveTextContent('Added');

  fireEvent.click(screen.getByRole('button', { name: /Save to Character/ }));
  expect(onSave).toHaveBeenCalledTimes(1);
  const saved = onSave.mock.calls[0][0];
  expect(saved.design.options['Weight Decrease']).toBe(2);
  expect(saved.design.mods).toEqual([{ key: 'Personalized Grip' }]);
  // 120 frame + 2 × 5 + 25
  expect(saved.stats.dp).toBe(155);
  expect(saved.finalCost).toBe(775);
});
