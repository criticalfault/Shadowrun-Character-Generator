import {
  CYBERWARE_GRADES, gradeEssence, gradeCost, parseAvailability, gradeAvailability, roundEssenceUp,
  reactionExcludedQuickness, cyberwareConflicts, cyberwareAddProblems, cybereyeAccessoryEssence,
} from './cyberware';
import { calcEssenceSpent } from './essence';
import Cyberware from '../data/SR3/Cyberware.json';

const find = (cat, name) => ({ ...Cyberware[cat].find((x) => x.Name === name && /^(sr3|mm)\./.test(x.BookPage)), Type: cat });

describe('Cyberware Grades Table (M&M p. 45)', () => {
  test('Essence and cost multipliers', () => {
    expect(gradeEssence('0.5', 'alpha')).toBe(0.4);
    expect(gradeEssence('0.5', 'beta')).toBe(0.3);
    expect(gradeEssence('0.5', 'delta')).toBe(0.25);
    expect(gradeCost('1000', 'alpha')).toBe(2000);
    expect(gradeCost('1000', 'beta')).toBe(4000);
    expect(gradeCost('1000', 'delta')).toBe(8000);
  });

  test('reduced Essence rounds up and never drops below .01', () => {
    expect(roundEssenceUp(0.264)).toBe(0.27);
    expect(gradeEssence('0.33', 'alpha')).toBe(0.27); // memory: .264 -> .27
    expect(gradeEssence('0.01', 'delta')).toBe(0.01);
    expect(gradeEssence('0.00', 'delta')).toBe(0);
  });

  test('used is cost x .5 on top of the grade, except delta', () => {
    expect(gradeCost('1000', 'standard', true)).toBe(500);
    expect(gradeCost('1000', 'alpha', true)).toBe(1000);
    expect(gradeCost('1000', 'delta', true)).toBe(8000);
  });

  test('availability modifiers: beta +5, delta +9', () => {
    expect(CYBERWARE_GRADES.beta.availMod).toBe(5);
    expect(gradeAvailability('6/7 days', 'beta')).toBe(11);
    expect(gradeAvailability('6/7 days', 'delta')).toBe(15);
    expect(gradeAvailability('6/7 days', 'alpha')).toBe(6);
  });

  test('only standard and alpha at character creation', () => {
    expect(Object.keys(CYBERWARE_GRADES).filter((g) => CYBERWARE_GRADES[g].chargen)).toEqual(['standard', 'alpha']);
  });
});

describe('availability codes', () => {
  test('parses the rating number', () => {
    expect(parseAvailability('8/14 days')).toBe(8);
    expect(parseAvailability('12/1 month')).toBe(12);
    expect(parseAvailability('Always')).toBe(0);
    expect(parseAvailability('0/0')).toBe(0);
    expect(parseAvailability('varies')).toBe(null);
    expect(parseAvailability('+6/-')).toBe(null);
  });
});

describe('Reaction (SR3 p. 301, M&M p. 30)', () => {
  test('muscle replacement and move-by-wire Quickness is left out', () => {
    const cw = [find('BODYWARE', 'Muscle Replac. [3]'), find('BODYWARE', 'Move-by-Wire [2]'), find('BODYWARE', 'Wired Reflexes [1]')];
    expect(reactionExcludedQuickness(cw)).toBe(5);
    expect(reactionExcludedQuickness([])).toBe(0);
  });
});

describe('cyberears hold .5 Essence of accessories (SR3 p. 299)', () => {
  test('SR3 p. 61 example: alpha cyberears with .48 of mods cost .24 in total', () => {
    const ears = { Type: 'EARS', Name: 'Ears Cyber Repl', EssCost: 0.24, Replacement: true };
    const mods = [0.08, 0.24, 0.16].map((e) => ({ Type: 'EARS', Name: 'mod', EssCost: e }));
    expect(calcEssenceSpent([ears, ...mods])).toBe(0.24);
  });

  test('characters saved before the fix still get the allowance', () => {
    const ears = { Type: 'EARS', Name: 'Ears Cyber Repl', EssCost: 0.3 };
    expect(calcEssenceSpent([ears, { Type: 'EARS', Name: 'Ear Dampener', EssCost: 0.1 }])).toBe(0.3);
  });

  test('the data marks cyberears as a replacement', () => {
    expect(find('EARS', 'Ears Cyber Repl').Replacement).toBe(true);
  });

  test('ear mods without cyberears cost full Essence', () => {
    expect(calcEssenceSpent([{ Type: 'EARS', Name: 'Ear Dampener', EssCost: 0.1 }])).toBe(0.1);
  });

  test('independent cybereyes are not eye accessories', () => {
    const cw = [{ Type: 'EYES', Name: 'Eyes, Cyber Replacement', EssCost: 0.2, Replacement: true }, { ...find('EYES', 'Eyes, Independent (Pair)') }];
    expect(calcEssenceSpent(cw)).toBe(0.7);
  });
});

