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

describe('AttributesPanel SR3 creation and Karma rules', () => {
  const chargen = (overrides = {}) => ({
    ...mockCharacter,
    maxAttributePoints: 10,
    step: 'chargen',
    edges: [],
    ...overrides,
  });

  test('cannot spend more Attribute points than the priority gives (SR3 p. 55)', () => {
    const ChangeAttributes = jest.fn();
    const { container } = render(
      <AttributesPanel currentCharacter={chargen()} ChangeAttributes={ChangeAttributes}
        Edition="SR3" Log={[]} onChangeLog={jest.fn()} onSpendKarma={jest.fn()} />
    );
    // 6 points used of 10, 4 left: Body 1 -> 6 is capped at 5
    fireEvent.change(container.querySelector('input[name="Body"]'), { target: { name: 'Body', value: 6 } });
    expect(ChangeAttributes).toHaveBeenLastCalledWith('Body', 5);
  });

  test('no Attribute below 1 (SR3 p. 55)', () => {
    const ChangeAttributes = jest.fn();
    const { container } = render(
      <AttributesPanel currentCharacter={chargen({ attributes: { ...mockCharacter.attributes, Body: 3 } })}
        ChangeAttributes={ChangeAttributes} Edition="SR3" Log={[]} onChangeLog={jest.fn()} onSpendKarma={jest.fn()} />
    );
    fireEvent.change(container.querySelector('input[name="Body"]'), { target: { name: 'Body', value: 0 } });
    expect(ChangeAttributes).toHaveBeenLastCalledWith('Body', 1);
  });

  const finalized = (attributes, overrides = {}) => ({
    ...mockCharacter,
    attributes: { ...mockCharacter.attributes, ...attributes },
    step: 'finalized',
    edges: [],
    ...overrides,
  });
  const openIncrease = (character, attr) => {
    const utils = render(
      <AttributesPanel currentCharacter={character} ChangeAttributes={jest.fn()}
        Edition="SR3" Log={[]} onChangeLog={jest.fn()} onSpendKarma={jest.fn()} />
    );
    fireEvent.click(utils.getByText(`Increase ${attr}`));
    return utils;
  };

  test('raising above the Racial Modified Limit costs 3 x the new rating (SR3 p. 244)', () => {
    const { getByText } = openIncrease(finalized({ Strength: 6 }), 'Strength');
    expect(getByText('It will cost you 21 karma.')).toBeTruthy();
  });

  test('cannot raise an Attribute past its Attribute Maximum', () => {
    const { getByText, queryByText } = openIncrease(finalized({ Strength: 9 }), 'Strength');
    expect(getByText(/already at its Attribute Maximum \(9\)/)).toBeTruthy();
    expect(queryByText('Are you sure?')).toBeNull();
  });

  test('metavariants use their own limits (Cyclops Strength limit 12)', () => {
    const cyclops = finalized({ Strength: 11 }, { race: 'Troll', isMetaVariant: true, metaVariantType: 'Cyclops' });
    const { getByText } = openIncrease(cyclops, 'Strength');
    expect(getByText('It will cost you 24 karma.')).toBeTruthy();
  });
});

describe('Attribute minimums after racial modifiers (SR3 p. 55)', () => {
  const troll = (overrides) => ({
    ...mockCharacter, race: 'Troll', maxAttributePoints: 30, edges: [], step: 'chargen',
    raceBonuses: { Body: 5, Quickness: -1, Strength: 4, Charisma: -2, Willpower: 0, Intelligence: -2 },
    attributes: { ...mockCharacter.attributes, Charisma: 4 }, ...overrides,
  });
  const show = (character, ChangeAttributes = jest.fn()) => render(
    <AttributesPanel currentCharacter={character} ChangeAttributes={ChangeAttributes}
      Edition="SR3" Log={[]} onChangeLog={jest.fn()} onSpendKarma={jest.fn()} />
  );
  test('a troll can\'t take Charisma under 3 points', () => {
    const ChangeAttributes = jest.fn();
    const { container, getByText } = show(troll(), ChangeAttributes);
    fireEvent.change(container.querySelector('input[name="Charisma"]'), { target: { name: 'Charisma', value: 1 } });
    expect(ChangeAttributes).toHaveBeenLastCalledWith('Charisma', 3);
    expect(getByText(/Quickness 2, Charisma 3, Intelligence 3/)).toBeTruthy();
  });
  test('a finalized character that is too low gets a warning', () => {
    const { getByText } = show(troll({ step: 'finalized' }));
    expect(getByText(/doesn't allow: Quickness, Intelligence\./)).toBeTruthy();
  });
});
