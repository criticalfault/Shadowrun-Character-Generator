import { woundLevel, woundInitiativeModifier, initiativeRows, dicePools, totalIncrementalCost } from './initiative';
import { rollInitiative, rerollFailures } from '../dice/rollSR';

const base = (over = {}) => ({
  attributes: { Body: 4, Quickness: 5, Strength: 4, Charisma: 4, Intelligence: 6, Willpower: 5, Magic: 6 },
  raceBonuses: {}, cyberAttributeBonuses: {}, magicalAttributeBonuses: {}, cyberware: [], skills: [],
  karmaPool: 1, karmaPoolBurned: 0, ...over,
});
const row = (rows, key) => rows.find((r) => r.key === key);

describe('wounds (SR3 p. 126)', () => {
  it('maps boxes to Light/Moderate/Serious', () => {
    expect([0, 1, 2, 3, 5, 6, 10].map(woundLevel)).toEqual([0, 1, 1, 2, 2, 3, 3]);
  });
  it('adds Stun and Physical: Serious physical + Light stun = -4', () => {
    expect(woundInitiativeModifier(1, 6)).toBe(-4);
    expect(woundInitiativeModifier(2, 2, 2)).toBe(-0);
  });
});

describe('initiative rows', () => {
  it('physical: Reaction + 1D6 plus wired reflexes', () => {
    const r = row(initiativeRows(base({ cyberAttributeBonuses: { Reaction: 4, Initative: 2 } })), 'physical');
    expect(r).toMatchObject({ reaction: 9, dice: 3 }); // (5+6)/2 = 5, +4
  });
  it('astral: Intelligence + 20 + 1D6, + initiate grade, full magicians only', () => {
    const c = base({ initiateGrade: 2, cyberAttributeBonuses: { Reaction: 4, Initative: 2 } });
    expect(row(initiativeRows(c, { magicalChoice: 'Full Magician' }), 'astral')).toMatchObject({ reaction: 28, dice: 1 });
    expect(row(initiativeRows(c, { magicalChoice: 'Physical Adept' }), 'astral')).toBeUndefined();
    expect(row(initiativeRows(c, { magicalChoice: 'Aspected Magician' }), 'astral')).toBeUndefined();
  });
  it('rigger: Reaction + 2 per VCR level and +1D6 per level, ignoring wired reflexes', () => {
    const c = base({ cyberAttributeBonuses: { Reaction: 4, Initative: 2, Vehicle_Control_Rig_Level: 2, Vehicle_Control_Reaction: 4, Vehicle_Initative: 2 } });
    expect(row(initiativeRows(c), 'rigger')).toMatchObject({ reaction: 9, dice: 3 });
  });
  it('matrix: pure DNI on a hot deck uses Intelligence + 2 + RI', () => {
    const c = base({ decks: [{ Name: 'Test', Persona: 8, 'Response Increase': 2 }] });
    expect(row(initiativeRows(c), 'matrix')).toMatchObject({ reaction: 12, dice: 4 }); // 6 + 2 + 4; 1 + 1 + 2
  });
  it('otaku: Intelligence + 4D6, + Improved Reaction and Overclock echoes', () => {
    const c = base({ submersions: [{ echoName: 'Improved Reaction' }, { echoName: 'Overclock' }] });
    expect(row(initiativeRows(c, { isOtaku: true }), 'otaku')).toMatchObject({ reaction: 7, dice: 5 });
  });
});

