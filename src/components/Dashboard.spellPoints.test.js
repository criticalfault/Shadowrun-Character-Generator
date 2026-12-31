import { render, screen, fireEvent } from '@testing-library/react';
import Dashboard from './Dashboard';

// Real Priorities and Point Buy tabs; the other panels are stubs.
jest.mock('./IdentityPanel', () => (props) => (
  <div>
    <button onClick={() => props.ChangeEdition('SR3')}>use SR3</button>
    <button onClick={() => props.ChangeAllowedBooks({ sr3: true, mits: true })}>enable MitS</button>
    <button onClick={() => props.ChangeCGMethod('pointbuy')}>use point buy</button>
  </div>
));
jest.mock('./MagicPanel', () => (props) => (
  <div>
    <span data-testid="points">{props.maxSpellPoints}+{props.purchasedSpellPoints}</span>
    <button onClick={() => props.onChangePurchasedSpellPoints(20)}>buy 20</button>
  </div>
));
jest.mock('./AttributesPanel', () => () => <div />);
jest.mock('./SR2SkillsPanel', () => () => <div />);
jest.mock('./SR3SkillsPanel', () => () => <div />);
jest.mock('./OtakuPanel', () => () => <div />);
jest.mock('./DiceRollerTray', () => () => <div />);
jest.mock('./LoadCharacter', () => () => <div />);
jest.mock('./SignInPopup', () => () => <div />);
jest.mock('./SheetDisplay', () => () => <div />);
jest.mock('./CyberwarePanel', () => () => <div />);
jest.mock('./GearPanel', () => () => <div />);
jest.mock('./DeckingPanel', () => () => <div />);
jest.mock('./VehiclesPanel', () => () => <div />);
jest.mock('./ContactsPanel', () => () => <div />);
jest.mock('./KarmaDisplay', () => () => <div />);
jest.mock('./ChargenBox', () => () => <div />);

const openTab = (name) => fireEvent.click(screen.getByRole('tab', { name }));
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));
const points = () => {
  openTab('Magic');
  return screen.getByTestId('points').textContent;
};
const pickMagic = (from, to) => {
  fireEvent.mouseDown(screen.getAllByRole('combobox').find((el) => el.textContent === from));
  fireEvent.click(screen.getByRole('option', { name: to }));
};

describe('SR3 purchased Spell Points', () => {
  test('survive opening the Priorities tab', () => {
    render(<Dashboard />);
    click('use SR3');
    openTab('Priorities');
    expect(points()).toBe('25+0');
    click('buy 20');
    openTab('Priorities');
    expect(points()).toBe('25+20');
  });

  test('Point Buy: kept on re-open, capped at 50 total, dropped for adepts', () => {
    render(<Dashboard />);
    click('use SR3');
    click('use point buy');
    openTab('Point Buy');
    pickMagic('None', 'Full Magician');
    expect(points()).toBe('25+0');
    click('buy 20');
    openTab('Point Buy');
    expect(points()).toBe('25+20');
    openTab('Point Buy');
    pickMagic('Full Magician', 'Aspected');
    expect(points()).toBe('35+15');
    openTab('Point Buy');
    pickMagic('Aspected', 'Physical Adept');
    expect(points()).toBe('35+0');
  });
});

describe('Magician Adept in Point Buy', () => {
  test('costs 30 Building Points and gets no purchased Spell Points', () => {
    render(<Dashboard />);
    click('use SR3');
    click('enable MitS');
    click('use point buy');
    openTab('Point Buy');
    pickMagic('None', 'Full Magician');
    expect(screen.getByText('Magic Cost: 30')).toBeTruthy();
    expect(points()).toBe('25+0');
    click('buy 20');
    openTab('Point Buy');
    pickMagic('Full Magician', 'Magician Adept');
    expect(screen.getByText('Magic Cost: 30')).toBeTruthy();
    expect(points()).toBe('25+0');
  });
});
