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
      'Sleep Regulator', 'Thermosense Organ', 'Trauma Damper',
    ];
    withEffects.forEach((name) => {
      expect(Object.keys(dataStressEffects(name) ?? {})).toEqual(['Light', 'Moderate', 'Serious', 'Deadly']);
    });
    expect(dataStressEffects("Cat's Eyes").Serious).toMatch(/\+4 Perception modifier/);
    expect(dataStressEffects('Enhanced Articulation').Deadly).toMatch(/Biotech \(6\) Test/);
    // Deadly still to come (the scan was cut off)
    expect(Object.keys(dataStressEffects('Synaptic Accel.[2]'))).toEqual(['Light', 'Moderate', 'Serious']);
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
