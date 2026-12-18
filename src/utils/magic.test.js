import { limitModifier, spellPointCost, drainForce, canLimitCost, weaponFocusCost, weaponFocusKarma, weaponFoci, adeptPowerProblem, hasImprovedReflexes } from './magic';
import { cyberwareAddProblems } from './cyberware';
import Spells from '../data/SR3/Spells.json';
import AdeptPowers from '../data/SR3/AdeptPowers.json';

describe('limited spells (SR3 p. 180)', () => {
  test('SR3 p. 60 example: exclusive Manaball 5 costs 3 Spell Points', () => {
    const manaball = { Name: 'Manaball', Rating: 5, Exclusive: true, LimitOn: 'cost' };
    expect(limitModifier(manaball)).toBe(2);
    expect(spellPointCost(manaball)).toBe(3);
    expect(drainForce(manaball)).toBe(5);
  });

  test('a limit applied to Drain lowers the Drain Force instead', () => {
    const bolt = { Name: 'Stunbolt', Rating: 4, Fetish: true, LimitOn: 'drain' };
    expect(spellPointCost(bolt)).toBe(4);
    expect(drainForce(bolt)).toBe(3);
  });

  test('fetish and exclusive together are -3', () => {
    expect(limitModifier({ Fetish: true, Exclusive: true })).toBe(3);
  });

  test('older saves (no LimitOn) keep the cost they paid', () => {
    expect(spellPointCost({ Rating: 4, Fetish: true })).toBe(4);
  });

  test('a limit can\'t take the cost to 0 or below', () => {
    expect(canLimitCost(2, { Exclusive: true })).toBe(false);
    expect(canLimitCost(3, { Exclusive: true })).toBe(true);
  });
});

describe('weapon foci (SR3 pp. 190, 288)', () => {
  test('cost [(Reach + 1) x 100,000] + Force x 90,000 and bonding (3 + Reach) x Force', () => {
    expect(weaponFocusCost(1, 3)).toBe(470000);
    expect(weaponFocusKarma(1, 3)).toBe(12);
    expect(weaponFocusCost(0, 1)).toBe(190000);
  });
  test('one entry per Reach 0-2 and Force 1-6, never above Force 6 (SR3 p. 60)', () => {
    const list = weaponFoci();
    expect(list).toHaveLength(18);
    expect(Math.max(...list.map((f) => f.Force))).toBe(6);
  });
});

describe('adept power conflicts', () => {
  const imp = { Name: 'Imp. Reflexes Level 1' };
  test('Improved Reflexes vs wired reflexes or synaptic acceleration (SR3 p. 169)', () => {
    expect(adeptPowerProblem(imp, { cyberware: [{ Name: 'Wired Reflexes [1]', Mods: '+2RCT,+1INI,' }] })).toMatch(/SR3 p. 169/);
    expect(adeptPowerProblem(imp, { bioware: [{ Name: 'Synaptic Accel.[1]', Mods: '+1NNI' }] })).toMatch(/SR3 p. 169/);
    expect(adeptPowerProblem(imp, { cyberware: [{ Name: 'Datajack', Mods: '' }] })).toBe(null);
  });
  test('the Cyberware tab blocks reflex cyberware for an adept with Improved Reflexes', () => {
    const wired = { Name: 'Wired Reflexes [1]', Type: 'BODYWARE', EssCost: 2, Mods: '+2RCT,+1INI,', Availability: '4/8 days' };
    expect(hasImprovedReflexes([imp])).toBe(true);
    expect(cyberwareAddProblems(wired, [], { chargen: true, powers: [imp] }).join(' ')).toMatch(/SR3 p. 169/);
    expect(cyberwareAddProblems(wired, [], { chargen: true, powers: [] })).toEqual([]);
  });
  test('Combat Sense vs the Lightning Reflexes edge (SRComp p. 20)', () => {
    expect(adeptPowerProblem({ Name: 'Combat Sense +1' }, { edges: [{ id: 'lightning-reflexes' }] })).toMatch(/Lightning Reflexes/);
    expect(adeptPowerProblem({ Name: 'Combat Sense +1' }, { edges: [] })).toBe(null);
  });
});

describe('spell and power data corrections (2026-12-17)', () => {
  const spell = (n) => Spells.find((s) => s.Name === n);
  test('stats match MitS', () => {
    expect(spell('Diagnose').Duration).toBe('I');
    expect(spell('Nightvision').Drain).toBe('+1(L)');
    expect(spell('Mass Blindness').Type).toBe('P');
  });
  test('names fixed', () => {
    ['Astral Barrier', 'Limited Physical Barrier', 'Spirit Barrier', 'Hot Potato'].forEach((n) => expect(spell(n)).toBeTruthy());
    expect(Spells.some((s) => /Barrior|Potatoe/.test(s.Name))).toBe(false);
  });
  test('Spatial Recognizer improved sense cites Man & Machine', () => {
    expect(AdeptPowers.find((p) => p.Name === 'Imp. Sense: Spatial Recognizer').BookPage).toBe('mm.18');
  });
});
