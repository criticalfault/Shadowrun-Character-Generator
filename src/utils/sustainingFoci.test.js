import React from 'react';
import { render, screen } from '@testing-library/react';
import FociTable from '../components/Sheet/FociTable';
import {
  isSpellHolder,
  holderForceLimit,
  sustainedSpells,
  spellBlockReason,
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

  test('sustaining focus Force caps the spell Force; spell locks have no cap', () => {
    expect(holderForceLimit(sustaining3)).toBe(3);
    expect(holderForceLimit(spellLock)).toBeNull();
    expect(spellBlockReason(sustaining3, armor)).toMatch(/Force 4 > focus Force 3/);
    expect(spellBlockReason(sustaining3, { ...armor, Rating: 3 })).toBeNull();
    expect(spellBlockReason(spellLock, invis)).toBeNull();
  });

  test('maps spells to the foci holding them', () => {
    const foci = [{ ...sustaining3, SustainedSpell: 'Armor' }, { ...spellLock, SustainedSpell: 'Armor' }, powerFocus];
    expect(fociHoldingSpells(foci)).toEqual({ Armor: ['Sustaining Spell Focus lvl 3', 'Spell Lock'] });
  });
});

describe('FociTable sustaining column', () => {
  test('shows the picker only when a spell-holding focus is owned', () => {
    const { rerender } = render(<FociTable foci={[powerFocus]} spells={[armor]} onChangeFoci={() => {}} />);
    expect(screen.queryByText('Sustaining')).toBeNull();

    rerender(<FociTable foci={[powerFocus, { ...spellLock, SustainedSpell: 'Invisibility' }]} spells={[invis]} onChangeFoci={() => {}} />);
    expect(screen.getByText('Sustaining')).toBeTruthy();
    expect(screen.getByText('Invisibility')).toBeTruthy();
  });

  test('read-only sheets (no onChangeFoci) show plain text', () => {
    render(<FociTable foci={[{ ...sustaining3, SustainedSpell: 'Armor' }]} spells={[armor]} />);
    expect(screen.getByText('Armor')).toBeTruthy();
    expect(screen.queryByRole('combobox')).toBeNull();
  });
});
