import {
  SR3_RACE_MODIFIERS, SR3_METAVARIANTS, SR3_ATTRIBUTES, sr3RacialLimit, sr3AttributeKarmaCost,
  minAttributePoints, minAttributePointsTotal, raiseToMinimums,
  sr3SpellPoints, sr3KeepPurchasedSpellPoints, effectiveRaceKey, normalizeRaceKey, SR3_BP_RESOURCES, SR3_BP_MAGIC, SR3_BP_RACE,
} from './sr3Chargen';

const ORDER = ['Body', 'Quickness', 'Strength', 'Charisma', 'Intelligence', 'Willpower'];

describe('SR3 racial modifiers', () => {
  // [Body, Quickness, Strength, Charisma, Intelligence, Willpower]
  const book = {
    // Racial Modifications Table, SR3 p. 56
    Human: [0, 0, 0, 0, 0, 0],
    Dwarf: [1, 0, 2, 0, 0, 1],
    Elf: [0, 1, 0, 2, 0, 0],
    Ork: [3, 0, 2, -1, -1, 0],
    Troll: [5, -1, 4, -2, -2, 0],
    // Metahuman Variants, Shadowrun Companion pp. 38-43
    Cyclops: [5, -1, 6, -2, -2, 0],
    Koborokuru: [1, 0, 2, 0, 0, 1],
    Fomori: [4, -1, 3, 0, -2, 0],
    Menehune: [2, 0, 1, 0, 0, 1],
    Hobgoblin: [2, 0, 2, -1, 0, 0],
    Giant: [5, -1, 5, -2, -2, 0],
    Gnome: [1, 0, 1, 0, 0, 2],
    Oni: [2, 0, 2, -1, -1, 1],
    Wakyambi: [0, 0, 0, 2, 0, 1],
    Ogre: [3, 0, 2, 0, -1, 0],
    Minotaur: [4, -1, 3, -1, -1, 0],
    Satyr: [3, -1, 2, -1, -1, 1],
    'Night One': [0, 2, 0, 2, 0, 0],
    Dryad: [-1, 1, -1, 3, 0, 0],
  };
  test.each(Object.keys(book))('%s matches the book', (race) => {
    ORDER.forEach((attr, i) => expect(SR3_RACE_MODIFIERS[race][attr]).toBe(book[race][i]));
  });
  test('every listed metavariant has modifiers', () => {
    Object.values(SR3_METAVARIANTS).flat().forEach((v) => expect(SR3_RACE_MODIFIERS[v]).toBeDefined());
  });
});

describe('SR3 Racial Modified Limits (SR3 p. 245)', () => {
  // Racial Attribute Limit Table: limit (maximum)
  const table = {
    Elf: { Body: [6, 9], Quickness: [7, 11], Strength: [6, 9], Charisma: [8, 12], Intelligence: [6, 9], Willpower: [6, 9] },
    Dwarf: { Body: [7, 11], Quickness: [6, 9], Strength: [8, 12], Charisma: [6, 9], Intelligence: [6, 9], Willpower: [7, 11] },
    Ork: { Body: [9, 14], Quickness: [6, 9], Strength: [8, 12], Charisma: [5, 8], Intelligence: [5, 8], Willpower: [6, 9] },
    Troll: { Body: [11, 17], Quickness: [5, 8], Strength: [10, 15], Charisma: [4, 6], Intelligence: [4, 6], Willpower: [6, 9] },
    Human: { Body: [6, 9], Quickness: [6, 9], Strength: [6, 9], Charisma: [6, 9], Intelligence: [6, 9], Willpower: [6, 9] },
  };
  Object.entries(table).forEach(([race, attrs]) => {
    test(`${race} matches the table`, () => {
      SR3_ATTRIBUTES.forEach((attr) => {
        expect(sr3RacialLimit(race, attr)).toEqual({ limit: attrs[attr][0], max: attrs[attr][1] });
      });
    });
  });
  test('Exceptional Attribute recalculates the maximum (SRComp p. 17: human Body 7 -> 11)', () => {
    expect(sr3RacialLimit('Human', 'Body', 1)).toEqual({ limit: 7, max: 11 });
  });
  test('metavariants use their own modifiers', () => {
    expect(sr3RacialLimit('Cyclops', 'Strength')).toEqual({ limit: 12, max: 18 });
    expect(sr3RacialLimit('Giants', 'Body')).toEqual({ limit: 11, max: 17 });
  });
});

