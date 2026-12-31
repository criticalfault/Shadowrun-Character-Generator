import { render } from '@testing-library/react';
import PriorityPanel from './PriorityPanel';

// Mock props for testing
const mockProps = {
  BooksFilter: ["cc", "mits", "sr3", "mm", "mat", "r3"],
  ChangePriorities: jest.fn(),
  CharacterPriorities: {
    Magic: "A",
    Attributes: "B",
    Skills: "C",
    Resources: "D",
    Race: "E",
  },
  magicalChoice: "Full Magician", // Changed from "None" to match available options
  moreMetahumansOption: false,
  IsOtaku: false,
  ChangeRace: jest.fn(),
  ChangeMagic: jest.fn(),
  PowerLevel: 2,
  ChangePowerLevel: jest.fn(),
  selectedRace: "Human",
  Race: "Human",
  onChangePriorityRace: jest.fn(),
  ChangeRaceChoices: jest.fn(),
  ChangeMaxAttributes: jest.fn(),
  ChangeMaxSkills: jest.fn(),
  ChangeMaxCash: jest.fn(),
  ChangeMaxSpellPoints: jest.fn(),
  ChangeMagicChoices: jest.fn(),
  ChangeRaceBonuses: jest.fn(),
  ChangeMoreMetahumansOption: jest.fn(),
  ChangeIsOtakuOption: jest.fn(),
  Edition: "SR3",
};

describe('PriorityPanel Component', () => {
  test('renders without crashing', () => {
    const { container } = render(<PriorityPanel {...mockProps} />);
    expect(container).toBeTruthy();
  });
});
describe('PriorityPanel keeps choices when the tab re-mounts', () => {
  const remountProps = (overrides) => ({
    ...mockProps,
    ChangeMagic: jest.fn(),
    ChangeRace: jest.fn(),
    // Key order is the priority order (A..E), as the app saves it.
    CharacterPriorities: { Attributes: "A", Magic: "B", Race: "C", Skills: "D", Resources: "E" },
    ...overrides,
  });
  const lastArg = (fn) => fn.mock.calls[fn.mock.calls.length - 1]?.[0];

  test('keeps a non-default magic and race choice allowed by the priority', () => {
    const props = remountProps({ magicalChoice: "Aspected", Race: "Elf" });
    render(<PriorityPanel {...props} />);
    expect(lastArg(props.ChangeMagic)).toBe("Aspected");
    expect(lastArg(props.ChangeRace)).toBe("Elf");
  });

  test('falls back to the first option when the saved choice is not allowed', () => {
    const props = remountProps({ magicalChoice: "Full Magician", Race: "Human" });
    render(<PriorityPanel {...props} />);
    expect(lastArg(props.ChangeMagic)).toBe("Physical Adept");
    expect(lastArg(props.ChangeRace)).toBe("Troll");
  });
});

describe('Magician Adept at Magic Priority A (MitS p. 22)', () => {
  const run = (overrides) => {
    const props = { ...mockProps, ChangeMagic: jest.fn(), ChangeMagicChoices: jest.fn(), ...overrides };
    render(<PriorityPanel {...props} />);
    return {
      magic: props.ChangeMagic.mock.calls.at(-1)[0],
      choices: props.ChangeMagicChoices.mock.calls.at(-1)[0],
    };
  };
  // Key order is the priority order (A..E).
  const magicA = { Magic: "A", Attributes: "B", Skills: "C", Resources: "D", Race: "E" };
  const magicB = { Attributes: "A", Magic: "B", Skills: "C", Resources: "D", Race: "E" };

  test('offered and kept at A when Magic in the Shadows is enabled', () => {
    expect(run({ CharacterPriorities: magicA, magicalChoice: 'Magician Adept' }))
      .toEqual({ magic: 'Magician Adept', choices: ['Full Magician', 'Magician Adept'] });
  });
  test('not offered when the book is off', () => {
    expect(run({ CharacterPriorities: magicA, magicalChoice: 'Magician Adept', BooksFilter: ['sr3'] }))
      .toEqual({ magic: 'Full Magician', choices: ['Full Magician'] });
  });
  test('not offered at B', () => {
    expect(run({ CharacterPriorities: magicB, magicalChoice: 'Magician Adept' }).choices).toEqual(['Physical Adept', 'Aspected']);
  });
  test('not offered in SR2', () => {
    expect(run({ CharacterPriorities: magicA, Edition: 'SR2', magicalChoice: 'Human Full Magician' }).choices).not.toContain('Magician Adept');
  });
});
