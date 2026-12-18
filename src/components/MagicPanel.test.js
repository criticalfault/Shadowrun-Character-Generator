import { render } from '@testing-library/react';
import MagicPanel from './MagicPanel';

// Mock props for testing
const mockProps = {
  spells: [],
  powers: [],
  foci: [],
  onChangePowers: jest.fn(),
  onChangeSpells: jest.fn(),
  onChangeFoci: jest.fn(),
  magicalTraditions: ["Full Magician", "Adept", "Aspected Magician"],
  chosenTradition: { name: "None" },
  magicalTotem: null,
  onChangeMagicalTradition: jest.fn(),
  onChangeMagicalTotem: jest.fn(),
  magicalChoice: "Full Magician",
  BooksFilter: ["cc", "mits", "sr3", "mm", "mat", "r3"],
  Edition: "SR3",
  maxSpellPoints: 25,
  onChangeMagicalAttributes: jest.fn(),
};

describe('MagicPanel Component', () => {
  test('renders without crashing', () => {
    const { container } = render(<MagicPanel {...mockProps} />);
    expect(container).toBeTruthy();
  });
});
describe('MagicPanel rules (2026-12-17 audit)', () => {
  // eslint-disable-next-line global-require
  const { screen, fireEvent } = require('@testing-library/react');
  test('a cost-limited spell shows its reduced cost', () => {
    const spells = [{ Name: 'Manaball', Rating: 5, Exclusive: true, LimitOn: 'cost', Type: 'M', Class: 'C', Target: 'W', Duration: 'I', Drain: '(DL+1)' }];
    render(<MagicPanel {...mockProps} spells={spells} />);
    expect(screen.getByText(/\(cost 3\)/)).toBeTruthy();
  });

  test('physical adepts can\'t bond foci at character creation (SR3 p. 60)', () => {
    const foci = [{ Name: 'Power Focus lvl 1', Rating: 1, Cost: 105000, Force: 1, KarmaCost: 5, Bound: 'No', Extra: '' }];
    const onChangeFoci = jest.fn();
    render(<MagicPanel {...mockProps} magicalChoice="Physical Adept" step="chargen" foci={foci} onChangeFoci={onChangeFoci} />);
    fireEvent.click(screen.getByRole('button', { name: 'Bind' }));
    expect(screen.getByText(/can't bond foci at character creation/)).toBeTruthy();
    expect(onChangeFoci).not.toHaveBeenCalled();
  });
});
