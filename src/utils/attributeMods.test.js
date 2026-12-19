import { parseMods, sumImplantMods, biowareAttributeBonuses, biowareNaturalBonus } from './attributeMods';
import { naturalAttribute, naturalReaction } from './skills';
import { initiativeRows, attributeReaction } from './initiative';

const bioware = [
  { Name: 'Muscle Toner[2]', Mods: '+2RCK,' },
  { Name: 'Enhanced Articulation', Mods: '+1NCT,' },
  { Name: 'Cerebral Booster[2]', Mods: '+2RNT,+1TAS' },
  { Name: 'Synaptic Accel.[1]', Mods: '+1NNI,' },
  { Name: 'Orthoskin[2]', Mods: '+1IMP,+1BAL,' },
];

const base = {
  Edition: 'SR3',
  attributes: { Body: 4, Quickness: 4, Strength: 4, Charisma: 3, Intelligence: 4, Willpower: 4 },
  raceBonuses: {},
  bioware,
  cyberware: [],
  // The Cyberware tab stores cyberware and bioware together (here: bioware only).
  cyberAttributeBonuses: { Quickness: 2, Intelligence: 2, Reaction: 1, Initative: 1, Impact: 1, Ballastic: 1, Task_Pool: 1 },
  magicalAttributeBonuses: {},
};

describe('attribute mods', () => {
  test('parses mod codes, including multi-digit amounts and R-prefixed codes', () => {
    expect(parseMods(['+2RCK', '+10BOD', '-1CHA', ''])).toEqual([{ Quickness: 2 }, { Body: 10 }, { Charisma: -1 }]);
  });

  test('sums implant mods', () => {
    expect(sumImplantMods(bioware)).toMatchObject({ Quickness: 2, Reaction: 1, Intelligence: 2, Initative: 1, Task_Pool: 1, Impact: 1 });
  });

  test('only Attributes from bioware are natural (M&M p. 77)', () => {
    expect(biowareAttributeBonuses(bioware)).toEqual({ Body: 0, Quickness: 2, Strength: 0, Charisma: 0, Intelligence: 2, Willpower: 0, Reaction: 1 });
  });

  test('SR2 characters are left alone', () => {
    expect(biowareNaturalBonus({ ...base, Edition: 'SR2' }, 'Quickness')).toBe(0);
  });
});

describe('bioware counts as natural (SR3)', () => {
  test('natural ratings include bioware', () => {
    expect(naturalAttribute(base, 'Quickness')).toBe(6);
    expect(naturalAttribute(base, 'Intelligence')).toBe(6);
    expect(naturalReaction(base)).toBe(7); // (6 + 6) / 2 + 1 Enhanced Articulation
  });

  test('current ratings are not doubled', () => {
    expect(attributeReaction(base)).toBe(7);
    const physical = initiativeRows(base).find((r) => r.key === 'physical');
    expect(physical.reaction).toBe(7);
    expect(physical.dice).toBe(2); // Synaptic Accelerator stays an augmentation
  });

  test('astral initiative uses Intelligence with bioware', () => {
    const astral = initiativeRows(base, { magicalChoice: 'Full Magician' }).find((r) => r.key === 'astral');
    expect(astral.reaction).toBe(26);
  });
});
