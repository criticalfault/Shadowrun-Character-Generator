import {
  freeContactAllowance, contactCosts, contactsTotalCost, contactUpkeep, friendsOfAFriend,
  karmaToRaise, contactPerks, contactWarnings, contactBonusSummary,
} from './contacts';

const p = (Level, extra = {}) => ({ Name: 'x', Kind: 'person', Level, ...extra });

describe('SR3 contact costs (SR3 pp. 61-62)', () => {
  it('gives two free Level 1 contacts, then 5,000 / 10,000 / 200,000', () => {
    expect(contactsTotalCost([p(1), p(1)])).toBe(0);
    expect(contactsTotalCost([p(1), p(1), p(1)])).toBe(5000);
    expect(contactsTotalCost([p(2), p(3)])).toBe(210000);
  });
  it('free slots only cover Level 1 people, whatever the old Type flag says', () => {
    expect(contactCosts([p(2, { Type: 'free' }), p(1, { Type: 'purchased' })]).map((c) => c.cost)).toEqual([10000, 0]);
  });
  it('Extra Contact and Friends Abroad add free Level 1 contacts', () => {
    const edges = [{ id: 'extra-contact' }, { id: 'extra-contact' }, { id: 'friends-abroad' }];
    expect(freeContactAllowance(edges)).toBe(5);
    expect(contactsTotalCost([p(1), p(1), p(1), p(1), p(1), p(1)], edges)).toBe(5000);
  });
  it('contacts earned in play cost nothing', () => {
    expect(contactsTotalCost([p(1), p(1), p(2, { Type: 'earned' })])).toBe(0);
  });
  it('data havens cost as Level 2 and databases as Level 1, never free (Matrix p. 128)', () => {
    expect(contactsTotalCost([{ Kind: 'dataHaven', Name: 'Shadowland', Level: 2 }])).toBe(10000);
    expect(contactsTotalCost([{ Kind: 'database', Name: 'Intel-XS', Level: 1 }])).toBe(5000);
  });
});

describe('upkeep, FOFs, Karma (SRComp pp. 60-62)', () => {
  it('upkeep is 500 / 3,000 / 7,000 a year; databases as Level 1, Lone Star doubled', () => {
    expect([1, 2, 3].map((l) => contactUpkeep(p(l)))).toEqual([500, 3000, 7000]);
    expect(contactUpkeep({ Kind: 'dataHaven', Name: 'Shadowland', Level: 2 })).toBe(3000);
    expect(contactUpkeep({ Kind: 'database', Name: 'Intel-XS' })).toBe(500);
    expect(contactUpkeep({ Kind: 'database', Name: 'Lone Star Criminal Archives' })).toBe(1000);
  });
  it('contacts know one FOF per level; fixers and Mr. Johnsons two', () => {
    expect(friendsOfAFriend(p(1, { Archtype: 'Bartender' })).total).toBe(3);
    expect(friendsOfAFriend(p(1, { Archtype: 'Fixer' })).total).toBe(6);
    expect(friendsOfAFriend(p(1, { Archtype: 'Mr. Johnson' })).perLevel).toBe(2);
    expect(friendsOfAFriend({ Kind: 'database', Name: 'Intel-XS' })).toBeNull();
  });
  it('raising a level costs 2 x the new level, people only', () => {
    expect(karmaToRaise(p(1))).toBe(4);
    expect(karmaToRaise(p(2))).toBe(6);
    expect(karmaToRaise(p(3))).toBeNull();
    expect(karmaToRaise({ Kind: 'dataHaven', Name: 'Shadowland', Level: 2 })).toBeNull();
  });
});

describe('perks and warnings', () => {
  it('shows the level bonuses (SR3 p. 255)', () => {
    expect(contactPerks(p(2)).join(' ')).toMatch(/\+1 die/);
    expect(contactPerks(p(3)).join(' ')).toMatch(/Willpower \(6\)/);
    expect(contactBonusSummary(p(2))).toBe('+1 Etiquette dice; Willpower (5) to protect you');
    expect(contactBonusSummary({ Kind: 'database', Name: 'Department of Corrections' })).toMatch(/\+3 TN/);
    expect(contactPerks({ Kind: 'dataHaven', Name: 'Shadowland' }).join(' ')).toMatch(/-2 TN/);
  });
  it('warns for Hung Out to Dry and Shadowland without Computer', () => {
    const w = contactWarnings([{ Kind: 'dataHaven', Name: 'Shadowland' }], { flaws: [{ id: 'hung-out-to-dry' }], skills: [] });
    expect(w).toHaveLength(2);
    expect(contactWarnings([{ Kind: 'dataHaven', Name: 'Shadowland' }], { skills: [{ name: 'Computer', rating: 1 }] })).toEqual([]);
  });
});