describe('incompatible cyberware', () => {
  test('boosted reflexes vs wired reflexes or a VCR (SR3 p. 300)', () => {
    expect(cyberwareConflicts({ Name: 'Boosted Reflexes [1]' }, [{ Name: 'Wired Reflexes [1]' }])).toHaveLength(1);
    expect(cyberwareConflicts({ Name: 'Vehicle Ctrl Rig [1]' }, [{ Name: 'Boosted Reflexes [2]' }])).toHaveLength(1);
    expect(cyberwareConflicts({ Name: 'Boosted Reflexes [1]' }, [{ Name: 'Reaction Enhance [1]' }])).toHaveLength(0);
  });

  test('move-by-wire vs other Reaction/Initiative cyberware and reflex triggers (M&M p. 30)', () => {
    expect(cyberwareConflicts({ Name: 'Move-by-Wire [1]' }, [{ Name: 'Reaction Enhance [2]' }])).toHaveLength(1);
    expect(cyberwareConflicts({ Name: 'Reflex Trig [1]' }, [{ Name: 'Move-by-Wire [1]' }])).toHaveLength(1);
    expect(cyberwareConflicts({ Name: 'Move-by-Wire [1]' }, [{ Name: 'Muscle Replac. [2]' }])).toHaveLength(0);
  });
});

describe('checks when adding cyberware', () => {
  const opts = { chargen: true, enforceAvailability: true, edition: 'SR3' };

  test('Essence can never reach 0', () => {
    const big = { Name: 'Big', Type: 'BODYWARE', EssCost: 3, Availability: '2/1 day' };
    expect(cyberwareAddProblems(big, [{ Name: 'x', EssCost: 2.9 }], opts)).toEqual([]);
    expect(cyberwareAddProblems(big, [{ Name: 'x', EssCost: 3 }], opts).join(' ')).toMatch(/Essence would be 0.00/);
    expect(cyberwareAddProblems(big, [{ Name: 'x', EssCost: 3 }], { ...opts, chargen: false, edition: 'SR2' })).toHaveLength(1);
  });

  test('Availability 8 at creation, unless turned off or after creation', () => {
    const mbw2 = find('BODYWARE', 'Move-by-Wire [2]'); // 12/20 days
    expect(cyberwareAddProblems(mbw2, [], opts).join(' ')).toMatch(/Availability 12/);
    expect(cyberwareAddProblems(mbw2, [], { ...opts, enforceAvailability: false })).toEqual([]);
    expect(cyberwareAddProblems(mbw2, [], { ...opts, chargen: false })).toEqual([]);
    const wired3 = find('BODYWARE', 'Wired Reflexes [3]'); // 8/14 days
    expect(cyberwareAddProblems(wired3, [], opts)).toEqual([]);
  });

  test('betaware pushes Availability over 8 and is barred at creation', () => {
    const datajack = find('HEADWEAR', 'Datajack');
    const problems = cyberwareAddProblems(datajack, [], { ...opts, grade: 'beta' });
    expect(problems.join(' ')).toMatch(/Betaware isn't available/);
    expect(cyberwareAddProblems(datajack, [], { ...opts, grade: 'alpha' })).toEqual([]);
    expect(cyberwareAddProblems(datajack, [], { ...opts, grade: 'beta', chargen: false })).toEqual([]);
  });

  test('cybereyes hold at most 1.2 Essence of accessories (M&M p. 44)', () => {
    const eyes = { Type: 'EYES', Name: 'Eyes, Cyber Replacement', EssCost: 0.2, Replacement: true };
    const acc = (e) => ({ Type: 'EYES', Name: 'acc', EssCost: e, Availability: '4/48 hours' });
    expect(cybereyeAccessoryEssence([eyes, acc(0.5), acc(0.5)])).toBe(1);
    expect(cyberwareAddProblems(acc(0.2), [eyes, acc(0.5), acc(0.5)], opts)).toEqual([]);
    expect(cyberwareAddProblems(acc(0.3), [eyes, acc(0.5), acc(0.5)], opts).join(' ')).toMatch(/1.2/);
    // retinal modifications to natural eyes have no such cap
    expect(cyberwareAddProblems(acc(0.3), [acc(0.5), acc(0.5)], opts)).toEqual([]);
  });
});

describe('audit corrections in SR3/Cyberware.json (2026-12-17)', () => {
  test('spot checks against the books', () => {
    expect(find('RIGGER', 'Remote Control ECCM [5]').Cost).toBe('175000');
    expect(find('RIGGER', 'Remote Control ECCM [6]').Cost).toBe('210000');
    expect(find('BODYWARE', 'Skillwires [7] MP 147').Cost).toBe('514500');
    expect(find('BODYWARE', 'D. Sheath Ruthenium [1]').EssCost).toBe('0.90');
    expect(find('NANOWARE', 'Nanite Facilitator').Availability).toBe('10/1 month');
    expect(find('NANOWARE', 'Nanite Hive').Availability).toBe('18/2 months');
    expect(find('BODYWARE', 'Move-by-Wire [1]').LegalCode).toBe('3P-CC');
    expect(find('CYBERLIMB MODS', 'Direct Neural Interface').Cost).toBe('4500');
    expect(find('EYES', 'Eyes, Light Systems').LegalCode).toBe('Legal');
  });

  test('no duplicate rating labels in the corrected lists', () => {
    const names = Cyberware.COMMUNICATIONS.filter((x) => /^Radio Receiver/.test(x.Name)).map((x) => x.Name);
    expect(new Set(names).size).toBe(names.length);
  });
});
