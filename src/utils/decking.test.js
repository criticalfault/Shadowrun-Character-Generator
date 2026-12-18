import { matrixStats, programCostPerMp, programCost, maxProgramRating, deckAddProblems, responseIncreaseCap } from './decking';
import { planSizeMp } from '../data/SR3/ProgrammingRules';

const deck = (over = {}) => ({ Name: 'Test', Persona: '8', 'Response Increase': '2', Availability: '10/7days', ...over });

describe('Matrix stats (SR3 pp. 207, 223; Matrix pp. 18-24)', () => {
  test('Hacking Pool = (MPCP + Intelligence) / 3, round down', () => {
    expect(matrixStats(deck(), { intelligence: 6 }).hackingPool).toBe(4);
  });
  test('Response Increase is capped at MPCP / 4 and at 3', () => {
    expect(responseIncreaseCap(3)).toBe(0);
    expect(responseIncreaseCap(8)).toBe(2);
    expect(responseIncreaseCap(16)).toBe(3);
    expect(matrixStats(deck({ Persona: '6', 'Response Increase': '2' })).effectiveRI).toBe(1);
  });
  test('pure DNI: Intelligence + 2 + 2 per RI, 1D6 + 1D6 + 1D6 per RI', () => {
    const s = matrixStats(deck(), { intelligence: 6, reaction: 5 });
    expect([s.dniReaction, s.dniDice]).toEqual([12, 4]);
    expect([s.manualReaction, s.manualDice]).toEqual([9, 3]);
  });
  test('cyberterminals (cold ASIST) get no Hacking Pool or speed bonus', () => {
    const s = matrixStats(deck({ Persona: '3', 'Response Increase': '0', Cyberterminal: true }), { intelligence: 6, reaction: 5 });
    expect(s.hackingPool).toBe(0);
    expect([s.dniReaction, s.dniDice]).toEqual([6, 1]);
  });
});

describe('program costs (SR3 p. 304)', () => {
  test('cost per Mp by rating band', () => {
    expect([1, 3, 4, 6, 7, 9, 10, 14].map(programCostPerMp)).toEqual([100, 100, 200, 200, 500, 500, 1000, 1000]);
  });
  test('cost = size x cost per Mp, with no NaN above rating 12', () => {
    expect(programCost({ Rating: 6, Multiplyer: 3 })).toBe(108 * 200);
    expect(programCost({ Rating: 14, Multiplyer: 1 })).toBe(196 * 1000);
  });
});

describe('rating and creation limits (SR3 pp. 60, 206)', () => {
  test('programs are capped at the MPCP, and at 6 during SR3 creation', () => {
    expect(maxProgramRating(deck({ Persona: '10' }))).toBe(10);
    expect(maxProgramRating(deck({ Persona: '10' }), { chargen: true })).toBe(6);
    expect(maxProgramRating(deck({ Persona: '4' }), { chargen: true })).toBe(4);
  });
  test('decks above MPCP 6 or Availability 8 are blocked at SR3 creation', () => {
    expect(deckAddProblems(deck(), { chargen: true })).toHaveLength(2);
    expect(deckAddProblems(deck({ Persona: '6', Availability: '4/7days' }), { chargen: true })).toEqual([]);
    expect(deckAddProblems(deck(), { chargen: true, enforceAvailability: false })).toHaveLength(1);
    expect(deckAddProblems(deck(), { chargen: false })).toEqual([]);
    expect(deckAddProblems(deck(), { chargen: true, edition: 'SR2' })).toEqual([]);
  });
});

test('a program plan takes program size / 10 Mp, round down (Matrix pp. 78-79)', () => {
  expect(planSizeMp(256)).toBe(25);
});

test('SR3 deck data: stock decks match SR3 pp. 207/304; cyberterminals from Matrix p. 167', () => {
  const decks = require('../data/SR3/Cyberdeck.json');
  const k8 = decks.find((d) => d.Name === 'Renraku Kraftwerk-8');
  expect(k8).toMatchObject({ Persona: '8', Hardening: '4', Memory: '1000', Storage: '2000', 'I/O Speed': '360', 'Response Increase': '2', Availability: '10/7days', Cost: '400000' });
  const terms = decks.filter((d) => d.Cyberterminal);
  expect(terms).toHaveLength(6);
  expect(terms.every((d) => d['Response Increase'] === '0' && d.Availability === 'Always')).toBe(true);
  // The 'Maxed-out deck' rows (cited mat.???) matched no book and were removed (Dean, 2026-12-18).
  expect(decks.some((d) => d.Name.startsWith('Maxed-out deck'))).toBe(false);
});
