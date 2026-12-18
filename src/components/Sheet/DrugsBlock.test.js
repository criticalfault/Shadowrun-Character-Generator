import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import DrugsBlock from './DrugsBlock';

test('use a dose, see the tests, wear off into the crash', () => {
  let drugState = {};
  const onChange = jest.fn((s) => { drugState = s; });
  const gear = [{ Name: 'Jazz', Type: 'Drugs', Amount: 2 }];
  const { rerender } = render(<DrugsBlock gear={gear} drugState={drugState} onChangeDrugState={onChange} />);
  fireEvent.click(screen.getByText('Use dose'));
  rerender(<DrugsBlock gear={gear} drugState={drugState} onChangeDrugState={onChange} />);
  expect(screen.getByText('High')).toBeTruthy();
  expect(screen.getByText(/Addiction test \(mental\)/)).toBeTruthy();
  expect(screen.getByText(/Initiative \+1D6/)).toBeTruthy();
  expect(screen.getAllByText('1').length).toBeGreaterThan(0); // one dose left, one taken
  fireEvent.click(screen.getByText('Wears off'));
  rerender(<DrugsBlock gear={gear} drugState={drugState} onChangeDrugState={onChange} />);
  expect(screen.getByText('Crashing')).toBeTruthy();
  expect(screen.getByText(/Crash: Resist 8L Stun/)).toBeTruthy();
  expect(gear[0].Amount).toBe(2); // gear isn't changed, so nuyen spent isn't refunded
});

test('hidden when the character has no tracked drugs', () => {
  const { container } = render(<DrugsBlock gear={[{ Name: 'Heroin', Type: 'Drugs', Amount: 1 }]} />);
  expect(container.textContent).toBe('');
});
