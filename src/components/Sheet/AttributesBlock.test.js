import React from 'react';
import { render, screen } from '@testing-library/react';
import AttributesBlock from './AttributesBlock';

const attrs = () => ({ Body: 4, Quickness: 5, Strength: 4, Charisma: 3, Intelligence: 4, Willpower: 6, Essence: 6, Magic: 0 });
const row = (name) => screen.getByText(name).closest('tr');

test('Reaction is (Quickness + Intelligence) / 2, round down — not Willpower (SR3 pp. 41, 56)', () => {
  render(<AttributesBlock attributes={attrs()} />);
  expect(row('Reaction').textContent).toContain('4');
  expect(row('Reaction').textContent).not.toContain('5.5');
});

test('drug changes show on the attribute and flow into Reaction', () => {
  render(<AttributesBlock attributes={attrs()} drugBonuses={{ Quickness: 2 }} />);
  expect(row('Quickness').textContent).toMatch(/7\s*\(\+2 drug\)/);
  expect(row('Reaction').textContent).toMatch(/5\s*\(\+1 drug\)/);
});

test('SR2 keeps its old Reaction display until the SR2 pass', () => {
  render(<AttributesBlock attributes={attrs()} edition="SR2" />);
  expect(row('Reaction').textContent).toContain('5.5');
});

test('bioware counts as natural: Base includes it, Total is not doubled (M&M p. 77)', () => {
  // Muscle Toner 2: the Cyberware tab stores it in cyberBonuses; bioBonuses marks it natural.
  render(<AttributesBlock attributes={attrs()} cyberBonuses={{ Quickness: 2 }} bioBonuses={{ Quickness: 2 }} />);
  const cells = row('Quickness').querySelectorAll('td');
  expect(cells[1].textContent).toMatch(/7\s*\(\+2 bio\)/);
  expect(cells[2].textContent).toBe('7');
  // Reaction Base = (7 + 4) / 2 = 5
  expect(row('Reaction').querySelectorAll('td')[1].textContent).toBe('5');
});