describe('dice pools (SR3 p. 43)', () => {
  it('Astral Combat Pool only for full magicians; Spell Pool needs Sorcery', () => {
    const c = base({ skills: [{ name: 'Sorcery', rating: 5 }] });
    const labels = (mc) => dicePools(c, { magicalChoice: mc, effectiveMagicRating: 6 }).map((p) => p.label);
    expect(labels('Full Magician')).toEqual(expect.arrayContaining(['Spell Pool', 'Astral Combat Pool']));
    expect(labels('Physical Adept')).not.toContain('Astral Combat Pool');
    expect(labels('Aspected Magician')).not.toContain('Astral Combat Pool');
    expect(dicePools(base(), { magicalChoice: 'Full Magician' }).map((p) => p.label)).not.toContain('Spell Pool');
  });
  it('magician adepts use Magical Power as Magic for the Spell Pool (MitS p. 22), with no astral projection', () => {
    const c = base({ skills: [{ name: 'Sorcery', rating: 5 }] });
    const pool = (powers) => dicePools({ ...c, powers }, { magicalChoice: 'Magician Adept', effectiveMagicRating: 6 }).find((p) => p.label === 'Spell Pool')?.value;
    const full = (m) => dicePools(c, { magicalChoice: 'Full Magician', effectiveMagicRating: m }).find((p) => p.label === 'Spell Pool').value;
    expect(pool([{ Name: 'Magical Power(Path:Magician)*', Rating: 3 }])).toBe(full(3));
    expect(pool([])).toBeUndefined();
    expect(row(initiativeRows(c, { magicalChoice: 'Magician Adept' }), 'astral')).toBeUndefined();
  });
  it('Karma Pool refreshes per scene and loses burned points', () => {
    const k = dicePools(base({ karmaPool: 3, karmaPoolBurned: 1 })).find((p) => p.label === 'Karma Pool');
    expect(k).toMatchObject({ value: 2, refresh: 'scene' });
  });
  it('Karma costs rise 1, 2, 3 (SR3 p. 246)', () => {
    expect([1, 2, 3].map(totalIncrementalCost)).toEqual([1, 3, 6]);
  });
});

describe('dice helpers', () => {
  it('initiative sums the dice with no Rule of Six and lists passes', () => {
    const seq = [5 / 6, 1, 0.1]; let i = 0;
    const r = rollInitiative(9, 3, -2, () => seq[i++]);
    expect(r.values).toEqual([5, 6, 1]);
    expect(r.total).toBe(19);
    expect(r.passes).toEqual([19, 9]);
  });
  it('re-rolls only the failures', () => {
    const r = rerollFailures([{ initial: 6, total: 9 }, { initial: 1, total: 1 }], 5);
    expect(r.dice[0]).toEqual({ initial: 6, total: 9 });
    expect(r.dice[1].rerolled).toBe(true);
  });
});

describe('damage compensators and wound modifiers', () => {
  const { woundTNModifier, damageCompensatorLevel, woundBoxesIgnored, isRobot, robotInitiative, roboticReflexes } = require('./initiative');
  const comp = (level, extra = {}) => ({ Name: `Damage Comp.[${level}]`, BioIndex: String(level * 0.2), ...extra });
  const who = (bioware = [], powers = []) => ({ bioware, powers, cyberware: [] });

  test('injury TN modifier adds both tracks (SR3 p. 126)', () => {
    expect(woundTNModifier(3, 1)).toBe(3);
    expect(woundTNModifier(6, 6)).toBe(6);
  });

  test("M&M p. 72 example: Level 3 ignores Moderate on both; 4 Physical + 3 Stun leaves Light", () => {
    const ignored = woundBoxesIgnored(who([comp(3)])).boxes;
    expect(woundTNModifier(3, 3, ignored)).toBe(0);
    expect(woundTNModifier(3, 4, ignored)).toBe(1);
  });

  test('Serious Stress halves the level, Deadly turns it off', () => {
    expect(damageCompensatorLevel(who([comp(5, { StressPoints: 6 })]))).toBe(2);
    expect(damageCompensatorLevel(who([comp(5, { StressPoints: 10 })]))).toBe(0);
  });

  test('warns when combined with the Pain Resistance power (M&M p. 79)', () => {
    const r = woundBoxesIgnored(who([comp(2)], [{ Name: 'Pain Resistance', Rating: 3 }]));
    expect(r.boxes).toBe(3);
    expect(r.warning).toMatch(/M&M p. 79/);
  });

  test('robots roll their own Initiative (R3 p. 44)', () => {
    const hachiman = { name: 'MCT Hachiman', Notes: 'Robot-Pilot Advanced Programming, Adaptation Pool 3, Robotic Reflexes 3' };
    expect(isRobot(hachiman)).toBe(true);
    expect(roboticReflexes(hachiman)).toBe(3);
    expect(robotInitiative(hachiman, 3)).toEqual({ reaction: 6, dice: 4 });
    expect(isRobot({ Notes: 'Remote-Control Interface, Rigger Adaptation' })).toBe(false);
    expect(robotInitiative({ Notes: 'Robotic Pilot, Robotic Reflexes 5' }, 2).dice).toBe(4);
  });
});
