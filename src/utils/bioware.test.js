import { baseImplantName, countCyberlimbs, getBiowareDrawbacks, getBiowareWarnings } from './bioware';

const bio = (Name, BioIndex = 0.5) => ({ Name, BioIndex: String(BioIndex) });
const cyber = (Name, Type = 'BODYWARE', EssCost = 0) => ({ Name, Type, EssCost });
const texts = (character) => getBiowareWarnings(character).map((w) => w.text);

describe('baseImplantName / countCyberlimbs', () => {
  test('strips ratings and options', () => {
    expect(baseImplantName('Damage Comp.[3]')).toBe('damage comp');
    expect(baseImplantName('Adrenal Pump [1](trig)')).toBe('adrenal pump');
    expect(baseImplantName("Cat's Eyes")).toBe("cat's eyes");
  });
  test('counts limbs, pairs as two, ignoring mods and coverings', () => {
    expect(countCyberlimbs([
      cyber('Pair Obv. Cyb Arms', 'CYBERLIMBS'),
      cyber('Obv. CyberLeg', 'CYBERLIMBS'),
      cyber('CyberArm Covering Plastic', 'CYBERLIMBS'),
      cyber('Quickness [2] (Pair)', 'CYBERLIMBS'),
    ])).toBe(3);
  });
});

describe('bioware drawbacks', () => {
  test('book example: Bio Index 5.4, Essence Index 4 -> overflow -2', () => {
    // Essence 1 (5 Essence of cyberware) -> Essence Index 4
    const d = getBiowareDrawbacks({ bioware: [bio('A', 5.4)], cyberware: [cyber('X', 'BODYWARE', 5)] });
    expect(d.bioIndex).toBe(5.4);
    expect(d.essenceIndex).toBe(4);
    expect(d.excessive).toBe(true);
    expect(d.overflowReduction).toBe(2);
    expect(d.resistanceDiceLost).toBe(1);
    expect(d.healingDiceLost).toBe(1);
    expect(d.systemOverstress).toBe(true);
  });
  test('every implant: Lesser Immunity and Longer Healing round up', () => {
    const d = getBiowareDrawbacks({ bioware: [bio('A', 2.5)] });
    expect(d.essenceIndex).toBe(9);
    expect(d.diseasePowerBonus).toBe(2);
    expect(d.healingTnModifier).toBe(2);
    expect(d.excessive).toBe(false);
    expect(d.overflowReduction).toBe(0);
    expect(d.systemOverstress).toBe(false);
  });
  test('equal Bio and Essence Index is excessive but not overstressed', () => {
    const d = getBiowareDrawbacks({ bioware: [bio('A', 4)], cyberware: [cyber('X', 'BODYWARE', 5)] });
    expect(d.excessive).toBe(true);
    expect(d.overflowReduction).toBe(0);
    expect(d.systemOverstress).toBe(false);
  });
  test('flags Bio Index above 9', () => {
    expect(getBiowareDrawbacks({ bioware: [bio('A', 5), bio('B', 4.5)] }).overMax).toBe(true);
    expect(getBiowareDrawbacks({ bioware: [bio('A', 5), bio('B', 4)] }).overMax).toBe(false);
  });
  test('no bioware, no drawbacks', () => {
    const d = getBiowareDrawbacks({});
    expect(d.diseasePowerBonus).toBe(0);
    expect(d.excessive).toBe(false);
  });
});

