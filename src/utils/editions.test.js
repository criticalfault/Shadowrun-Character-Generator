import AllBooks from '../data/Books.json';
import { isWrongEdition, editionPicks, hasEditionPicks, sharedBooks } from './editions';

test('every book has an edition', () => {
  const missing = Object.keys(AllBooks).filter((k) => !['SR2', 'SR3', 'both'].includes(AllBooks[k].edition));
  expect(missing).toEqual([]);
});

test('fan and conversion books are shared and off by default', () => {
  expect(sharedBooks()).toContain('ray');
  for (const k of sharedBooks()) expect(AllBooks[k].loadByDefault).toBe(false);
});

test('isWrongEdition', () => {
  expect(isWrongEdition('sr2', 'SR3')).toBe(true);
  expect(isWrongEdition('sr3', 'SR3')).toBe(false);
  expect(isWrongEdition('ray', 'SR3')).toBe(false);
  expect(isWrongEdition('ray', 'SR2')).toBe(false);
  expect(isWrongEdition('nosuchbook', 'SR3')).toBe(false);
  expect(isWrongEdition(undefined, 'SR3')).toBe(false);
});

test('edition picks', () => {
  expect(hasEditionPicks({ gear: [], contacts: [{}] })).toBe(false);
  expect(editionPicks({ gear: [{}, {}], spells: [{}] })).toEqual([
    { field: 'gear', label: 'gear', count: 2 },
    { field: 'spells', label: 'spells', count: 1 },
  ]);
});
