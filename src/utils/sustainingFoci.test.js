import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import FociTable from '../components/Sheet/FociTable';
import {
  isSpellHolder,
  holderForceLimit,
  sustainedSpells,
  heldForce,
  fociHoldingSpells,
} from './sustainingFoci';

const armor = { Name: 'Armor', Rating: 4, Duration: 'S' };
const manabolt = { Name: 'Manabolt', Rating: 5, Duration: 'I' };
const heal = { Name: 'Heal', Rating: 3, Duration: 'P' };
const invis = { Name: 'Invisibility', Rating: 6, Duration: 'S' };

const sustaining3 = { Name: 'Sustaining Spell Focus lvl 3', Rating: 3, Force: 3, Bound: 'Yes', Cost: 45000, KarmaCost: 3 };
const spellLock = { Name: 'Spell Lock', Rating: 1, Force: 1, Bound: 'Yes', Cost: 45000, KarmaCost: 1 };
const powerFocus = { Name: 'Power Focus lvl 2', Rating: 2, Force: 2, Bound: 'Yes', Cost: 210000, KarmaCost: 10 };

describe('sustainingFoci helpers', () => {
  test('recognises SR3 sustaining foci and SR2 spell locks only', () => {
    expect(isSpellHolder(sustaining3)).toBe(true);
    expect(isSpellHolder(spellLock)).toBe(true);
    expect(isSpellHolder(powerFocus)).toBe(false);
  });

  test('only sustained-duration spells are offered', () => {
    expect(sustainedSpells([armor, manabolt, heal, invis]).map((s) => s.Name)).toEqual(['Armor', 'Invisibility']);
  });

  test('a spell known above the focus Force is cast down to it; spell locks have no cap', () => {
    expect(holderForceLimit(sustaining3)).toBe(3);
    expect(holderForceLimit(spellLock)).toBeNull();
    expect(heldForce(sustaining3, armor)).toBe(3);                 // known F4, held at F3
    expect(heldForce(sustaining3, { ...armor, Rating: 2 })).toBe(2);
    expect(heldForce(spellLock, invis)).toBe(6);
  });

  test('maps spells to the foci holding them, with the held Force', () => {
    const foci = [
      { ...sustaining3, SustainedSpell: 'Armor', SustainedForce: 3 },
      { ...spellLock, SustainedSpell: 'Armor', SustainedForce: 4 },
      powerFocus,
    ];
    expect(fociHoldingSpells(foci)).toEqual({
      Armor: [{ name: 'Sustaining Spell Focus lvl 3', force: 3 }, { name: 'Spell Lock', force: 4 }],
    });
  });
});

describe('FociTable sustaining column', () => {
  test('shows the picker only when a spell-holding focus is owned', () => {
    const { rerender } = render(<FociTable foci={[powerFocus]} spells={[armor]} onChangeFoci={() => {}} />);
    expect(screen.queryByText('Sustaining')).toBeNull();

    rerender(<FociTable foci={[powerFocus, { ...spellLock, SustainedSpell: 'Invisibility', SustainedForce: 6 }]} spells={[invis]} onChangeFoci={() => {}} />);
    expect(screen.getByText('Sustaining')).toBeTruthy();
    expect(screen.getByText('Invisibility (F6)')).toBeTruthy();
  });

  test('read-only sheets (no onChangeFoci) show plain text with the held Force', () => {
    render(<FociTable foci={[{ ...sustaining3, SustainedSpell: 'Armor', SustainedForce: 3 }]} spells={[armor]} />);
    expect(screen.getByText('Armor (F3)')).toBeTruthy();
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  test('choosing a spell known above the focus Force stores it cast down', () => {
    const onChangeFoci = jest.fn();
    const { getByRole, getByText } = render(
      <FociTable foci={[sustaining3]} spells={[armor]} onChangeFoci={onChangeFoci} />
    );
    fireEvent.mouseDown(getByRole('combobox'));
    expect(getByText('F4 · cast at F3')).toBeTruthy();
    fireEvent.click(getByText('Armor'));
    expect(onChangeFoci).toHaveBeenCalledWith([{ ...sustaining3, SustainedSpell: 'Armor', SustainedForce: 3 }]);
  });
});