describe('bioware compatibility warnings', () => {
  test('duplicate implants, except reflex recorders', () => {
    expect(texts({ bioware: [bio('Damage Comp.[2]'), bio('Damage Comp.[4]')] })[0]).toMatch(/Damage Comp\. is installed 2 times/);
    expect(texts({ bioware: [bio('Reflex Rec. (base skill)'), bio('Reflex Rec. (spec skill)')] })).toEqual([]);
  });
  test("Cat's Eyes and Nictitating Membranes vs eye cyberware", () => {
    const t = texts({ bioware: [bio("Cat's Eyes"), bio('Nictitating Membranes')], cyberware: [cyber('Eyes, Flare Comp', 'EYES')] });
    expect(t).toContain("Cat's Eyes is not compatible with cybereyes or retinal modifications.");
    expect(t).toContain('Nictitating Membranes is not compatible with cybereyes or flare compensation.');
  });
  test('bioware vs bodyware', () => {
    const t = texts({
      bioware: [bio('Synaptic Accel.[1]'), bio('Tracheal Filter[2]'), bio('Muscle Toner[1]'), bio('Orthoskin[1]')],
      cyberware: [cyber('Wired Reflexes [1]'), cyber('Filter: Air [3]'), cyber('Muscle Replac. [1]'), cyber('Dermal Plating [1]')],
    });
    expect(t).toEqual(expect.arrayContaining([
      'Synaptic Accel.[1] is not compatible with wired reflexes or move-by-wire.',
      'Tracheal Filter[2] is not compatible with an air filtration system or cybergill.',
      'Muscle Toner[1] is not compatible with muscle replacement.',
      'Orthoskin[1] is not compatible with dermal plating or dermal sheathing.',
    ]));
  });
  test('enhanced articulation and cyberlimbs', () => {
    expect(texts({ bioware: [bio('Enhanced Articulation')], cyberware: [cyber('Pair Syn Cyb Arms', 'CYBERLIMBS'), cyber('Obv. CyberLeg', 'CYBERLIMBS')] })[0])
      .toMatch(/all bonuses are lost with more than two cyberlimbs \(3 found\)/);
    expect(texts({ bioware: [bio('Enhanced Articulation')], cyberware: [cyber('Obv. CyberArm', 'CYBERLIMBS'), cyber('Quickness [1] (Pair)', 'CYBERLIMBS')] })[0])
      .toMatch(/Reaction gain is lost/);
  });
  test('adept powers', () => {
    const t = texts({
      bioware: [bio('Pain Editor'), bio('Synaptic Accel.[1]')],
      powers: [{ Name: 'Pain Resistance*' }, { Name: 'Imp. Reflexes Level 1' }],
    });
    expect(t).toContain('The Pain Resistance power is not compatible with Pain Editor.');
    expect(t).toContain('Synaptic Accel.[1] and Imp. Reflexes Level 1: only the highest Reaction/Initiative bonus applies.');
  });
  test('no conflicts, no warnings', () => {
    expect(getBiowareWarnings({ bioware: [bio('Damage Comp.[1]')], cyberware: [cyber('Eyes, Low-Light', 'EYES')] })).toEqual([]);
  });
});

describe('bioware stress', () => {
  // eslint-disable-next-line global-require
  const { stressLevelForPoints, effectiveStressLevel, stressTestDice, stressEffectsFor } = require('./bioware');

  test('Stress Level Table', () => {
    expect([0, 1, 2, 3, 5, 6, 9, 10, 14].map(stressLevelForPoints))
      .toEqual([null, 'Light', 'Light', 'Moderate', 'Moderate', 'Serious', 'Serious', 'Deadly', 'Deadly']);
  });

  test('failed test is Deadly; System Overstress is at least Light', () => {
    expect(effectiveStressLevel({ StressPoints: 1, StressFailed: true })).toBe('Deadly');
    expect(effectiveStressLevel({ StressPoints: 0 }, true)).toBe('Light');
    expect(effectiveStressLevel({ StressPoints: 4 }, true)).toBe('Moderate');
    expect(effectiveStressLevel({})).toBeNull();
  });

  test('Stress Dice Table by grade', () => {
    expect(stressTestDice({ Name: 'Damage Comp.[1]', Type: 's' })).toBe(2);
    expect(stressTestDice({ Name: 'Cat\'s Eyes', Type: 's', Grade: 'cultured' })).toBe(4);
    expect(stressTestDice({ Name: 'Cerebral Booster', Type: 'c' })).toBe(4);
    expect(stressTestDice({ Name: 'Anything', Type: 'x', Category: 'COSMETIC' })).toBe(1);
  });

  test('effects are cumulative up to the current level', () => {
    const item = { StressEffects: { Light: 'filters out nutrients', Moderate: 'Power reduction no longer applies', Deadly: 'fails' } };
    expect(stressEffectsFor(item, 'Moderate')).toEqual([
      { level: 'Light', text: 'filters out nutrients' },
      { level: 'Moderate', text: 'Power reduction no longer applies' },
    ]);
    expect(stressEffectsFor(item, null)).toEqual([]);
    expect(stressEffectsFor({}, 'Serious')).toEqual([]);
  });
});

