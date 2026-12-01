import { render, fireEvent } from '@testing-library/react';
import AttributesPanel from './AttributesPanel';

// Mock character data for testing
const mockCharacter = {
  attributes: {
    Body: 1,
    Quickness: 1,
    Strength: 1,
    Charisma: 1,
    Willpower: 1,
    Intelligence: 1,
    Essence: 6,
    Initative: 1,
    Magic: 6,
  },
  race: 'Human',
  raceBonuses: {
    Body: 0,
    Quickness: 0,
    Strength: 0,
    Charisma: 0,
    Willpower: 0,
    Intelligence: 0,
  },
  cyberAttributeBonuses: {
    Body: 0,
    Quickness: 0,
    Strength: 0,
    Charisma: 0,
    Willpower: 0,
    Intelligence: 0,
    Reaction: 0,
    Initative: 0,
    Impact: 0,
    Ballastic: 0,
  },
  magicalAttributeBonuses: {
    Body: 0,
    Quickness: 0,
    Strength: 0,
    Charisma: 0,
    Willpower: 0,
    Intelligence: 0,
    Reaction: 0,
    Initative: 0,
    Impact: 0,
    Ballastic: 0,
  },
  log: [],
};

describe('AttributesPanel Component', () => {
  const mockChangeAttributes = jest.fn();
  const mockOnChangeLog = jest.fn();
  const mockOnSpendKarma = jest.fn();

  test('renders without crashing', () => {
    const { container } = render(
      <AttributesPanel
        currentCharacter={mockCharacter}
        Edition="SR3"
        ChangeAttributes={mockChangeAttributes}
        onChangeLog={mockOnChangeLog}
        onSpendKarma={mockOnSpendKarma}
        Log={[]}
      />
    );
    expect(container).toBeTruthy();
  });
});
describe('AttributesPanel edge effects', () => {
  const baseChar = (edges, overrides = {}) => ({
    ...mockCharacter,
    attributes: { ...mockCharacter.attributes, Strength: 4 },
    maxAttributePoints: 30,
    step: 'chargen',
    edges,
    ...overrides,
  });
  const row = (container, name) =>
    [...container.querySelectorAll('tbody tr')].find((tr) => tr.cells[0].textContent === name);

  test('Bonus Attribute Point adds +1 in the Edge Bonus column and the total', () => {
    const { container, getByText } = render(
      <AttributesPanel currentCharacter={baseChar([{ id: 'bonus-attribute-point', note: 'Strength' }])}
        ChangeAttributes={jest.fn()} Edition="SR3" Log={[]} onChangeLog={jest.fn()} onSpendKarma={jest.fn()} />
    );
    expect(getByText('Edge Bonus')).toBeTruthy();
    const cells = [...row(container, 'Strength').cells].map((c) => c.textContent);
    expect(cells.slice(-2)).toEqual(['1', '5']);
    const body = [...row(container, 'Body').cells].map((c) => c.textContent);
    expect(body.slice(-2)).toEqual(['0', '1']);
  });

  test('Exceptional Attribute lets that attribute go to 7 during creation; others stay capped at 6', () => {
    const ChangeAttributes = jest.fn();
    const { container } = render(
      <AttributesPanel currentCharacter={baseChar([{ id: 'exceptional-attribute', note: 'Quickness' }])}
        ChangeAttributes={ChangeAttributes} Edition="SR3" Log={[]} onChangeLog={jest.fn()} onSpendKarma={jest.fn()} />
    );
    fireEvent.change(container.querySelector('input[name="Quickness"]'), { target: { name: 'Quickness', value: 9 } });
    expect(ChangeAttributes).toHaveBeenLastCalledWith('Quickness', 7);
    fireEvent.change(container.querySelector('input[name="Body"]'), { target: { name: 'Body', value: 9 } });
    expect(ChangeAttributes).toHaveBeenLastCalledWith('Body', 6);
  });
});
