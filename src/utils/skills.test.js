import {
  naturalAttribute, naturalReaction, linkedAttributeValue, skillCost, knowledgeSkillPoints, languageSkillPoints,
  languageOverflow, readWriteRating, knowledgeCategoryProblem, activeSkillProblem, languageProblem,
  maxManeuvers, minManeuvers,
} from './skills';
import Skills from '../data/SR3/ActiveSkills.json';

const zero = { Body: 0, Quickness: 0, Strength: 0, Charisma: 0, Willpower: 0, Intelligence: 0, Reaction: 0 };
const character = (attributes, raceBonuses = zero, extra = {}) => ({ attributes, raceBonuses, edges: [], ...extra });

describe('Skill Cost Table (SR3 p. 57)', () => {
  test('1 point per rating point up to the attribute, 2 above', () => {
    expect(skillCost(6, 5)).toBe(7); // Stealth 6 with Quickness 5
    expect(skillCost(6, 3)).toBe(9); // Athletics 6 with Body 3
    expect(skillCost(4, 4)).toBe(4);
  });
});

describe('linked attributes', () => {
  test('racial modifiers and Bonus Attribute Point count', () => {
    const troll = character({ Intelligence: 6, Quickness: 6 }, { ...zero, Intelligence: -2, Quickness: -1 });
    expect(naturalAttribute(troll, 'Intelligence')).toBe(4);
    const edge = character({ Strength: 4 }, zero, { edges: [{ id: 'bonus-attribute-point', note: 'Strength' }] });
    expect(naturalAttribute(edge, 'Strength')).toBe(5);
  });

  test('Reaction-linked skills use (Quickness + Intelligence) / 2 (SR3 p. 56)', () => {
    const ch = character({ Quickness: 5, Intelligence: 4 });
    expect(naturalReaction(ch)).toBe(4);
    expect(linkedAttributeValue(ch, 'RCT')).toBe(4);
    expect(skillCost(4, linkedAttributeValue(ch, 'RCT'))).toBe(4);
    expect(skillCost(6, linkedAttributeValue(ch, 'RCT'))).toBe(8);
  });

  test('knowledge and language skills link to Intelligence', () => {
    const ch = character({ Intelligence: 4 });
    expect(linkedAttributeValue(ch, 'KNO')).toBe(4);
    expect(linkedAttributeValue(ch, 'LAN')).toBe(4);
  });
});

describe('knowledge and language points', () => {
  test('SR3 p. 59 Troll Combat Mage: Intelligence 4 after the troll modifier gives 20 and 6', () => {
    const troll = character({ Intelligence: 6 }, { ...zero, Intelligence: -2 });
    expect(knowledgeSkillPoints(troll)).toBe(20);
    expect(languageSkillPoints(troll)).toBe(6);
  });

  test('Illiterate and Uneducated get Intelligence x 3 (SRComp pp. 23, 25)', () => {
    expect(knowledgeSkillPoints(character({ Intelligence: 4 }, zero, { edges: [{ id: 'illiterate' }] }))).toBe(12);
    expect(knowledgeSkillPoints(character({ Intelligence: 4 }, zero, { edges: [{ id: 'uneducated' }] }))).toBe(12);
  });

  test('language points past the pool come from knowledge points (SR3 p. 58)', () => {
    expect(languageOverflow(8, 6)).toBe(2); // English 4 + Japanese 4 with 6 language points
    expect(languageOverflow(5, 6)).toBe(0);
  });

  test('Read/Write is half the language, rounded down; none when Illiterate', () => {
    expect(readWriteRating(4, character({}))).toBe(2);
    expect(readWriteRating(5, character({}))).toBe(2);
    expect(readWriteRating(4, character({}, zero, { edges: [{ id: 'illiterate' }] }))).toBe(0);
  });

  test('education flaws close knowledge categories and languages', () => {
    const ill = character({}, zero, { edges: [{ id: 'illiterate' }] });
    const unedu = character({}, zero, { edges: [{ id: 'uneducated' }] });
    expect(knowledgeCategoryProblem(ill, 'AC')).toMatch(/Illiterate/);
    expect(knowledgeCategoryProblem(ill, 'BK')).toBe(null);
    expect(knowledgeCategoryProblem(unedu, 'BK')).toMatch(/Uneducated/);
    expect(knowledgeCategoryProblem(character({}), 'AC')).toBe(null);
    expect(languageProblem(unedu, [{ name: 'English' }])).toMatch(/one language/);
    expect(languageProblem(unedu, [])).toBe(null);
  });
});

describe('active skill limits', () => {
  test('magical skills need a Magic Rating (SR3 p. 57)', () => {
    expect(activeSkillProblem(character({}, zero, { magicalChoice: 'None' }), { name: 'Sorcery', category: 'Magical skills', rating: 4 })).toMatch(/Magic Rating/);
    expect(activeSkillProblem(character({}, zero, { magicalChoice: 'Full Magician' }), { name: 'Sorcery', category: 'Magical skills', rating: 4 })).toBe(null);
  });

  test('Illiterate caps Computer at 1 (SRComp p. 23)', () => {
    const ill = character({}, zero, { edges: [{ id: 'illiterate' }] });
    expect(activeSkillProblem(ill, { name: 'Computer', category: 'Technical skills', rating: 2 })).toMatch(/Computer/);
    expect(activeSkillProblem(ill, { name: 'Computer', category: 'Technical skills', rating: 1 })).toBe(null);
  });
});

describe('martial arts maneuvers (CC p. 90)', () => {
  test('one maneuver per 2 full points', () => {
    expect(maxManeuvers(5)).toBe(2); // Aikido 5: up to 2
    expect(maxManeuvers(1)).toBe(0);
    expect(maxManeuvers(4)).toBe(2);
  });

  test('a maneuver is needed before rising another 2 points; Brawling is exempt', () => {
    expect(minManeuvers('MA:Wildcat', 3)).toBe(0);
    expect(minManeuvers('MA:Wildcat', 4)).toBe(1);
    expect(minManeuvers('MA:Wildcat', 6)).toBe(2);
    expect(minManeuvers('MA:Brawling', 6)).toBe(0);
  });
});

describe('skills data corrections (2026-12-17)', () => {
  const all = (cat) => Skills[cat].map((s) => s.name);
  test('Off-Hand Whips is Quickness and Chainsaw exists (CC p. 114)', () => {
    expect(Skills['Combat skills'].find((s) => s.name === 'Off-Hand Whips').attribute).toBe('QCK');
    expect(Skills['Combat skills'].find((s) => s.name === 'Chainsaw')).toMatchObject({ attribute: 'STR', source: 'cc.114' });
  });
  test('Vehicle Tactics is only a Small Unit Tactics specialization (R3)', () => {
    expect(all('Technical skills')).not.toContain('Vehicle Tactics');
    expect(Skills['Technical skills'].find((s) => s.name === 'Small Unit Tactics').specializations.map((s) => s.name)).toContain('Vehicle Tactics');
  });
  test('no duplicate martial arts styles', () => {
    expect(all('Martial Arts(MA)')).not.toContain('MA:Juijitsu');
    expect(all('Martial Arts(MA)')).not.toContain('MA:Kick Boxing');
    const names = all('Martial Arts(MA)');
    expect(new Set(names).size).toBe(names.length);
  });
  test('every martial art links to Strength (CC p. 88)', () => {
    expect(Skills['Martial Arts(MA)'].every((s) => s.attribute === 'STR')).toBe(true);
  });
});