describe('stress effects from the bioware data', () => {
  // eslint-disable-next-line global-require
  const { stressEffectsFor, dataStressEffects } = require('./bioware');

  test('implants with stress effects in the data', () => {
    const withEffects = [
      'Adrenal Pump [1](trig)', 'Adrenal Pump [2](trig)', "Cat's Eyes",
      'Chemical Gland NarcoJet', 'Chemical Gland GammaScopo', 'Chemical Gland template',
      'Digestive Expansion', 'Enhanced Articulation',
      'Extended Volume[1]', 'Extended Volume[3]', 'Metabolic Arrestor',
      'Muscle Augmentation[1]', 'Muscle Augmentation[4]', 'Muscle Toner[1]', 'Muscle Toner[4]',
      'Nephritic Screen', 'Nictitating Membranes', 'Orthoskin[1]', 'Orthoskin[3]',
      'Pathogenic Def.[1]', 'Pathogenic Def.[10]', 'Platelet Factories', 'Suprathyroid Gland',
      'Symbiotes[1](90%)', 'Symbiotes[3](50%)', 'Synthacardium[1]', 'Synthacardium[2]',
      'Tailored Pherom.[1](NotCult.)  1', 'Tailored Pherom.[2](NotCult.)  1', 'Cult. Tailored Pherom.[1]', 'Cult. Tailored Pherom.[2]',
      'Toxin Extractor[1]', 'Toxin Extractor[4]', 'Tracheal Filter[1]', 'Tracheal Filter[4]',
      'Cerebral Booster[1]', 'Cerebral Booster[2]', 'Damage Comp.[1]', 'Damage Comp.[9]',
      'Mnemonic Enhanc.[1]', 'Mnemonic Enhanc.[3]', 'Pain Editor', 'Reflex Rec. (base skill)', 'Reflex Rec. (spec skill)',
      'Sleep Regulator', 'Thermosense Organ', 'Trauma Damper', 'Synaptic Accel.[1]', 'Synaptic Accel.[2]',
    ];
    withEffects.forEach((name) => {
      expect(Object.keys(dataStressEffects(name) ?? {})).toEqual(['Light', 'Moderate', 'Serious', 'Deadly']);
    });
    expect(dataStressEffects("Cat's Eyes").Serious).toMatch(/\+4 Perception modifier/);
    expect(dataStressEffects('Enhanced Articulation').Deadly).toMatch(/Biotech \(6\) Test/);
    expect(dataStressEffects('Synaptic Accel.[1]').Deadly).toMatch(/treated as if it rolled a 1/);
    expect(dataStressEffects('Tail. Revol.Pherom.1 Love')).toBeNull();
    expect(dataStressEffects('Not An Implant')).toBeNull();
  });

  test('an item saved without effects picks them up from the data', () => {
    const saved = { Name: 'Adrenal Pump [1](trig)', BioIndex: '1.25', Type: 's' };
    const effects = stressEffectsFor(saved, 'Moderate');
    expect(effects.map((e) => e.level)).toEqual(['Light', 'Moderate']);
    expect(effects[1].text).toMatch(/-1 die on all Athletics Tests/);
  });
});

describe('cosmetic bioware stress', () => {
  // eslint-disable-next-line global-require
  const { stressEffectsFor, COSMETIC_STRESS_NOTE } = require('./bioware');
  // eslint-disable-next-line global-require
  const data = require('../data/SR3/Bioware.json');

  test('shows the gamemaster note instead of level effects', () => {
    const cosmetic = data.COSMETIC[0];
    expect(stressEffectsFor({ ...cosmetic, Category: 'COSMETIC' }, 'Serious')).toEqual([{ level: 'Serious', text: COSMETIC_STRESS_NOTE }]);
    // items saved before categories were recorded are recognised by name
    expect(stressEffectsFor({ Name: cosmetic.Name }, 'Light')).toEqual([{ level: 'Light', text: COSMETIC_STRESS_NOTE }]);
    expect(stressEffectsFor({ Name: cosmetic.Name }, null)).toEqual([]);
  });

  test('non-cosmetic implants without data get no note', () => {
    expect(stressEffectsFor({ Name: 'Made-up Gland', Category: 'STANDARD' }, 'Light')).toEqual([]);
  });
});

