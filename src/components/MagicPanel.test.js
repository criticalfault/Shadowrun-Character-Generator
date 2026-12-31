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

describe('Magician adepts (MitS pp. 22, 24)', () => {
  // eslint-disable-next-line global-require
  const { screen, fireEvent, within } = require('@testing-library/react');
  const power = (Rating) => ({ Name: 'Magical Power(Path:Magician)*', HasLevels: true, Cost: '1.00', Mods: '+1MAG', Rating });
  const focus = (KarmaCost) => ({ Name: 'Power Focus', Rating: 1, Cost: 105000, Force: 1, KarmaCost, Bound: 'No', Extra: '' });
  const adept = { ...mockProps, magicalChoice: 'Magician Adept', magicRating: 6, step: 'chargen' };

  test('6 Spell Points per level of Magical Power', () => {
    render(<MagicPanel {...adept} powers={[power(2)]} />);
    expect(screen.getByText(/Spell Points 0\/12/)).toBeTruthy();
    expect(screen.getByText(/Power Points 2\/6/)).toBeTruthy();
    expect(screen.queryByText('Purchase Spell Points')).toBeNull();
  });
  test('warns until Magical Power is bought', () => {
    render(<MagicPanel {...adept} />);
    expect(screen.getByText(/at least one level of Magical Power/)).toBeTruthy();
  });
  test('can bond foci at creation, within the Spell Points', () => {
    const onChangeFoci = jest.fn();
    const { unmount } = render(<MagicPanel {...adept} powers={[power(1)]} foci={[focus(5)]} onChangeFoci={onChangeFoci} />);
    fireEvent.click(screen.getByRole('button', { name: 'Bind' }));
    expect(onChangeFoci).toHaveBeenCalledTimes(1);
    unmount();
    onChangeFoci.mockClear();
    render(<MagicPanel {...adept} powers={[power(1)]} foci={[focus(7)]} onChangeFoci={onChangeFoci} />);
    fireEvent.click(screen.getByRole('button', { name: 'Bind' }));
    expect(onChangeFoci).not.toHaveBeenCalled();
    expect(screen.getByText(/only 6 of 6 are left/)).toBeTruthy();
  });
  test('initiation gives a Power Point only when chosen', () => {
    const initiations = [{ grade: 1, benefit: 'metamagic', metamagicName: 'Masking' }, { grade: 2, benefit: 'power point' }];
    render(<MagicPanel {...adept} powers={[power(1)]} initiateGrade={2} initiations={initiations} />);
    expect(screen.getByText(/Power Points 1\/7/)).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Extra Power Point' })).toBeTruthy();
  });
  test('traditions: only shamanic or hermetic; standard adepts lose the Magician\'s Way', () => {
    const options = (choice) => {
      const { container, unmount } = render(<MagicPanel {...mockProps} magicalChoice={choice} />);
      fireEvent.mouseDown(within(container).getAllByRole('combobox')[0]);
      const names = screen.getAllByRole('option').map((o) => o.textContent);
      unmount();
      return names;
    };
    expect(options('Magician Adept').slice(0, 3)).toEqual(['None', 'Mage', 'Shaman']);
    expect(options('Physical Adept')).not.toContain("Magician's Way");
    expect(options('Physical Adept')).toContain("Totem Way");
  });
});
