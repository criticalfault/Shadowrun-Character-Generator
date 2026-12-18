import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ContactsPanel from './ContactsPanel';

const base = (over = {}) => ({
  Edition: 'SR3', step: 'chargen', edges: [], flaws: [], skills: [], karma: 10, karmaSpent: 0,
  Contacts: [{ Name: 'Joe', Kind: 'person', Level: 2, Archtype: 'Bartender', GeneralInfo: '' }],
  updateContacts: jest.fn(), onSpendKarma: jest.fn(), onChangeLog: jest.fn(), Log: [], ...over,
});

test('shows the level bonuses and cost for an SR3 contact', () => {
  render(<ContactsPanel {...base()} />);
  expect(screen.getByText(/\+1 die on Etiquette tests/)).toBeInTheDocument();
  expect(screen.getByText('Cost 10,000¥')).toBeInTheDocument();
  expect(screen.getByText('Upkeep 3,000¥/year')).toBeInTheDocument();
});

test('Add Contact saves the new contact right away', () => {
  const props = base();
  render(<ContactsPanel {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Add Contact' }));
  expect(props.updateContacts).toHaveBeenCalledWith([
    expect.objectContaining({ Name: 'Joe' }),
    expect.objectContaining({ Type: 'purchased', Level: 1 }),
  ]);
});

test('after finalization new contacts are earned, and Karma raises a level', () => {
  const props = base({ step: 'finalized' });
  render(<ContactsPanel {...props} />);
  fireEvent.click(screen.getByRole('button', { name: /Raise to Level 3 \(6 Karma\)/ }));
  expect(props.onSpendKarma).toHaveBeenCalledWith(6);
  expect(props.updateContacts).toHaveBeenCalledWith([expect.objectContaining({ Level: 3 })]);
  fireEvent.click(screen.getByRole('button', { name: 'Add Contact' }));
  expect(props.updateContacts).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ Type: 'earned' })]));
});

test('SR2 shows the plain list without SR3 bonuses', () => {
  render(<ContactsPanel {...base({ Edition: 'SR2' })} />);
  expect(screen.queryByText(/\+1 die on Etiquette tests/)).not.toBeInTheDocument();
});
