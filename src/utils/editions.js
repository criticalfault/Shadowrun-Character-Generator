// Keeping SR2 and SR3 apart.
// Every book in Books.json has an edition: "SR2", "SR3", or "both" for fan and
// conversion books that can be turned on in either edition (off by default).
import AllBooks from '../data/Books.json';

export const SHARED_EDITION = 'both';

export const bookEdition = (code) => AllBooks[String(code ?? '').toLowerCase()]?.edition ?? null;

// True when the book belongs only to the other edition. Unknown codes and
// shared books are not "wrong"; the allowed-books filter handles those.
export function isWrongEdition(bookCode, edition) {
  if (!bookCode) return false;
  const e = bookEdition(bookCode);
  return !!e && e !== SHARED_EDITION && e !== edition;
}

export const editionBooks = (edition) => Object.keys(AllBooks).filter((k) => AllBooks[k].edition === edition);
export const sharedBooks = () => Object.keys(AllBooks).filter((k) => AllBooks[k].edition === SHARED_EDITION);

// Choices that come from one edition's data. While a character has any of
// these, the edition can't be switched (the other edition's rules and data
// don't apply to them).
const PICK_FIELDS = [
  ['skills', 'skills'], ['gear', 'gear'], ['cyberware', 'cyberware'], ['bioware', 'bioware'],
  ['spells', 'spells'], ['powers', 'adept powers'], ['foci', 'foci'], ['edges', 'edges'], ['flaws', 'flaws'],
  ['decks', 'cyberdecks'], ['agents', 'agents'], ['complexForms', 'complex forms'], ['sprites', 'sprites'],
  ['vehicles', 'vehicles'], ['drones', 'drones'], ['weapons', 'weapons'], ['inventory', 'inventory'],
  ['customWeapons', 'custom weapons'], ['customVehicles', 'custom vehicles'], ['customDecks', 'custom decks'],
];

export function editionPicks(character) {
  return PICK_FIELDS
    .filter(([field]) => Array.isArray(character?.[field]) && character[field].length > 0)
    .map(([field, label]) => ({ field, label, count: character[field].length }));
}

export const hasEditionPicks = (character) => editionPicks(character).length > 0;
