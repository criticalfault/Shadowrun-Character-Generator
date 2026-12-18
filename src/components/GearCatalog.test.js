import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import GearCatalog from './GearCatalog';

const GearData = {
  Firearms: {
    attributes: ['Concealability', 'Ammunition', 'Mode', 'Damage', 'Weight', 'Availability', 'Cost', 'Street Index', 'Accessories', 'BookPage', ''],
    entries: [
      { Name: 'Ares Predator (HPist)', Concealability: '5', Ammunition: '15 (c)', Mode: 'SA', Damage: '9M', Availability: '3/24hrs', Cost: '450', BookPage: 'sr3.276' },
      { Name: 'Ares Viper Slivergun (HPist)', Concealability: '6', Ammunition: '30 (c)', Mode: 'SA/BF', Damage: '9S(f)', Availability: '3/36hrs', Cost: '600', BookPage: 'sr3.276' },
      { Name: 'Raygun Blaster (HPist)', Concealability: '5', Ammunition: '10', Mode: 'SA', Damage: '10M', Availability: '4/48hrs', Cost: '900', BookPage: 'ray.000' },
      { Name: 'Old Gun (HPist)', Concealability: '5', Ammunition: '10', Mode: 'SA', Damage: '9M', Availability: '3/24hrs', Cost: '300', BookPage: 'sr2.???' },
      { Name: 'Panther Assault Cannon (ACan)', Concealability: '-', Ammunition: '15 (c)', Mode: 'SS', Damage: '18D', Availability: '16/14 days', Cost: '6500', BookPage: 'sr3.280' },
    ],
  },
  'Stuff With Ratings': {
    attributes: ['Concealability', 'Rating', 'Weight', 'Availability', 'Cost', 'Street Index', 'BookPage', ''],
    entries: [1, 2, 3, 7].map((r) => ({ Name: `Zetatech Radar Detector [${r}]`, Rating: String(r), Availability: `${r}/48hrs`, Cost: String(r * 100), BookPage: 'sr3.290' })),
  },
  'Miscellaneous Components': {
    attributes: ['Cost', 'Availability', 'Street Index', 'Legal', 'BookPage'],
    entries: [{ Name: 'Vid-link Transmitter (per Rating)', Cost: 'Rating×2000', Availability: '4/48hrs', BookPage: 'sr3.302' }],
  },
};

const setup = (props = {}) => {
  const onAdd = jest.fn();
  render(<GearCatalog GearData={GearData} Edition="SR3" BooksFilter={['sr3']} chargen enforceAvailability onAdd={onAdd} {...props} />);
  return onAdd;
};

test('opens on heavy pistols and hides books that are off and other editions', () => {
  setup();
  const table = screen.getByRole('table', { name: 'Gear items' });
  expect(within(table).getByText('Ares Predator')).toBeTruthy();
  expect(within(table).queryByText('Raygun Blaster')).toBeNull();
  expect(within(table).queryByText('Old Gun')).toBeNull();
});

test('turning a book on shows its items', () => {
  setup({ BooksFilter: ['sr3', 'ray'] });
  expect(screen.getByText('Raygun Blaster')).toBeTruthy();
});

test('search looks across categories', () => {
  setup();
  fireEvent.change(screen.getByLabelText('Search all gear'), { target: { value: 'radar' } });
  expect(screen.getByText(/results? for/)).toBeTruthy();
  expect(screen.getByText('Zetatech Radar Detector')).toBeTruthy();
});

test('availability filter hides items over 8 at creation, and can be turned off', () => {
  setup();
  fireEvent.change(screen.getByLabelText('Search all gear'), { target: { value: 'panther' } });
  expect(screen.queryByText('Panther Assault Cannon')).toBeNull();
  fireEvent.click(screen.getByText('Availability 8 or less'));
  expect(screen.getByText('Panther Assault Cannon')).toBeTruthy();
});

test('rated items are one row with a rating picker; rating 7 is blocked at creation', () => {
  const onAdd = setup();
  fireEvent.change(screen.getByLabelText('Search all gear'), { target: { value: 'radar' } });
  fireEvent.click(screen.getByText('Zetatech Radar Detector'));
  fireEvent.mouseDown(screen.getByLabelText('Rating'));
  fireEvent.click(within(screen.getByRole('listbox')).getByText('7'));
  fireEvent.click(screen.getByText('Add to character'));
  expect(onAdd).not.toHaveBeenCalled();
  expect(screen.getByText(/Rating 7 is over 6/)).toBeTruthy();
});

test('adding a gun records category, quantity and cost', () => {
  const onAdd = setup();
  fireEvent.click(screen.getByText('Ares Predator'));
  fireEvent.change(screen.getByLabelText('Qty'), { target: { value: '2' } });
  fireEvent.click(screen.getByText('Add to character'));
  expect(onAdd).toHaveBeenCalledTimes(1);
  const [entry, opts] = onAdd.mock.calls[0];
  expect(entry).toMatchObject({ Name: 'Ares Predator (HPist)', Type: 'Firearms', Amount: 2, Cost: '450' });
  expect(opts).toEqual({ modify: false });
});

test('a formula price needs the rating before it can be added', () => {
  const onAdd = setup();
  fireEvent.change(screen.getByLabelText('Search all gear'), { target: { value: 'vid-link' } });
  fireEvent.click(screen.getByText('Vid-link Transmitter (per Rating)'));
  fireEvent.click(screen.getByText('Add to character'));
  expect(onAdd).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Rating'), { target: { value: '3' } });
  fireEvent.click(screen.getByText('Add to character'));
  expect(onAdd.mock.calls[0][0]).toMatchObject({ Cost: '6000', Rating: '3' });
});

test('rated electronics are split into sub-groups like firearms', () => {
  const { ratedClass } = require('../utils/gearCatalog');
  expect(ratedClass({ Name: 'Nanoscanner [3]' })).toBe('Survival and medical');
  expect(ratedClass({ Name: 'Bug Scanner [4]' })).toBe('Surveillance countermeasures');
  expect(ratedClass({ Name: 'Type III Maglock [5]' })).toBe('Security devices and B&E tools');
  expect(ratedClass({ Name: 'Laser Microphone [2]' })).toBe('Surveillance');
  expect(ratedClass({ Name: 'Transceiver [6]' })).toBe('Communications');
  expect(ratedClass({ Name: 'Thermal Dampening [2]' })).toBe('Armor modifications');
  expect(ratedClass({ Name: 'Zetatech Gizmo [1]' })).toBe('Other rated gear');
});