describe('Karma to raise an Attribute (SR3 p. 244)', () => {
  test('2 x new rating up to the limit', () => {
    expect(sr3AttributeKarmaCost(5, { limit: 6, max: 9 })).toBe(12);
  });
  test('3 x new rating above the limit (elf Strength 6 -> 7 costs 21)', () => {
    expect(sr3AttributeKarmaCost(6, sr3RacialLimit('Elf', 'Strength'))).toBe(21);
  });
  test('cannot pass the Attribute Maximum', () => {
    expect(sr3AttributeKarmaCost(9, { limit: 6, max: 9 })).toBeNull();
  });
});

describe('Spell Points and Building Points', () => {
  test('full 25, aspected 35, adepts none (SR3 pp. 54-55)', () => {
    expect(sr3SpellPoints('Full Magician')).toBe(25);
    expect(sr3SpellPoints('Aspected')).toBe(35);
    expect(sr3SpellPoints('Physical Adept')).toBe(0);
  });
  test('purchased points are kept up to 50 total (SR3 pp. 55, 60)', () => {
    expect(sr3KeepPurchasedSpellPoints(10, 25)).toBe(10);
    expect(sr3KeepPurchasedSpellPoints(25, 35)).toBe(15);
    expect(sr3KeepPurchasedSpellPoints(undefined, 25)).toBe(0);
  });
  test('Building Points Table (SRComp p. 14)', () => {
    expect(SR3_BP_RACE).toEqual({ Human: 0, Dwarf: 5, Ork: 5, Elf: 10, Troll: 10 });
    expect(SR3_BP_MAGIC.Aspected).toBe(25);
    expect(SR3_BP_MAGIC['Full Magician']).toBe(30);
    expect(SR3_BP_MAGIC['Physical Adept']).toBe(25);
    expect(SR3_BP_MAGIC['Magician Adept']).toBe(30); // Priority A like a full magician (MitS p. 22)
    expect(SR3_BP_RESOURCES[500]).toBe(-5);
    expect(SR3_BP_RESOURCES[1000000]).toBe(30);
  });
});

describe('effectiveRaceKey', () => {
  test('uses the metavariant only when the option is on', () => {
    expect(effectiveRaceKey({ race: 'Troll', isMetaVariant: true, metaVariantType: 'Minotaurs' })).toBe('Minotaur');
    expect(effectiveRaceKey({ race: 'Troll', isMetaVariant: false, metaVariantType: 'Cyclops' })).toBe('Troll');
    expect(normalizeRaceKey('Giants')).toBe('Giant');
  });
});

describe('Attribute minimums (SR3 p. 55)', () => {
  const as = (race, extra = {}) => ({ raceBonuses: SR3_RACE_MODIFIERS[race], ...extra });
  test('1 after racial modifiers', () => {
    expect(minAttributePoints(as('Human'), 'Charisma')).toBe(1);
    expect(minAttributePoints(as('Troll'), 'Charisma')).toBe(3);
    expect(minAttributePoints(as('Troll'), 'Quickness')).toBe(2);
    expect(minAttributePoints(as('Troll'), 'Body')).toBe(1);
    expect(minAttributePoints(as('Dryad'), 'Strength')).toBe(2);
    expect(minAttributePointsTotal(as('Human'))).toBe(6);
    expect(minAttributePointsTotal(as('Troll'))).toBe(11);
  });
  test('a Bonus Attribute Point counts', () => {
    expect(minAttributePoints(as('Troll', { edges: [{ id: 'bonus-attribute-point', note: 'Charisma' }] }), 'Charisma')).toBe(2);
  });
  test('raises only what is too low, including old saves with 0 or nothing', () => {
    const attributes = { Body: 4, Quickness: 0, Strength: 3, Charisma: 1, Intelligence: 5, Magic: 0 };
    expect(raiseToMinimums(as('Troll', { attributes }))).toEqual({ ...attributes, Quickness: 2, Charisma: 3, Willpower: 1 });
    const fine = { Body: 1, Quickness: 1, Strength: 1, Charisma: 1, Intelligence: 1, Willpower: 1 };
    expect(raiseToMinimums(as('Human', { attributes: fine }))).toBe(fine);
  });
});
