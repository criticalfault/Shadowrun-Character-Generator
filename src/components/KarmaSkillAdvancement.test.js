import React from 'react';
import { render, screen, within } from '@testing-library/react';
import KarmaSkillAdvancement from './KarmaSkillAdvancement';

const props = (over = {}) => ({
  skills: [
    { name: 'Pistols', rating: 4, type: 'Active', attribute: 'QCK', selectedConcentrations: [{ name: 'Beretta 101T', rating: 6 }] },
    { name: 'Corp Politics', rating: 2, type: 'Knowledge', selectedConcentrations: [] },
  ],
  spells: [], karmaPool: 1, karmaPoolBurned: 0, onChangeKarmaPoolBurned: jest.fn(),
  characterAttributes: { Body: 3, Quickness: 4, Strength: 5, Charisma: 3, Willpower: 3, Intelligence: 4, Reaction: 4 },
  raceBonuses: {}, edges: [], magicalChoice: 'None', Edition: 'SR3', karmaAvailable: 50, step: 'finalized',
  onUpdateSkills: jest.fn(), onUpdateAttributes: jest.fn(), onChangeSpells: jest.fn(), onSpendKarma: jest.fn(),
  onChangeLog: jest.fn(), Log: [], ...over,
});

test('SR3 attribute costs are 2 x the new rating and Reaction is not offered', () => {
  render(<KarmaSkillAdvancement {...props()} />);
  expect(screen.getByText('Strength').closest('li')).toHaveTextContent('+1 (12 karma)');
  expect(screen.queryByText('Reaction')).not.toBeInTheDocument();
});

test('SR3 skill, specialization and new skill costs follow SR3 p. 245', () => {
  render(<KarmaSkillAdvancement {...props()} />);
  expect(screen.getByText('Pistols').closest('li')).toHaveTextContent('+1 (10 karma)'); // 5 x 2
  expect(screen.getByText('↳ Beretta 101T').closest('li')).toHaveTextContent('+1 (7 karma)'); // 7 x 1
  expect(screen.getByText('Corp Politics').closest('li')).toHaveTextContent('+1 (3 karma)'); // 3 x 1 (INT 4)
  expect(screen.getByText(/Cost: 1 Karma \(Rating 1\)/)).toBeInTheDocument();
});

test('a specialization at twice its base skill must wait for the base skill', () => {
  render(<KarmaSkillAdvancement {...props({ skills: [{ name: 'Pistols', rating: 3, type: 'Active', attribute: 'QCK', selectedConcentrations: [{ name: 'Beretta 101T', rating: 6 }] }] })} />);
  expect(within(screen.getByText('↳ Beretta 101T').closest('li')).getByRole('button')).toBeDisabled();
});