describe('biowareAddProblems (M&M pp. 64-79)', () => {
  const { biowareAddProblems, biowareAvailability, culturedAllowed, usedBiowareAllowed } = require('./bioware');
  const pump = { Name: 'Adrenal Pump [1](trig)', Availability: '10/16 days' };
  const cats = { Name: "Cat's Eyes", Availability: '4/6 days' };

  test('an implant can only be installed once, whatever the level', () => {
    const p = biowareAddProblems({ Name: 'Muscle Toner[2]', Availability: '6/6 days' }, { bioware: [{ Name: 'Muscle Toner[1]' }] });
    expect(p.join(' ')).toMatch(/only be installed once/);
  });

  test('reflex recorders can be bought for more than one skill', () => {
    const rr = { Name: 'Reflex Rec. (base skill)', Availability: '8/6 days' };
    expect(biowareAddProblems(rr, { bioware: [rr] })).toEqual([]);
  });

  test('bioware vs cyberware compatibility blocks the add', () => {
    expect(biowareAddProblems(cats, { cyberware: [{ Name: 'Cybereyes', Type: 'EYES' }] }).join(' ')).toMatch(/not compatible with cybereyes/);
    expect(biowareAddProblems(pump, { cyberware: [{ Name: 'Move-by-Wire 1' }] }).join(' ')).toMatch(/move-by-wire/);
  });

  test('bioware vs bioware: suprathyroid and metabolic arrester', () => {
    const p = biowareAddProblems({ Name: 'Suprathyroid Gland', Availability: '8/12 days' }, { bioware: [{ Name: 'Metabolic Arrestor' }] });
    expect(p.join(' ')).toMatch(/not compatible with Metabolic Arrestor/);
  });

  test('pathogenic defense and tracheal filter are capped at half unaugmented Body', () => {
    const pd = { Name: 'Pathogenic Def.[3]', Availability: '4/4 days' };
    expect(biowareAddProblems(pd, { unaugmentedBody: 5 }).join(' ')).toMatch(/\(2\)/);
    expect(biowareAddProblems(pd, { unaugmentedBody: 6 })).toEqual([]);
    expect(biowareAddProblems({ Name: 'Tracheal Filter[4]', Availability: '4/4 days' }, { unaugmentedBody: 7 }).length).toBe(1);
  });

  test('availability 8 at character creation, with cultured +2', () => {
    expect(biowareAddProblems(pump, { chargen: true }).join(' ')).toMatch(/Availability 10/);
    expect(biowareAddProblems(pump, { chargen: true, enforceAvailability: false })).toEqual([]);
    expect(biowareAddProblems(pump, { chargen: false })).toEqual([]);
    const toner = { Name: 'Muscle Toner[1]', Availability: '6/6 days' };
    expect(biowareAddProblems(toner, { chargen: true })).toEqual([]);
    expect(biowareAddProblems(toner, { chargen: true, grade: 'cultured' })).toEqual([]);
    expect(biowareAddProblems({ Name: 'Orthoskin[1]', Availability: '8/8 days' }, { chargen: true, grade: 'cultured' }).join(' ')).toMatch(/Availability 10/);
    expect(biowareAvailability('6/6 days', 'cultured')).toBe(8);
  });

  test('grades: cultured and used eligibility', () => {
    expect(culturedAllowed({ Name: 'Muscle Toner[1]' }, 'STANDARD')).toBe(true);
    expect(culturedAllowed({ Name: 'Cerebral Booster[1]' }, 'CULTURED')).toBe(false);
    expect(culturedAllowed({ Name: 'Tailored Pherom.[1](NotCult.)  1' }, 'STANDARD')).toBe(false);
    expect(usedBiowareAllowed('STANDARD')).toBe(true);
    expect(usedBiowareAllowed('STANDARD', 'cultured')).toBe(false);
    expect(usedBiowareAllowed('CULTURED')).toBe(false);
  });

  test('SR2 only gets the once-per-implant check', () => {
    expect(biowareAddProblems(cats, { cyberware: [{ Name: 'Cybereyes', Type: 'EYES' }], edition: 'SR2', chargen: true })).toEqual([]);
  });
});

describe('Bioware.json M&M corrections', () => {
  const data = require('../data/SR3/Bioware.json');
  const find = (cat, name) => data[cat].find((x) => x.Name === name);
  test('bioware regenerator: availability 10/2 weeks, numeric cost (M&M p. 92)', () => {
    const r = find('NANOWARE', 'Nano Bioware Regenerator->');
    expect(r.Availability).toBe('10/2 weeks');
    expect(Number.isNaN(parseFloat(r.Cost))).toBe(false);
  });
  test('tailored pheromones add dice, not Charisma (M&M p. 70)', () => {
    Object.values(data).flat().filter((x) => /Tailored Pherom/.test(x.Name)).forEach((x) => expect(x.Mods).toBe(''));
  });
  test('every bioware cost is a number', () => {
    Object.values(data).flat().forEach((x) => expect(Number.isNaN(parseFloat(x.Cost))).toBe(false));
  });
});

describe('cultured availability time (M&M p. 77: +2/x5)', () => {
  const { biowareAvailabilityText } = require('./bioware');
  test('rating +2, time x5', () => {
    expect(biowareAvailabilityText('6/6 days', 'cultured')).toBe('8/30 days');
    expect(biowareAvailabilityText('10/16 days', 'cultured')).toBe('12/80 days');
    expect(biowareAvailabilityText('10/2 weeks', 'cultured')).toBe('12/10 weeks');
    expect(biowareAvailabilityText('4/48hrs', 'cultured')).toBe('6/240hrs');
  });
  test('basic grade is unchanged', () => {
    expect(biowareAvailabilityText('6/6 days')).toBe('6/6 days');
    expect(biowareAvailabilityText('Always')).toBe('Always');
  });
});
