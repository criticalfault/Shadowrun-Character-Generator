import React from 'react';
import { render, screen } from '@testing-library/react';
import IdentityPanel from './IdentityPanel';

const props = (character) => ({
  currentCharacter: character,
  characterTabs: {},
  characterBooks3: { sr3: true },
  characterBooks2: { sr2: true },
  ChangeCharacterTabs: () => {},
  ChangeAllowedBooks: () => {},
  ChangeEdition: jest.fn(),
  ChangeCGMethod: () => {},
  ChangePowerLevel: () => {},
  Edition: 'SR3',
  CGMethod: 'priorities',
});

test('edition switch is locked once the character has picks', () => {
  render(<IdentityPanel {...props({ gear: [{ Name: 'Ares Predator' }], spells: [] })} />);
  expect(screen.getByRole('checkbox', { name: 'Edition Switch' })).toBeDisabled();
  expect(screen.getByText(/Edition is locked because this character has gear/)).toBeInTheDocument();
});

test('edition switch is free for a fresh character', () => {
  render(<IdentityPanel {...props({ gear: [], contacts: [{ Name: 'Contact 1' }] })} />);
  expect(screen.getByRole('checkbox', { name: 'Edition Switch' })).not.toBeDisabled();
});

test('Weapon Designer toggle only for SR3', () => {
  const { unmount } = render(<IdentityPanel {...props({})} />);
  expect(screen.getByText(/Weapon Designer Tab/)).toBeInTheDocument();
  unmount();
  render(<IdentityPanel {...{ ...props({}), Edition: 'SR2' }} />);
  expect(screen.queryByText(/Weapon Designer Tab/)).toBeNull();
});
