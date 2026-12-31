import { render, screen, fireEvent } from '@testing-library/react';
import Dashboard from './Dashboard';

// Real Priorities, Point Buy and Attributes tabs.
jest.mock('./IdentityPanel', () => (props) => (
  <div>
    <button onClick={() => props.ChangeEdition('SR3')}>use SR3</button>
    <button onClick={() => props.ChangeCGMethod('pointbuy')}>use point buy</button>
  </div>
));
// Stands in for loading a save: a Priority troll with a 0 from before the app checked.
jest.mock('./LoadCharacter', () => (props) => (
  <button onClick={() => props.loadCharacter({
    ...props.BaseCharacter, Edition: 'SR3', edition: 'SR3', race: 'Troll', step: 'chargen',
    raceBonuses: { Body: 5, Quickness: -1, Strength: 4, Charisma: -2, Willpower: 0, Intelligence: -2 },
    priorities: { Attributes: 'A', Skills: 'B', Race: 'C', Resources: 'D', Magic: 'E' },
    maxAttributePoints: 30,
    attributes: { ...props.BaseCharacter.attributes, Body: 6, Charisma: 0, Intelligence: 5 },
  })}>load troll</button>
));
jest.mock('./DiceRollerTray', () => () => <div />);
jest.mock('./SignInPopup', () => () => <div />);

const openTab = (name) => fireEvent.click(screen.getByRole('tab', { name }));
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (from, to) => {
  fireEvent.mouseDown(screen.getAllByRole('combobox').find((el) => el.textContent === from));
  fireEvent.click(screen.getByRole('option', { name: to }));
};
const totals = () => {
  openTab('Attributes');
  return Object.fromEntries([...document.querySelectorAll('tbody tr')].slice(0, 6)
    .map((r) => [r.cells[0].textContent, Number(r.cells[r.cells.length - 1].textContent)]));
};
const pointsUsed = () => document.querySelector('#chargenBoxMain').textContent.match(/Attributes: (\d+\/\d+)/)[1];

describe('SR3: no Attribute below 1 after racial modifiers (SR3 p. 55)', () => {
  test('Point Buy: picking a troll raises the minimums and the points bought', () => {
    render(<Dashboard />);
    click('use SR3');
    click('use point buy');
    openTab('Point Buy');
    expect(pointsUsed()).toBe('6/6');
    pick('Human', 'Troll');
    expect(screen.getByText('Attribute Cost: 22')).toBeTruthy();
    expect(pointsUsed()).toBe('11/11');
    expect(totals()).toEqual({ Body: 6, Quickness: 1, Strength: 5, Charisma: 1, Intelligence: 1, Willpower: 1 });
  });

  test('Priorities: a saved troll with a 0 is repaired when loaded', () => {
    render(<Dashboard />);
    click('load troll');
    expect(totals()).toEqual({ Body: 11, Quickness: 1, Strength: 5, Charisma: 1, Intelligence: 3, Willpower: 1 });
    openTab('Priorities');
    pick('Troll', 'Elf');
    pick('Elf', 'Troll');
    expect(Object.values(totals()).every((v) => v >= 1)).toBe(true);
  });
});
