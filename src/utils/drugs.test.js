import { takeDose, finishDose, endCrash, setAddicted, setTolerant, drugBonuses, drugRecord, currentAddiction, currentTolerance, drugKey } from './drugs';
import { DRUG_EFFECTS } from '../data/SR3/DrugEffects';

const jazz = DRUG_EFFECTS.Jazz;

test('finds drugs by gear name, including old spellings', () => {
  expect(drugKey('Jazz')).toBe('Jazz');
  expect(drugKey('Novocoke')).toBe('Novacoke');
  expect(drugKey('Heroin')).toBeNull();
});

test('first dose: effects, addiction tests for each type, tolerance test owed (M&M pp. 104, 109)', () => {
  const { state, messages } = takeDose({}, 'Jazz', { isDwarf: true });
  const rec = drugRecord(state, 'Jazz');
  expect(rec).toMatchObject({ doses: 1, status: 'high', toleranceTestDue: true });
  const text = messages.join(' ');
  expect(text).toMatch(/Quickness \+2/);
  expect(text).toMatch(/mental.*Willpower.*TN 4/);
  expect(text).toMatch(/physical.*Body \(dwarves get \+2 dice\).*TN 5/);
});

test('high: attribute changes and initiative; crash: penalties (Jazz, M&M p. 119)', () => {
  let { state } = takeDose({}, 'Jazz');
  expect(drugBonuses(state)).toMatchObject({ bonuses: { Quickness: 2 }, initiativeDice: 1 });
  const fin = finishDose(state, 'Jazz');
  state = fin.state;
  expect(fin.messages.join(' ')).toMatch(/8L Stun/);
  expect(fin.messages.join(' ')).toMatch(/Tolerance test: roll Body against TN 2/);
  expect(drugBonuses(state)).toMatchObject({ bonuses: { Quickness: -1 }, initiativeDice: 0 });
  state = endCrash(state, 'Jazz');
  expect(drugBonuses(state).active).toEqual([]);
});

test('Novacoke crash sets Charisma to 1 and halves Willpower (M&M p. 122)', () => {
  let { state } = takeDose({}, 'Novacoke');
  state = finishDose(state, 'Novacoke').state;
  expect(drugBonuses(state, { Charisma: 5, Willpower: 5 }).bonuses).toEqual({ Charisma: -4, Willpower: -3 });
});

test('Edge: every pre-addiction Edge doses raises Addiction and Tolerance by 1 and asks for new tests', () => {
  let s = {};
  s = takeDose(s, 'Jazz').state; s = finishDose(s, 'Jazz').state; s = endCrash(s, 'Jazz');
  const second = takeDose(s, 'Jazz');
  const rec = drugRecord(second.state, 'Jazz');
  expect(currentAddiction(jazz, rec, 'M')).toBe(5);
  expect(currentAddiction(jazz, rec, 'P')).toBe(6);
  expect(currentTolerance(jazz, rec)).toBe(3);
  expect(second.messages.join(' ')).toMatch(/Edge \(2\)/);
});

test('once addicted the rating reverts to base + 1 and post-addiction Edge counts (Twitch example, p. 104)', () => {
  let s = {};
  for (let i = 0; i < 15; i += 1) { s = takeDose(s, 'Cram').state; s = finishDose(s, 'Cram').state; s = endCrash(s, 'Cram'); }
  expect(currentAddiction(DRUG_EFFECTS.Cram, drugRecord(s, 'Cram'), 'M')).toBe(7);
  s = setAddicted(s, 'Cram', 'M', true);
  expect(currentAddiction(DRUG_EFFECTS.Cram, drugRecord(s, 'Cram'), 'M')).toBe(5);
  const fin = finishDose(takeDose(s, 'Cram').state, 'Cram');
  expect(fin.messages.join(' ')).toMatch(/next fix within 2 days/);
});

test('an extra dose while high adds no effects; Kamikaze warns every fourth dose', () => {
  let r = takeDose({}, 'Kamikaze');
  r = takeDose(r.state, 'Kamikaze');
  expect(r.messages.join(' ')).toMatch(/Already high/);
  r = takeDose(r.state, 'Kamikaze'); r = takeDose(r.state, 'Kamikaze');
  expect(r.messages.join(' ')).toMatch(/fourth application/);
  expect(drugBonuses(r.state)).toMatchObject({ bonuses: { Body: 1, Quickness: 1, Strength: 2, Willpower: 1 }, painResistance: 4 });
});

test('tolerance flag shows the half-effect note', () => {
  const s = setTolerant({}, 'Cram', true);
  expect(takeDose(s, 'Cram').messages.join(' ')).toMatch(/half its normal effect/);
});
